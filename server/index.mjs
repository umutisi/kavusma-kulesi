import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT || 3000);

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RECONNECT_GRACE_MS = 5 * 60 * 1000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

/** @type {Map<string, any>} */
const rooms = new Map();

function generateRoomCode() {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoomState(room) {
  const payload = {
    type: 'room_state',
    code: room.code,
    hostRole: room.hostRole,
    guestRole: room.hostRole === 'girl' ? 'boy' : 'girl',
    hostConnected: Boolean(room.host.ws && room.host.ws.readyState === 1),
    guestConnected: Boolean(room.guest.ws && room.guest.ws.readyState === 1),
    profiles: {
      girl: room.profiles.girl,
      boy: room.profiles.boy
    },
    levelId: room.levelId,
    swapStartRoles: room.swapStartRoles,
    inGame: Boolean(room.inGame)
  };
  send(room.host.ws, { ...payload, youAre: 'host', yourRole: room.hostRole });
  if (room.guest.ws) {
    send(room.guest.ws, {
      ...payload,
      youAre: 'guest',
      yourRole: room.hostRole === 'girl' ? 'boy' : 'girl'
    });
  }
}

function cleanupExpiredRooms() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const hostGone = !room.host.ws && now - room.host.lastSeen > RECONNECT_GRACE_MS;
    const guestGone = !room.guest.ws && now - room.guest.lastSeen > RECONNECT_GRACE_MS;
    if (hostGone && guestGone) {
      rooms.delete(code);
    }
  }
}

setInterval(cleanupExpiredRooms, 30_000).unref();

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (reqUrl.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  let filePath = path.join(DIST_DIR, reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname);
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Kavusma Kulesi WebSocket Server (run npm run build to serve frontend)');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

const wss = new WebSocketServer({ server, path: '/ws' });

// Prune stale half-open mobile sockets every 20s
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) {
      try {
        ws.terminate();
      } catch {
        // ignore
      }
      return;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {
      // ignore
    }
  });
}, 20_000);
heartbeatInterval.unref();

wss.on('connection', (ws, req) => {
  try {
    req.socket?.setNoDelay?.(true);
  } catch {
    // ignore
  }
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  let currentRoom = null;
  let currentSlot = null; // 'host' | 'guest'

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      send(ws, { type: 'pong', t: msg.t });
      return;
    }

    if (msg.type === 'create_room') {
      const code = generateRoomCode();
      const hostRole = msg.role === 'boy' ? 'boy' : 'girl';
      const room = {
        code,
        hostRole,
        levelId: Number(msg.levelId || 1),
        swapStartRoles: Boolean(msg.swapStartRoles),
        inGame: false,
        host: { ws, clientId: msg.clientId || '', lastSeen: Date.now() },
        guest: { ws: null, clientId: '', lastSeen: Date.now() },
        profiles: {
          girl: msg.profile && hostRole === 'girl' ? msg.profile : msg.defaultGirl,
          boy: msg.profile && hostRole === 'boy' ? msg.profile : msg.defaultBoy
        }
      };
      rooms.set(code, room);
      currentRoom = room;
      currentSlot = 'host';
      send(ws, { type: 'room_created', code });
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'join_room') {
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        send(ws, { type: 'error', message: 'Oda bulunamadı. Kodu kontrol et!' });
        return;
      }

      const clientId = String(msg.clientId || '');
      // Unconditionally restore Host if clientId matches (handles mobile half-open WhatsApp switch!)
      if (clientId && room.host.clientId === clientId) {
        const oldWs = room.host.ws;
        if (oldWs && oldWs !== ws) {
          try {
            oldWs.terminate();
          } catch {
            // ignore
          }
        }
        room.host.ws = ws;
        room.host.lastSeen = Date.now();
        currentRoom = room;
        currentSlot = 'host';
        broadcastRoomState(room);
        if (room.inGame) {
          send(ws, {
            type: 'start_level',
            levelId: room.levelId,
            swapStartRoles: room.swapStartRoles
          });
        }
        return;
      }

      // Join or reconnect as Guest
      if (!room.guest.ws || room.guest.ws.readyState !== 1 || (clientId && room.guest.clientId === clientId)) {
        const oldGuestWs = room.guest.ws;
        if (oldGuestWs && oldGuestWs !== ws && clientId && room.guest.clientId === clientId) {
          try {
            oldGuestWs.terminate();
          } catch {
            // ignore
          }
        }
        room.guest.ws = ws;
        room.guest.clientId = clientId || room.guest.clientId;
        room.guest.lastSeen = Date.now();
        const guestRole = room.hostRole === 'girl' ? 'boy' : 'girl';
        if (msg.profile) {
          room.profiles[guestRole] = msg.profile;
        }
        currentRoom = room;
        currentSlot = 'guest';
        send(ws, { type: 'room_joined', code });
        broadcastRoomState(room);
        if (room.inGame) {
          send(ws, {
            type: 'start_level',
            levelId: room.levelId,
            swapStartRoles: room.swapStartRoles
          });
        }
      } else {
        send(ws, { type: 'error', message: 'Bu oda şu an dolu (2 kişi bağlı).' });
      }
      return;
    }

    if (!currentRoom || !currentSlot) return;
    currentRoom[currentSlot].lastSeen = Date.now();

    if (msg.type === 'update_profile') {
      const role = currentSlot === 'host'
        ? currentRoom.hostRole
        : currentRoom.hostRole === 'girl'
          ? 'boy'
          : 'girl';
      if (msg.profile) {
        currentRoom.profiles[role] = msg.profile;
        broadcastRoomState(currentRoom);
      }
      return;
    }

    if (msg.type === 'swap_roles') {
      currentRoom.hostRole = currentRoom.hostRole === 'girl' ? 'boy' : 'girl';
      broadcastRoomState(currentRoom);
      return;
    }

    if (msg.type === 'return_lobby') {
      currentRoom.inGame = false;
      broadcastRoomState(currentRoom);
      return;
    }

    if (msg.type === 'start_level' || msg.type === 'restart_level' || msg.type === 'next_level') {
      currentRoom.inGame = true;
      if (typeof msg.levelId === 'number') currentRoom.levelId = msg.levelId;
      if (typeof msg.swapStartRoles === 'boolean') currentRoom.swapStartRoles = msg.swapStartRoles;
      const ev = {
        type: msg.type,
        levelId: currentRoom.levelId,
        swapStartRoles: currentRoom.swapStartRoles
      };
      send(currentRoom.host.ws, ev);
      send(currentRoom.guest.ws, ev);
      return;
    }

    if (msg.type === 'input' && currentSlot === 'guest') {
      send(currentRoom.host.ws, { type: 'input', input: msg.input });
      return;
    }

    if (msg.type === 'snapshot' && currentSlot === 'host') {
      send(currentRoom.guest.ws, { type: 'snapshot', snapshot: msg.snapshot });
      return;
    }

    if (msg.type === 'emote') {
      const peer = currentSlot === 'host' ? currentRoom.guest.ws : currentRoom.host.ws;
      send(peer, { type: 'emote', role: msg.role, emote: msg.emote });
    }
  });

  ws.on('close', () => {
    if (!currentRoom || !currentSlot) return;
    if (currentRoom[currentSlot].ws === ws) {
      currentRoom[currentSlot].ws = null;
      currentRoom[currentSlot].lastSeen = Date.now();
      broadcastRoomState(currentRoom);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n💖 Kavuşma Kulesi sunucusu çalışıyor: http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`📱 Aynı Wi-Fi telefondan bağlanmak için: http://${net.address}:${PORT}`);
      }
    }
  }
  console.log('');
});
