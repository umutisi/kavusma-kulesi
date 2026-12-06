import {
  EmoteType,
  InputState,
  PlayerAppearance,
  Role,
  Snapshot
} from '../game/types';

export interface RoomStateMsg {
  type: 'room_state';
  code: string;
  youAre: 'host' | 'guest';
  yourRole: Role;
  hostRole: Role;
  guestRole: Role;
  hostConnected: boolean;
  guestConnected: boolean;
  profiles: Record<Role, PlayerAppearance>;
  levelId: number;
  swapStartRoles: boolean;
}

export type NetListener = {
  onRoomState?: (state: RoomStateMsg) => void;
  onStartLevel?: (levelId: number, swapStartRoles: boolean) => void;
  onRestartLevel?: () => void;
  onNextLevel?: (levelId: number, swapStartRoles: boolean) => void;
  onGuestInput?: (input: InputState) => void;
  onSnapshot?: (snapshot: Snapshot) => void;
  onEmote?: (role: Role, emote: EmoteType) => void;
  onError?: (message: string) => void;
  onStatusChange?: (connected: boolean) => void;
};

function getClientId(): string {
  try {
    let id = sessionStorage.getItem('kk_client_id');
    if (!id) {
      id = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('kk_client_id', id);
    }
    return id;
  } catch {
    return Math.random().toString(36).slice(2, 10);
  }
}

export class NetworkClient {
  private ws: WebSocket | null = null;
  private listeners: NetListener = {};
  private clientId = getClientId();
  private pingTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private activeRoomCode: string | null = null;
  private isConnecting = false;

  setListeners(listeners: NetListener): void {
    this.listeners = listeners;
  }

  isConnected(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  private getWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.isConnecting && this.ws) {
      return new Promise((resolve, reject) => {
        const check = window.setInterval(() => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            window.clearInterval(check);
            resolve();
          } else if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
            window.clearInterval(check);
            reject(new Error('Bağlantı kurulamadı'));
          }
        }, 50);
      });
    }

    this.isConnecting = true;
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        this.isConnecting = false;
        this.listeners.onStatusChange?.(true);
        if (this.pingTimer) window.clearInterval(this.pingTimer);
        this.pingTimer = window.setInterval(() => {
          this.send({ type: 'ping', t: Date.now() });
        }, 12_000);
        resolve();
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        switch (msg.type) {
          case 'room_state':
            this.activeRoomCode = String(msg.code || '');
            this.listeners.onRoomState?.(msg as unknown as RoomStateMsg);
            break;
          case 'start_level':
            this.listeners.onStartLevel?.(Number(msg.levelId || 1), Boolean(msg.swapStartRoles));
            break;
          case 'restart_level':
            this.listeners.onRestartLevel?.();
            break;
          case 'next_level':
            this.listeners.onNextLevel?.(Number(msg.levelId || 1), Boolean(msg.swapStartRoles));
            break;
          case 'input':
            this.listeners.onGuestInput?.(msg.input as InputState);
            break;
          case 'snapshot':
            this.listeners.onSnapshot?.(msg.snapshot as Snapshot);
            break;
          case 'emote':
            this.listeners.onEmote?.(msg.role as Role, msg.emote as EmoteType);
            break;
          case 'error':
            this.listeners.onError?.(String(msg.message || 'Bir hata oluştu'));
            break;
        }
      };

      ws.onclose = () => {
        this.isConnecting = false;
        this.listeners.onStatusChange?.(false);
        if (this.pingTimer) {
          window.clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        if (this.activeRoomCode) {
          this.scheduleReconnect();
        }
      };

      ws.onerror = () => {
        this.isConnecting = false;
        reject(new Error('Sunucuya bağlanılamadı'));
      };
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || !this.activeRoomCode) return;
    const code = this.activeRoomCode;
    this.reconnectTimer = window.setTimeout(async () => {
      this.reconnectTimer = null;
      try {
        await this.connect();
        if (code) {
          this.send({ type: 'join_room', code, clientId: this.clientId });
        }
      } catch {
        this.scheduleReconnect();
      }
    }, 2000);
  }

  disconnect(): void {
    this.activeRoomCode = null;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }

  private send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async createRoom(
    role: Role,
    profile: PlayerAppearance,
    defaultGirl: PlayerAppearance,
    defaultBoy: PlayerAppearance,
    levelId = 1
  ): Promise<void> {
    await this.connect();
    this.send({
      type: 'create_room',
      role,
      profile,
      defaultGirl,
      defaultBoy,
      levelId,
      clientId: this.clientId
    });
  }

  async joinRoom(code: string, profile: PlayerAppearance): Promise<void> {
    await this.connect();
    this.send({
      type: 'join_room',
      code: code.trim().toUpperCase(),
      profile,
      clientId: this.clientId
    });
  }

  updateProfile(profile: PlayerAppearance): void {
    this.send({ type: 'update_profile', profile });
  }

  swapRoles(): void {
    this.send({ type: 'swap_roles' });
  }

  startLevel(levelId: number, swapStartRoles: boolean): void {
    this.send({ type: 'start_level', levelId, swapStartRoles });
  }

  restartLevel(): void {
    this.send({ type: 'restart_level' });
  }

  nextLevel(levelId: number, swapStartRoles: boolean): void {
    this.send({ type: 'next_level', levelId, swapStartRoles });
  }

  sendInput(input: InputState): void {
    this.send({ type: 'input', input });
  }

  sendSnapshot(snapshot: Snapshot): void {
    this.send({ type: 'snapshot', snapshot });
  }

  sendEmote(role: Role, emote: EmoteType): void {
    this.send({ type: 'emote', role, emote });
  }
}
