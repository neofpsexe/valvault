import {
  ActionResponse,
  AppPayload,
  AzPlayerSettings,
  ParsedLocalConfig,
  ValVaultBridge,
} from './types';
import { DEFAULT_LOCAL_CONFIG, formatFullscreenMode } from './iniEngine';

const STORAGE_KEY = 'valvault-minimal-preview-v2';

export const DEFAULT_AZ_SETTINGS: AzPlayerSettings = {
  handedness: 'Right',
  enemyHighlightColor: 'Yellow (Deuteranopia)',
  showCorpses: false,
  showBlood: false,
  showBulletTracers: true,
  showMatureContent: false,
  walkMode: 'Hold',
  crouchMode: 'Hold',
  autoEquipPrioritize: 'Strongest',
  dontAutoEquipMelee: true,
  mouseDpi: 800,
  sensitivity: 0.32,
  scopedMultiplier: 1.0,
  adsMultiplier: 1.0,
  rawInputBuffer: true,
  invertMouse: false,
  crosshairCode: '0;s;1;P;c;5;h;0;m;1;0l;4;0t;2;0o;1;0a;1;0f;0;1b;0',
  minimapRotate: 'Rotate',
  minimapCentered: false,
  minimapSize: 1.1,
  minimapZoom: 0.9,
  minimapVisionCones: true,
  minimapRegionNames: 'Always',
  masterVolume: 75,
  sfxVolume: 100,
  voiceOverVolume: 60,
  musicVolume: 0,
  menuMusicVolume: 15,
  hrtfEnabled: true,
  teamVoiceVolume: 85,
  partyVoiceVolume: 90,
  muteWhenMinimized: true,
  monoAudio: false,
  keyboard: {
    moveForward: 'W',
    moveBack: 'S',
    moveLeft: 'A',
    moveRight: 'D',
    walk: 'Left Shift',
    crouch: 'Left Ctrl',
    jumpPrimary: 'Space',
    jumpSecondary: 'Mouse Wheel Down',
    fire: 'Left Click',
    altFire: 'Right Click',
    reload: 'R',
    primaryWeapon: '1',
    secondaryWeapon: '2',
    melee: '3',
    spike: '4',
    lastUsedWeapon: 'Unbound',
    dropWeapon: 'G',
    inspectWeapon: 'Y',
    useObject: 'F',
    ability1: 'C',
    ability2: 'Q',
    ability3: 'E',
    ultimate: 'X',
    ping: 'Z',
    pingWheel: 'Mouse 4',
    teamVoice: 'V',
    partyVoice: 'U',
    radioCommand: ',',
    scoreboard: 'Tab',
    mapToggle: 'M',
    buyMenu: 'B',
    spray: 'T',
  },
};

interface MockAccount {
  id: string;
  isLastActive: boolean;
  config: ParsedLocalConfig;
}

interface MockState {
  autoApply: boolean;
  gameRunning: boolean;
  savedMaster: { sourceId: string; capturedAt: string; config: ParsedLocalConfig } | null;
  lastAutoSyncAt: string | null;
  accounts: MockAccount[];
  azSettings?: AzPlayerSettings;
}

function mergeAzSettings(partial?: Partial<AzPlayerSettings>): AzPlayerSettings {
  return {
    ...DEFAULT_AZ_SETTINGS,
    ...partial,
    keyboard: {
      ...DEFAULT_AZ_SETTINGS.keyboard,
      ...(partial?.keyboard ?? {}),
    },
  };
}

