import './style.css';
import {
  EmoteType,
  FIXED_DT,
  InputState,
  LevelDef,
  PLAYER_H,
  PLAYER_W,
  PlayerAppearance,
  Role,
  SimState,
  Snapshot,
  TILE
} from './game/types';
import { SoundEngine } from './game/audio';
import {
  EMPTY_INPUT,
  applyDiscreteSnapshot,
  createSimState,
  createSnapshot,
  interpolateGuestFrame,
  stepPredictedPlayer,
  stepSim
} from './game/simulation';
import { GameRenderer } from './game/renderer';
import { drawReunionHug } from './game/characterRenderer';
import { CHAPTER_INFO, LEVELS, getLevelById } from './levels/levels';
import { NetworkClient, RoomStateMsg } from './net/network';
import {
  ACCESSORIES,
  DEFAULT_BOY,
  DEFAULT_GIRL,
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_COLORS,
  SaveProgress,
  escapeHtml,
  loadProgress,
  saveProgress
} from './ui/screens';
import { downloadReunionCertificate } from './ui/certificate';

type PlayMode = 'online' | 'singleDevice' | 'pcDual';
type ScreenName = 'menu' | 'customizer' | 'lobby' | 'map' | 'album' | 'game';

class KavusmaApp {
  private root = document.getElementById('app')!;
  private sound = new SoundEngine();
  private renderer = new GameRenderer();
  private net = new NetworkClient();
  private progress: SaveProgress = loadProgress();

  private screen: ScreenName = 'menu';
  private customizerTab: Role = 'girl';
  private playMode: PlayMode = 'singleDevice';
  private activeRole: Role = 'girl'; // controlled role in singleDevice or online
  private myLobbyRole: Role = 'girl';
  private roomState: RoomStateMsg | null = null;
  private selectedLevelId = 1;
  private swapStartRoles = false;
  private showHint = true;

  private sim: SimState | null = null;
  private latestSnapshot: Snapshot | null = null;
  private lastHostSnapshotSig = '';
  private lastHostSnapshotSentMs = 0;
  private currentLevel: LevelDef = getLevelById(1);
  private rafId: number | null = null;
  private previewRafId: number | null = null;
  private lastFrameMs = 0;
  private accumulator = 0;
  private snapshotAccum = 0;
  private completeModalShown = false;

  private localTouchInput: InputState = { ...EMPTY_INPUT };
  private guestRemoteInput: InputState = { ...EMPTY_INPUT };
  private keysDown = new Set<string>();
  private activePointers = new Map<number, keyof InputState>();

  private toastTimer: number | null = null;

  constructor() {
    this.setupNetworkListeners();
    this.setupKeyboard();
    this.checkDeepLink();
  }

  private checkDeepLink(): void {
    const params = new URLSearchParams(window.location.search);
    const oda = params.get('oda');
    if (oda && oda.trim().length >= 3) {
      const code = oda.trim().toUpperCase();
      this.screen = 'lobby';
      this.render();
      const input = document.getElementById('joinCodeInput') as HTMLInputElement | null;
      if (input) input.value = code;
      this.showToast(`⏳ ${code} odasına bağlanılıyor...`);
      void this.net
        .joinRoom(code, this.progress.profiles[this.myLobbyRole])
        .catch(() => this.showToast('Odaya bağlanılamadı, tekrar dene.'));
    } else {
      this.render();
    }
  }