function makeInitialState(): MockState {
  return {
    autoApply: false,
    gameRunning: false,
    savedMaster: null,
    lastAutoSyncAt: null,
    azSettings: structuredClone(DEFAULT_AZ_SETTINGS),
    accounts: [
      {
        id: 'main',
        isLastActive: true,
        config: {
          ...DEFAULT_LOCAL_CONFIG,
          resolutionX: 1920,
          resolutionY: 1080,
          fullscreenMode: 0,
          vSync: false,
          limitFpsAlways: true,
          maxFpsAlways: 240,
        },
      },
      {
        id: 'alt-1',
        isLastActive: false,
        config: {
          ...DEFAULT_LOCAL_CONFIG,
          fullscreenMode: 1,
          vSync: true,
          textureQuality: 2,
          limitFpsAlways: false,
        },
      },
      {
        id: 'alt-2',
        isLastActive: false,
        config: {
          ...DEFAULT_LOCAL_CONFIG,
          resolutionX: 1280,
          resolutionY: 960,
          vSync: false,
          textureQuality: 1,
          limitFpsAlways: true,
          maxFpsAlways: 144,
        },
      },
    ],
  };
}

function load(): MockState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as MockState;
  } catch {
    // ignore
  }
  const init = makeInitialState();
  save(init);
  return init;
}

function save(s: MockState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

function runSyncCycle(s: MockState): { synced: number; queued: boolean } {
  if (!s.savedMaster || !s.autoApply) return { synced: 0, queued: false };
  const masterJson = JSON.stringify(s.savedMaster.config);
  const mismatched = s.accounts.filter((a) => JSON.stringify(a.config) !== masterJson);
  if (mismatched.length === 0) return { synced: 0, queued: false };
  if (s.gameRunning) return { synced: 0, queued: true };

  for (const acc of mismatched) {
    acc.config = structuredClone(s.savedMaster.config);
  }
  s.lastAutoSyncAt = new Date().toISOString();
  return { synced: mismatched.length, queued: false };
}

function toPayload(s: MockState): AppPayload {
  const totalAccounts = s.accounts.length;
  const masterJson = s.savedMaster ? JSON.stringify(s.savedMaster.config) : null;
  const pendingAccounts = s.savedMaster
    ? s.accounts.filter((a) => JSON.stringify(a.config) !== masterJson).length
    : 0;
  const syncedAccounts = s.savedMaster ? totalAccounts - pendingAccounts : 0;

  const watcherState: AppPayload['watcherState'] = !s.autoApply
    ? 'off'
    : s.gameRunning && pendingAccounts > 0
      ? 'queued'
      : s.gameRunning
        ? 'game-sleep'
        : 'watching';

  return {
    isDesktop: false,
    isWindows: false,
    isSandbox: true,
    autoApply: s.autoApply,
    valorantRunning: s.gameRunning,
    simulatedGameRunning: s.gameRunning,
    watcherState,
    totalAccounts,
    syncedAccounts,
    pendingAccounts,
    hasSavedSettings: Boolean(s.savedMaster),
    savedSummary: s.savedMaster
      ? {
          resolution: `${s.savedMaster.config.resolutionX} × ${s.savedMaster.config.resolutionY}`,
          resolutionX: s.savedMaster.config.resolutionX,
          resolutionY: s.savedMaster.config.resolutionY,
          letterbox: s.savedMaster.config.letterbox,
          displayMode: formatFullscreenMode(s.savedMaster.config.fullscreenMode),
          fpsLabel: s.savedMaster.config.limitFpsAlways
            ? `${s.savedMaster.config.maxFpsAlways} FPS`
            : 'Uncapped FPS',
          vSync: s.savedMaster.config.vSync,
          capturedAt: s.savedMaster.capturedAt,
        }
      : null,
    lastAutoSyncAt: s.lastAutoSyncAt,
    azSettings: mergeAzSettings(s.azSettings),
  };
}

export function createBrowserMockBridge(): ValVaultBridge {
  return {
    async getState() {
      return toPayload(load());
    },
    async saveCurrentSettings(): Promise<ActionResponse> {
      const s = load();
      const active = s.accounts.find((a) => a.isLastActive) || s.accounts[0];
      s.savedMaster = {
        sourceId: active.id,
        capturedAt: new Date().toISOString(),
        config: structuredClone(active.config),
      };
      s.autoApply = true;
      const cycle = runSyncCycle(s);
      save(s);
      const state = toPayload(s);
      const message = cycle.queued
        ? `Saved. ${state.pendingAccounts} account(s) queued — auto-applies when VALORANT closes.`
        : cycle.synced > 0
          ? `Saved and applied to ${cycle.synced} other account(s).`
          : 'Current settings saved. Auto-Apply is ON.';
      return { ok: true, message, queued: cycle.queued, syncedCount: cycle.synced, state };
    },
    async applyResolutionPreset(
      width: number,
      height: number,
      letterbox: boolean
    ): Promise<ActionResponse> {
      if (width < 640 || width > 7680 || height < 480 || height > 4320) {
        throw new Error(`Invalid resolution ${width}×${height}. Allowed: 640–7680 × 480–4320.`);
      }
      const s = load();
      const active = s.accounts.find((a) => a.isLastActive) || s.accounts[0];
      const baseCfg = s.savedMaster
        ? structuredClone(s.savedMaster.config)
        : structuredClone(active.config);
      baseCfg.resolutionX = Math.round(width);
      baseCfg.resolutionY = Math.round(height);
      baseCfg.letterbox = letterbox;

      s.savedMaster = {
        sourceId: s.savedMaster?.sourceId || active.id,
        capturedAt: new Date().toISOString(),
        config: baseCfg,
      };
      s.autoApply = true;
      const cycle = runSyncCycle(s);
      save(s);
      const state = toPayload(s);
      const scaling = letterbox ? 'Letterbox' : 'Fill';
      const message = cycle.queued
        ? `Preset ${width}×${height} (${scaling}) saved — queued until VALORANT closes.`
        : cycle.synced > 0
          ? `Applied ${width}×${height} (${scaling}) to ${cycle.synced} account(s).`
          : `Saved ${width}×${height} (${scaling}) preset.`;
      return { ok: true, message, queued: cycle.queued, syncedCount: cycle.synced, state };
    },
    async saveAzSettings(settings: AzPlayerSettings): Promise<ActionResponse> {
      const s = load();
      s.azSettings = mergeAzSettings(settings);
      save(s);
      return {
        ok: true,
        message: 'A–Z settings saved offline.',
        queued: false,
        syncedCount: 0,
        state: toPayload(s),
      };
    },
    async setAutoApply(enabled: boolean): Promise<ActionResponse> {
      const s = load();
      s.autoApply = enabled;
      const cycle = enabled ? runSyncCycle(s) : { synced: 0, queued: false };
      save(s);
      const state = toPayload(s);
      const message = !enabled
        ? 'Auto-Apply paused.'
        : cycle.queued
          ? 'Auto-Apply ON — will sync as soon as VALORANT closes.'
          : cycle.synced > 0
            ? `Auto-Apply ON — synced ${cycle.synced} account(s).`
            : 'Auto-Apply ON.';
      return { ok: true, message, queued: cycle.queued, syncedCount: cycle.synced, state };
    },
    async setSimulatedGameRunning(running: boolean) {
      const s = load();
      s.gameRunning = running;
      if (!running && s.autoApply) runSyncCycle(s);
      save(s);
      return toPayload(s);
    },
    async simulateAccountSwitch(): Promise<ActionResponse> {
      const s = load();
      for (const a of s.accounts) a.isLastActive = false;
      s.accounts.push({
        id: `alt-${s.accounts.length + 1}`,
        isLastActive: true,
        config: {
          ...DEFAULT_LOCAL_CONFIG,
          fullscreenMode: 1,
          vSync: true,
          textureQuality: 2,
          limitFpsAlways: false,
        },
      });
      const cycle = runSyncCycle(s);
      save(s);
      const state = toPayload(s);
      const message = cycle.queued
        ? 'New account detected — queued until VALORANT closes.'
        : cycle.synced > 0
          ? 'New account detected — settings auto-applied.'
          : 'New account detected. Save settings & turn Auto-Apply ON.';
      return { ok: true, message, queued: cycle.queued, syncedCount: cycle.synced, state };
    },
    async resetSandboxDemo() {
      const fresh = makeInitialState();
      save(fresh);
      return toPayload(fresh);
    },
    async toggleAlwaysOnTop(enabled: boolean) {
      return enabled;
    },
    async hideToTray() {
      return false;
    },
  };
}