  private showToast(msg: string): void {
    document.querySelectorAll('.toast').forEach((el) => el.remove());
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    document.body.appendChild(toast);
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => toast.remove(), 2800);
  }

  private setupNetworkListeners(): void {
    this.net.setListeners({
      onRoomState: (st) => {
        this.roomState = st;
        this.myLobbyRole = st.yourRole;
        this.activeRole = st.yourRole;
        this.progress.profiles = {
          girl: { ...DEFAULT_GIRL, ...st.profiles.girl },
          boy: { ...DEFAULT_BOY, ...st.profiles.boy }
        };
        if (st.inGame && this.screen === 'lobby') {
          this.playMode = 'online';
          this.startGame(st.levelId, st.swapStartRoles);
          return;
        }
        if (this.screen === 'lobby') {
          this.render();
        }
      },
      onStartLevel: (levelId, swap) => {
        this.playMode = 'online';
        this.startGame(levelId, swap);
      },
      onRestartLevel: () => {
        if (this.screen === 'game') {
          this.startGame(this.currentLevel.id, this.swapStartRoles);
        }
      },
      onNextLevel: (levelId, swap) => {
        this.playMode = 'online';
        this.startGame(levelId, swap);
      },
      onGuestInput: (inp) => {
        this.guestRemoteInput = inp;
      },
      onSnapshot: (snap) => {
        if (this.roomState?.youAre !== 'guest') return;
        if (this.screen === 'lobby') {
          this.playMode = 'online';
          this.startGame(snap.levelId, snap.swapStartRoles);
        } else if (this.screen !== 'game' || !this.sim) {
          return;
        } else if (snap.levelId !== this.currentLevel.id) {
          this.startGame(snap.levelId, snap.swapStartRoles);
        }
        if (!this.sim) return;
        this.latestSnapshot = snap;
        applyDiscreteSnapshot(this.sim, snap, this.activeRole);
        this.sound.playEvents(snap.events);
        if (this.sim.phase === 'complete' && !this.completeModalShown) {
          this.handleLevelComplete();
        }
      },
      onStatusChange: () => {
        if (this.screen === 'lobby' && this.roomState) {
          this.render();
        }
      },
      onEmote: (role, emote) => {
        if (this.sim) {
          this.sim.emotes.push({
            id: Date.now() + Math.random(),
            role,
            type: emote,
            timer: 2.4
          });
          this.sound.playEmote();
        }
      },
      onError: (msg) => {
        this.showToast(msg);
      }
    });
  }

  private setupKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (this.screen === 'game') e.preventDefault();
      }
      this.keysDown.add(e.code);
      this.sound.unlock();
    });
    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });
  }

  private getKeyboardInputForRole(role: Role): InputState {
    if (this.playMode === 'pcDual') {
      if (role === 'girl') {
        // Girl: WASD + E/F to interact
        return {
          left: this.keysDown.has('KeyA'),
          right: this.keysDown.has('KeyD'),
          up: this.keysDown.has('KeyW'),
          down: this.keysDown.has('KeyS'),
          jump: this.keysDown.has('KeyW'),
          interact: this.keysDown.has('KeyE') || this.keysDown.has('KeyF')
        };
      }
      // Boy: Arrow keys + Enter / ShiftRight / Space to interact
      return {
        left: this.keysDown.has('ArrowLeft'),
        right: this.keysDown.has('ArrowRight'),
        up: this.keysDown.has('ArrowUp'),
        down: this.keysDown.has('ArrowDown'),
        jump: this.keysDown.has('ArrowUp'),
        interact:
          this.keysDown.has('Enter') ||
          this.keysDown.has('ShiftRight') ||
          this.keysDown.has('Space')
      };
    }

    // Single-player-per-device or activeRole in singleDevice: support both WASD & Arrows + Space/E
    if (role !== this.activeRole) return { ...EMPTY_INPUT };
    return {
      left: this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft') || this.localTouchInput.left,
      right: this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight') || this.localTouchInput.right,
      up: this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp') || this.localTouchInput.up,
      down: this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown') || this.localTouchInput.down,
      jump:
        this.keysDown.has('Space') ||
        this.keysDown.has('KeyW') ||
        this.keysDown.has('ArrowUp') ||
        this.localTouchInput.jump,
      interact:
        this.keysDown.has('KeyE') ||
        this.keysDown.has('Enter') ||
        this.localTouchInput.interact
    };
  }

  private stopLoops(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.previewRafId !== null) {
      cancelAnimationFrame(this.previewRafId);
      this.previewRafId = null;
    }
  }

  private getNextUnlockedLevel(): number {
    if (this.progress.completedLevels.length === 0) return 1;
    const maxDone = Math.max(...this.progress.completedLevels);
    return Math.min(LEVELS.length, maxDone + 1);
  }

  private render(): void {
    this.stopLoops();
    document.querySelectorAll('.overlay-modal').forEach((el) => el.remove());
    if (this.screen === 'menu') this.renderMenu();
    else if (this.screen === 'customizer') this.renderCustomizer();
    else if (this.screen === 'lobby') this.renderLobby();
    else if (this.screen === 'map') this.renderMap();
    else if (this.screen === 'album') this.renderAlbum();
    else if (this.screen === 'game') this.renderGameScreen();
  }

  // ==========================================================
  // 1. ANA MENÜ
  // ==========================================================
  private renderMenu(): void {
    const doneCount = this.progress.completedLevels.length;
    const nextLvl = this.getNextUnlockedLevel();
    this.root.innerHTML = `
      <div class="screen">
        <div class="card stack">
          <div class="row-between">
            <span class="hud-sub">💖 ${doneCount}/20 Kavuşma</span>
            <button id="muteBtn" class="hud-btn">${this.sound.isMuted() ? '🔇 Sessiz' : '🔊 Ses Açık'}</button>
          </div>
          <h1 class="hero-title">BİRTANEMM HERŞEYİMMM</h1>
          <p class="hero-sub">Katları aşın, birbirinize yol açın ve ortada buluşup sarılın ✨</p>
          <div class="preview-canvas-wrap">
            <canvas id="menuPreview" class="preview-canvas" width="240" height="112"></canvas>
          </div>
          <button id="btnOnline" class="btn btn-primary">📱 İki Telefon Online (Oda Kur / Katıl)</button>
          <button id="btnSingleDevice" class="btn btn-blue">🤝 Aynı Cihazda Sırayla Oyna (${nextLvl}. Bölüm)</button>
          <button id="btnPcDual" class="btn btn-soft">💻 Aynı Klavyede 2 Kişi (WASD + Oklar)</button>
          <div class="row">
            <button id="btnCustom" class="btn btn-soft">🎨 Karakterler</button>
            <button id="btnMap" class="btn btn-soft">🗺️ 20 Bölüm</button>
            <button id="btnAlbum" class="btn btn-soft">📸 Albüm</button>
          </div>
        </div>
      </div>
    `;

    this.startPreviewLoop('menuPreview', true);

    document.getElementById('muteBtn')!.onclick = () => {
      this.sound.unlock();
      this.sound.toggleMute();
      this.render();
    };
    document.getElementById('btnOnline')!.onclick = () => {
      this.sound.unlock();
      this.screen = 'lobby';
      this.render();
    };
    document.getElementById('btnSingleDevice')!.onclick = () => {
      this.sound.unlock();
      this.playMode = 'singleDevice';
      this.activeRole = 'girl';
      this.startGame(nextLvl, false);
    };
    document.getElementById('btnPcDual')!.onclick = () => {
      this.sound.unlock();
      this.playMode = 'pcDual';
      this.startGame(nextLvl, false);
    };
    document.getElementById('btnCustom')!.onclick = () => {
      this.sound.unlock();
      this.screen = 'customizer';
      this.render();
    };
    document.getElementById('btnMap')!.onclick = () => {
      this.sound.unlock();
      this.screen = 'map';
      this.render();
    };
    document.getElementById('btnAlbum')!.onclick = () => {
      this.sound.unlock();
      this.screen = 'album';
      this.render();
    };
  }

  private startPreviewLoop(canvasId: string, hugMode: boolean): void {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = (ms: number) => {
      const t = ms / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      if (hugMode) {
        ctx.translate(canvas.width * 0.5, canvas.height * 0.65);
        ctx.scale(1.65, 1.65);
        drawReunionHug(ctx, 0, 17, t, this.progress.profiles.girl, this.progress.profiles.boy);
      } else {
        ctx.translate(canvas.width * 0.5, canvas.height * 0.62);
        ctx.scale(1.65, 1.65);
        const tab = this.customizerTab;
        const app = this.progress.profiles[tab];
        // Draw single customized character walking gently
        drawReunionHug(
          ctx,
          0,
          17,
          t,
          tab === 'girl' ? app : this.progress.profiles.girl,
          tab === 'boy' ? app : this.progress.profiles.boy
        );
      }
      ctx.restore();
      this.previewRafId = requestAnimationFrame(tick);
    };
    this.previewRafId = requestAnimationFrame(tick);
  }

  // ==========================================================
  // 2. KARAKTER ÖZELLEŞTİRİCİ
  // ==========================================================
  private renderCustomizer(): void {
    const app = this.progress.profiles[this.customizerTab];
    this.root.innerHTML = `
      <div class="screen">
        <div class="card stack">
          <div class="row-between">
            <button id="backBtn" class="hud-btn">← Geri</button>
            <strong>🎨 Karakter Tasarımı</strong>
            <span></span>
          </div>
          <div class="row">
            <button id="tabGirl" class="btn btn-sm ${this.customizerTab === 'girl' ? 'btn-primary' : 'btn-soft'}" style="flex:1">👩 Kız Karakter</button>
            <button id="tabBoy" class="btn btn-sm ${this.customizerTab === 'boy' ? 'btn-blue' : 'btn-soft'}" style="flex:1">🧑 Erkek Karakter</button>
          </div>
          <div class="preview-canvas-wrap">
            <canvas id="customPreview" class="preview-canvas" width="240" height="112"></canvas>
          </div>
          <div>
            <div class="hud-sub" style="margin-bottom:4px">İsim</div>
            <input id="nameInput" class="input-box" maxlength="16" value="${escapeHtml(app.name)}" />
          </div>
          <div>
            <div class="hud-sub" style="margin-bottom:4px">Saç Rengi</div>
            <div class="swatch-grid">
              ${HAIR_COLORS.map(
                (c) => `<button class="swatch ${app.hairColor === c ? 'active' : ''}" data-hair="${c}" style="background:${c}"></button>`
              ).join('')}
            </div>
          </div>
          <div>
            <div class="hud-sub" style="margin-bottom:4px">Kıyafet Rengi</div>
            <div class="swatch-grid">
              ${OUTFIT_COLORS.map(
                (c) => `<button class="swatch ${app.outfitColor === c ? 'active' : ''}" data-outfit="${c}" style="background:${c}"></button>`
              ).join('')}
            </div>
          </div>
          <div>
            <div class="hud-sub" style="margin-bottom:4px">Ten Rengi</div>
            <div class="swatch-grid">
              ${SKIN_COLORS.map(
                (c) => `<button class="swatch ${app.skinColor === c ? 'active' : ''}" data-skin="${c}" style="background:${c}"></button>`
              ).join('')}
            </div>
          </div>
          <div>
            <div class="hud-sub" style="margin-bottom:4px">Aksesuar</div>
            <div class="pill-grid">
              ${ACCESSORIES.map(
                (a) => `<button class="pill ${app.accessory === a.id ? 'active' : ''}" data-acc="${a.id}">${a.label}</button>`
              ).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    this.startPreviewLoop('customPreview', true);

    document.getElementById('backBtn')!.onclick = () => {
      saveProgress(this.progress);
      this.screen = 'menu';
      this.render();
    };
    document.getElementById('tabGirl')!.onclick = () => {
      this.customizerTab = 'girl';
      this.render();
    };
    document.getElementById('tabBoy')!.onclick = () => {
      this.customizerTab = 'boy';
      this.render();
    };

    const nameInput = document.getElementById('nameInput') as HTMLInputElement;
    nameInput.oninput = () => {
      app.name = nameInput.value.trim() || (this.customizerTab === 'girl' ? 'Sen' : 'Ben');
      saveProgress(this.progress);
    };

    this.root.querySelectorAll('[data-hair]').forEach((el) => {
      (el as HTMLElement).onclick = () => {
        app.hairColor = (el as HTMLElement).dataset.hair!;
        saveProgress(this.progress);
        this.render();
      };
    });
    this.root.querySelectorAll('[data-outfit]').forEach((el) => {
      (el as HTMLElement).onclick = () => {
        app.outfitColor = (el as HTMLElement).dataset.outfit!;
        saveProgress(this.progress);
        this.render();
      };
    });
    this.root.querySelectorAll('[data-skin]').forEach((el) => {
      (el as HTMLElement).onclick = () => {
        app.skinColor = (el as HTMLElement).dataset.skin!;
        saveProgress(this.progress);
        this.render();
      };
    });
    this.root.querySelectorAll('[data-acc]').forEach((el) => {
      (el as HTMLElement).onclick = () => {
        app.accessory = (el as HTMLElement).dataset.acc as PlayerAppearance['accessory'];
        saveProgress(this.progress);
        this.render();
      };
    });
  }

  // ==========================================================
  // 3. ONLİNE ODA LOBİSİ
  // ==========================================================
  private renderLobby(): void {
    const inRoom = Boolean(this.roomState);
    const rs = this.roomState;

    if (!inRoom) {
      this.root.innerHTML = `
        <div class="screen">
          <div class="card stack">
            <div class="row-between">
              <button id="backBtn" class="hud-btn">← Geri</button>
              <strong>📱 Online Oda</strong>
              <span></span>
            </div>
            <p class="hero-sub">Biriniz oda kursun, diğeriniz 4 haneli kodu veya linki açarak katılsın.</p>
            <div>
              <div class="hud-sub" style="margin-bottom:6px">Sen hangi karaktersin?</div>
              <div class="row">
                <button id="pickGirl" class="btn btn-sm ${this.myLobbyRole === 'girl' ? 'btn-primary' : 'btn-soft'}" style="flex:1">👩 ${escapeHtml(this.progress.profiles.girl.name)}</button>
                <button id="pickBoy" class="btn btn-sm ${this.myLobbyRole === 'boy' ? 'btn-blue' : 'btn-soft'}" style="flex:1">🧑 ${escapeHtml(this.progress.profiles.boy.name)}</button>
              </div>
            </div>
            <button id="createRoomBtn" class="btn btn-primary">✨ Yeni Oda Kur</button>
            <hr style="border:none;border-top:1px solid #f0dbe3;width:100%" />
            <div class="stack">
              <div class="hud-sub">Veya var olan odaya katıl:</div>
              <div class="row">
                <input id="joinCodeInput" class="input-box" placeholder="ODA KODU (örn: A7K2)" maxlength="6" style="text-transform:uppercase;text-align:center" />
                <button id="joinRoomBtn" class="btn btn-blue" style="width:auto">Katıl</button>
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('backBtn')!.onclick = () => {
        this.screen = 'menu';
        this.render();
      };
      document.getElementById('pickGirl')!.onclick = () => {
        this.myLobbyRole = 'girl';
        this.render();
      };
      document.getElementById('pickBoy')!.onclick = () => {
        this.myLobbyRole = 'boy';
        this.render();
      };
      document.getElementById('createRoomBtn')!.onclick = async () => {
        try {
          const prof = this.progress.profiles[this.myLobbyRole];
          await this.net.createRoom(
            this.myLobbyRole,
            prof,
            this.progress.profiles.girl,
            this.progress.profiles.boy,
            this.getNextUnlockedLevel()
          );
        } catch {
          this.showToast('Sunucuya bağlanılamadı. Sunucunun çalıştığından emin ol.');
        }
      };
      document.getElementById('joinRoomBtn')!.onclick = async () => {
        const val = (document.getElementById('joinCodeInput') as HTMLInputElement).value.trim();
        if (!val) {
          this.showToast('Lütfen oda kodunu yaz!');
          return;
        }
        try {
          await this.net.joinRoom(val, this.progress.profiles[this.myLobbyRole]);
        } catch {
          this.showToast('Odaya bağlanılamadı.');
        }
      };
      return;
    }

    // Connected inside room!
    const inviteUrl = `${window.location.origin}/?oda=${rs!.code}`;
    const isHost = rs!.youAre === 'host';
    const bothConnected = rs!.hostConnected && rs!.guestConnected;
    this.root.innerHTML = `
      <div class="screen">
        <div class="card stack">
          <div class="row-between">
            <button id="leaveRoomBtn" class="hud-btn">← Çık</button>
            <strong>Oda Hazır 💖</strong>
            <span class="hud-sub">${this.net.isConnected() ? '🟢 Bağlı' : '🔄 Bağlanıyor'}</span>
          </div>
          <div class="code-badge">${rs!.code}</div>
          <div class="row">
            <button id="copyLinkBtn" class="btn btn-soft btn-sm" style="flex:1">🔗 Linki Kopyala</button>
            <button id="shareLinkBtn" class="btn btn-soft btn-sm" style="flex:1">📤 Paylaş</button>
          </div>
          <div class="chapter-block stack" style="margin:0">
            <div class="row-between">
              <span>👩 <strong>${escapeHtml(rs!.profiles.girl.name)}</strong> (${rs!.hostRole === 'girl' ? 'Kurucu' : 'Misafir'})</span>
              <span>${(rs!.hostRole === 'girl' ? rs!.hostConnected : rs!.guestConnected) ? '🟢 Bağlı' : '⏳ Bekleniyor'}</span>
            </div>
            <div class="row-between">
              <span>🧑 <strong>${escapeHtml(rs!.profiles.boy.name)}</strong> (${rs!.hostRole === 'boy' ? 'Kurucu' : 'Misafir'})</span>
              <span>${(rs!.hostRole === 'boy' ? rs!.hostConnected : rs!.guestConnected) ? '🟢 Bağlı' : '⏳ Bekleniyor'}</span>
            </div>
          </div>
          <div class="row">
            <button id="swapLobbyRolesBtn" class="btn btn-soft btn-sm" style="flex:1">🔄 Rolleri Değiş</button>
            <button id="pickLevelLobbyBtn" class="btn btn-soft btn-sm" style="flex:1">🗺️ Bölüm: ${this.selectedLevelId}</button>
          </div>
          <button id="startOnlineBtn" class="btn btn-primary">
            🚀 ${this.selectedLevelId}. Bölümü Başlat
          </button>
          <p class="hero-sub" style="margin:0">${
            bothConnected
              ? 'İkiniz de bağlısınız! İstediğiniz kişi başlatabilir 💕'
              : 'Linki at veya hemen başlatıp partnerini içeride bekle ✨'
          }</p>
        </div>
      </div>
    `;

    document.getElementById('leaveRoomBtn')!.onclick = () => {
      this.net.disconnect();
      this.roomState = null;
      this.screen = 'menu';
      this.render();
    };
    document.getElementById('copyLinkBtn')!.onclick = async () => {
      try {
        await navigator.clipboard.writeText(inviteUrl);
        this.showToast('Davet linki kopyalandı! 💌');
      } catch {
        this.showToast(`Kod: ${rs!.code}`);
      }
    };
    document.getElementById('shareLinkBtn')!.onclick = async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'BİRTANEMM HERŞEYİMMM 💖',
            text: `Gel benimle BİRTANEMM HERŞEYİMMM oyna! Oda kodu: ${rs!.code}`,
            url: inviteUrl
          });
        } catch {
          // cancelled
        }
      } else {
        try {
          await navigator.clipboard.writeText(inviteUrl);
          this.showToast('Davet linki kopyalandı! 💌');
        } catch {
          this.showToast(`Kod: ${rs!.code}`);
        }
      }
    };
    document.getElementById('swapLobbyRolesBtn')!.onclick = () => this.net.swapRoles();
    document.getElementById('pickLevelLobbyBtn')!.onclick = () => {
      this.screen = 'map';
      this.render();
    };
    document.getElementById('startOnlineBtn')!.onclick = () => {
      this.net.startLevel(this.selectedLevelId, this.swapStartRoles);
    };
    void isHost;
  }

  // ==========================================================
  // 4. BÖLÜM HARİTASI (20 BÖLÜM / 5 TEMA)
  // ==========================================================
  private renderMap(): void {
    const maxUnlocked = this.getNextUnlockedLevel();
    const chapters: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

    this.root.innerHTML = `
      <div class="screen">
        <div class="card stack">
          <div class="row-between">
            <button id="backBtn" class="hud-btn">← Geri</button>
            <strong>🗺️ BİRTANEMM HERŞEYİMMM (20 Bölüm)</strong>
            <button id="unlockAllBtn" class="hud-btn">${this.progress.unlockAll ? '🔓 Tümü Açık' : '🔒 Tümünü Aç'}</button>
          </div>
          ${chapters
            .map((ch) => {
              const info = CHAPTER_INFO[ch];
              const list = LEVELS.filter((l) => l.chapter === ch);
              return `
                <div class="chapter-block">
                  <div class="row-between">
                    <strong>${info.badge} ${info.title}</strong>
                    <span class="hud-sub">${info.subtitle}</span>
                  </div>
                  <div class="level-grid">
                    ${list
                      .map((lvl) => {
                        const done = this.progress.completedLevels.includes(lvl.id);
                        const unlocked = this.progress.unlockAll || lvl.id <= maxUnlocked;
                        return `
                          <button class="level-tile ${done ? 'done' : ''} ${!unlocked ? 'locked' : ''}" data-lvl="${lvl.id}" ${!unlocked ? 'disabled' : ''}>
                            <div class="row-between">
                              <strong>${lvl.id}. Bölüm</strong>
                              <span>${done ? '💖' : unlocked ? '✨' : '🔒'}</span>
                            </div>
                            <div class="hud-sub">${escapeHtml(lvl.title)}</div>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('backBtn')!.onclick = () => {
      this.screen = this.roomState ? 'lobby' : 'menu';
      this.render();
    };
    document.getElementById('unlockAllBtn')!.onclick = () => {
      this.progress.unlockAll = !this.progress.unlockAll;
      saveProgress(this.progress);
      this.render();
    };
    this.root.querySelectorAll('[data-lvl]').forEach((el) => {
      (el as HTMLElement).onclick = () => {
        const id = Number((el as HTMLElement).dataset.lvl);
        this.selectedLevelId = id;
        if (this.roomState) {
          this.net.startLevel(id, this.swapStartRoles);
        } else {
          if (this.playMode === 'online') this.playMode = 'singleDevice';
          this.startGame(id, this.swapStartRoles);
        }
      };
    });
  }

  // ==========================================================
  // 5. KAVUŞMA ALBÜMÜ
  // ==========================================================
  private renderAlbum(): void {
    const doneCount = this.progress.completedLevels.length;
    this.root.innerHTML = `
      <div class="screen">
        <div class="card stack">
          <div class="row-between">
            <button id="backBtn" class="hud-btn">← Geri</button>
            <strong>📸 Kavuşma Albümü (${doneCount}/20)</strong>
            <span></span>
          </div>
          ${
            doneCount >= 20
              ? `<button id="certBtn" class="btn btn-primary">🏆 Kavuşma Sertifikasını İndir (PNG)</button>`
              : `<p class="hero-sub">Her bölümü tamamladıkça yeni bir hatıra kartı açılır!</p>`
          }
          <div class="stack">
            ${LEVELS.map((lvl) => {
              const unlocked = this.progress.completedLevels.includes(lvl.id);
              const badge = CHAPTER_INFO[lvl.chapter].badge;
              return `
                <div class="chapter-block" style="margin:0;opacity:${unlocked ? 1 : 0.52}">
                  <div class="row-between">
                    <strong>${badge} ${lvl.id}. ${escapeHtml(lvl.title)}</strong>
                    <span>${unlocked ? '💞' : '🔒'}</span>
                  </div>
                  <div class="hud-sub" style="margin-top:4px;font-size:0.84rem">
                    ${unlocked ? `“${escapeHtml(lvl.quote)}”` : 'Henüz kavuşulmadı...'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
    document.getElementById('backBtn')!.onclick = () => {
      this.screen = 'menu';
      this.render();
    };
    const certBtn = document.getElementById('certBtn');
    if (certBtn) {
      certBtn.onclick = () =>
        downloadReunionCertificate(
          this.progress.profiles.girl,
          this.progress.profiles.boy,
          doneCount
        );
    }
  }

  // ==========================================================
  // 6. OYUN EKRANI & DÖNGÜ
  // ==========================================================
  private startGame(levelId: number, swapStartRoles: boolean): void {
    this.selectedLevelId = levelId;
    this.swapStartRoles = swapStartRoles;
    this.currentLevel = getLevelById(levelId);
    this.sim = createSimState(this.currentLevel, swapStartRoles);
    this.latestSnapshot = null;
    this.lastHostSnapshotSig = '';
    this.completeModalShown = false;
    this.screen = 'game';
    this.render();
  }

  private renderGameScreen(): void {
    const lvl = this.currentLevel;
    const isSingle = this.playMode === 'singleDevice';
    const isPc = this.playMode === 'pcDual';
    const activeName =
      this.activeRole === 'girl'
        ? `👩 ${escapeHtml(this.progress.profiles.girl.name)}`
        : `🧑 ${escapeHtml(this.progress.profiles.boy.name)}`;

    this.root.innerHTML = `
      <div class="game-shell">
        <div class="hud-bar">
          <div class="row">
            <button id="exitGameBtn" class="hud-btn">🏠</button>
            <button id="hintToggleBtn" class="hud-btn">💡</button>
          </div>
          <div class="hud-title">
            <div>${CHAPTER_INFO[lvl.chapter].badge} ${lvl.id}. ${escapeHtml(lvl.title)}</div>
            <div class="hud-sub">${escapeHtml(lvl.chapterTitle)}</div>
          </div>
          <div class="row">
            <button id="swapPosBtn" class="hud-btn" title="Üst/Alt Değiş">⇅</button>
            <button id="muteGameBtn" class="hud-btn">${this.sound.isMuted() ? '🔇' : '🔊'}</button>
            <button id="restartBtn" class="hud-btn">↻</button>
          </div>
        </div>
        ${this.showHint ? `<div class="hint-banner">💡 ${escapeHtml(lvl.hint)}</div>` : ''}
        <div class="canvas-stage">
          <canvas id="gameCanvas" class="game-canvas"></canvas>
        </div>
        <div class="controls-deck">
          <div class="emote-strip">
            <div class="row">
              <button class="emote-btn" data-emote="heart">❤️</button>
              <button class="emote-btn" data-emote="wave">👋</button>
              <button class="emote-btn" data-emote="wait">⏳</button>
            </div>
            ${
              isSingle
                ? `<button id="switchCharBtn" class="emote-btn" style="background:${this.activeRole === 'girl' ? '#ffe5ec' : '#dceefb'}">🔄 ${activeName}</button>`
                : isPc
                  ? `<span class="pc-legend">👩 WASD+E | 🧑 Oklar+Enter</span>`
                  : `<span class="hud-sub">${activeName}</span>`
            }
          </div>
          ${
            !isPc
              ? `
            <div class="deck-main">
              <div class="pad-group">
                <button class="ctrl-btn" data-key="left">◀</button>
                <div class="ladder-col">
                  <button class="ctrl-mini" data-key="up">▲</button>
                  <button class="ctrl-mini" data-key="down">▼</button>
                </div>
                <button class="ctrl-btn" data-key="right">▶</button>
              </div>
              <div class="pad-group">
                <button class="ctrl-btn act-btn" data-key="interact">⚡</button>
                <button class="ctrl-btn jump-btn" data-key="jump">⬆</button>
              </div>
            </div>`
              : ''
          }
        </div>
      </div>
    `;

    document.getElementById('exitGameBtn')!.onclick = () => {
      if (this.playMode === 'online' && this.roomState) {
        this.net.returnLobby();
      }
      this.screen = this.roomState ? 'lobby' : 'menu';
      this.render();
    };
    document.getElementById('hintToggleBtn')!.onclick = () => {
      this.showHint = !this.showHint;
      this.render();
    };
    document.getElementById('muteGameBtn')!.onclick = () => {
      this.sound.toggleMute();
      this.render();
    };
    document.getElementById('swapPosBtn')!.onclick = () => {
      const nextSwap = !this.swapStartRoles;
      if (this.playMode === 'online') {
        this.net.startLevel(this.currentLevel.id, nextSwap);
      } else {
        this.startGame(this.currentLevel.id, nextSwap);
      }
    };
    document.getElementById('restartBtn')!.onclick = () => {
      if (this.playMode === 'online') {
        this.net.restartLevel();
      } else {
        this.startGame(this.currentLevel.id, this.swapStartRoles);
      }
    };

    const switchBtn = document.getElementById('switchCharBtn');
    if (switchBtn) {
      switchBtn.onclick = () => {
        this.activeRole = this.activeRole === 'girl' ? 'boy' : 'girl';
        this.localTouchInput = { ...EMPTY_INPUT };
        this.render();
      };
    }

    this.root.querySelectorAll('[data-emote]').forEach((el) => {
      (el as HTMLElement).onclick = () => {
        const emote = (el as HTMLElement).dataset.emote as EmoteType;
        this.triggerEmote(emote);
      };
    });

    this.bindTouchDeck();
    this.startGameLoop();
  }

  private triggerEmote(emote: EmoteType): void {
    if (!this.sim) return;
    this.sound.unlock();
    this.sound.playEmote();
    const role = this.playMode === 'pcDual' ? 'girl' : this.activeRole;
    this.sim.emotes.push({
      id: Date.now() + Math.random(),
      role,
      type: emote,
      timer: 2.4
    });
    if (this.playMode === 'online') {
      this.net.sendEmote(role, emote);
    }
  }

  private bindTouchDeck(): void {
    this.activePointers.clear();
    this.localTouchInput = { ...EMPTY_INPUT };

    const recompute = () => {
      const next: InputState = { ...EMPTY_INPUT };
      for (const k of this.activePointers.values()) {
        next[k] = true;
      }
      this.localTouchInput = next;
    };

    this.root.querySelectorAll<HTMLElement>('[data-key]').forEach((btn) => {
      const key = btn.dataset.key as keyof InputState;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.sound.unlock();
        btn.setPointerCapture?.(e.pointerId);
        this.activePointers.set(e.pointerId, key);
        btn.classList.add('pressed');
        recompute();
      });
      const release = (e: PointerEvent) => {
        this.activePointers.delete(e.pointerId);
        btn.classList.remove('pressed');
        recompute();
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
    });
  }

  private startGameLoop(): void {
    const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement | null;
    if (!canvas || !this.sim) return;

    this.lastFrameMs = performance.now();
    this.accumulator = 0;

    const frame = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - this.lastFrameMs) / 1000);
      this.lastFrameMs = nowMs;

      if (this.sim) {
        const isGuestOnline = this.playMode === 'online' && this.roomState?.youAre === 'guest';

        if (isGuestOnline) {
          // Guest: 0ms immediate input send on change + 60Hz local player prediction + smooth remote interpolation
          const localInput = this.getKeyboardInputForRole(this.activeRole);
          this.net.sendInput(localInput);
          this.accumulator += dt;
          while (this.accumulator >= FIXED_DT) {
            stepPredictedPlayer(this.currentLevel, this.sim, this.activeRole, localInput, FIXED_DT);
            this.accumulator -= FIXED_DT;
          }
          interpolateGuestFrame(this.sim, this.latestSnapshot, this.activeRole, dt);
        } else {
          // Authoritative host or local simulation
          this.accumulator += dt;
          while (this.accumulator >= FIXED_DT) {
            const inputs: Record<Role, InputState> =
              this.playMode === 'online'
                ? {
                    girl:
                      this.activeRole === 'girl'
                        ? this.getKeyboardInputForRole('girl')
                        : this.guestRemoteInput,
                    boy:
                      this.activeRole === 'boy'
                        ? this.getKeyboardInputForRole('boy')
                        : this.guestRemoteInput
                  }
                : {
                    girl: this.getKeyboardInputForRole('girl'),
                    boy: this.getKeyboardInputForRole('boy')
                  };

            stepSim(this.currentLevel, this.sim, inputs, FIXED_DT);
            this.sound.playEvents(this.sim.events);
            this.accumulator -= FIXED_DT;
          }

          if (this.playMode === 'online' && !this.completeModalShown) {
            this.snapshotAccum += dt;
            if (this.snapshotAccum >= 0.033 || this.sim.phase === 'complete') {
              this.snapshotAccum = 0;
              const snap = createSnapshot(this.sim);
              const sig = `${snap.players.girl.x},${snap.players.girl.y}|${snap.players.boy.x},${snap.players.boy.y}|${snap.phase}|${snap.beatActive}|${snap.events.length}`;
              const now = performance.now();
              if (
                sig !== this.lastHostSnapshotSig ||
                snap.events.length > 0 ||
                this.sim.phase === 'complete' ||
                now - this.lastHostSnapshotSentMs >= 250
              ) {
                this.lastHostSnapshotSig = sig;
                this.lastHostSnapshotSentMs = now;
                this.net.sendSnapshot(snap);
              }
            }
          }

          if (this.sim.phase === 'complete' && !this.completeModalShown) {
            this.handleLevelComplete();
          }
        }

        // Guard player bounds inside tower during render
        void PLAYER_W;
        void PLAYER_H;
        void TILE;
        this.renderer.render(canvas, this.currentLevel, this.sim, this.progress.profiles);
      }

      this.rafId = requestAnimationFrame(frame);
    };

    this.rafId = requestAnimationFrame(frame);
  }

  private handleLevelComplete(): void {
    this.completeModalShown = true;
    document.querySelectorAll('.overlay-modal').forEach((el) => el.remove());
    const lvl = this.currentLevel;
    if (!this.progress.completedLevels.includes(lvl.id)) {
      this.progress.completedLevels.push(lvl.id);
      this.progress.completedLevels.sort((a, b) => a - b);
      saveProgress(this.progress);
    }

    const isFinal = lvl.id === 20;

    const modal = document.createElement('div');
    modal.className = 'overlay-modal';
    modal.innerHTML = `
      <div class="card stack" style="text-align:center">
        <div style="font-size:2.4rem">${isFinal ? '🎆💞🎆' : '💞✨'}</div>
        <h2 style="margin:0;color:#d6336c">${isFinal ? 'Büyük Kavuşma Tamamlandı!' : `${lvl.id}. Bölüm Tamamlandı!`}</h2>
        <p style="margin:0;font-style:italic;color:#5b4252">“${escapeHtml(lvl.quote)}”</p>
        <div class="hud-sub">Albümde ${this.progress.completedLevels.length}/20 hatıra kartı açıldı!</div>
        ${
          isFinal
            ? `<button id="modalCertBtn" class="btn btn-primary">🏆 Kavuşma Sertifikasını İndir</button>`
            : `<button id="modalNextBtn" class="btn btn-primary">Sonraki Bölüm (${lvl.id + 1}) →</button>`
        }
        <button id="modalMenuBtn" class="btn btn-soft">🗺️ Bölüm Haritası</button>
      </div>
    `;
    document.body.appendChild(modal);

    const certBtn = document.getElementById('modalCertBtn');
    if (certBtn) {
      certBtn.onclick = () =>
        downloadReunionCertificate(
          this.progress.profiles.girl,
          this.progress.profiles.boy,
          this.progress.completedLevels.length
        );
    }
    const nextBtn = document.getElementById('modalNextBtn');
    if (nextBtn) {
      nextBtn.onclick = () => {
        modal.remove();
        const nextId = Math.min(LEVELS.length, lvl.id + 1);
        if (this.playMode === 'online') {
          this.net.nextLevel(nextId, this.swapStartRoles);
        } else {
          this.startGame(nextId, this.swapStartRoles);
        }
      };
    }
    document.getElementById('modalMenuBtn')!.onclick = () => {
      modal.remove();
      if (this.playMode === 'online' && this.roomState) {
        this.net.returnLobby();
      }
      this.screen = 'map';
      this.render();
    };
  }
}

new KavusmaApp();
