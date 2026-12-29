export interface ParsedLocalConfig {
  resolutionX: number;
  resolutionY: number;
  fullscreenMode: 0 | 1 | 2;
  vSync: boolean;
  letterbox: boolean;
  resolutionQuality: number;
  materialQuality: number;
  textureQuality: number;
  detailQuality: number;
  uiQuality: number;
  antiAliasing: number;
  anisotropicFiltering: number;
  improveClarity: boolean;
  experimentalSharpening: boolean;
  bloom: boolean;
  distortion: boolean;
  castShadows: boolean;
  vignette: boolean;
  multithreadedRendering: boolean;
  limitFpsAlways: boolean;
  maxFpsAlways: number;
  limitFpsInMenus: boolean;
  maxFpsInMenus: number;
  limitFpsInBackground: boolean;
  maxFpsInBackground: number;
  limitFpsOnBattery: boolean;
  maxFpsOnBattery: number;
}

export interface LocalSettingDiff {
  key: keyof ParsedLocalConfig;
  label: string;
  category: 'Display' | 'Graphics' | 'Framerate';
  masterValue: string;
  accountValue: string;
}

export interface SavedSummary {
  resolution: string;
  resolutionX: number;
  resolutionY: number;
  letterbox: boolean;
  displayMode: string;
  fpsLabel: string;
  vSync: boolean;
  capturedAt: string;
}

export interface AzKeyboardBinds {
  moveForward: string;
  moveBack: string;
  moveLeft: string;
  moveRight: string;
  walk: string;
  crouch: string;
  jumpPrimary: string;
  jumpSecondary: string;
  fire: string;
  altFire: string;
  reload: string;
  primaryWeapon: string;
  secondaryWeapon: string;
  melee: string;
  spike: string;
  lastUsedWeapon: string;
  dropWeapon: string;
  inspectWeapon: string;
  useObject: string;
  ability1: string;
  ability2: string;
  ability3: string;
  ultimate: string;
  ping: string;
  pingWheel: string;
  teamVoice: string;
  partyVoice: string;
  radioCommand: string;
  scoreboard: string;
  mapToggle: string;
  buyMenu: string;
  spray: string;
}

export interface AzPlayerSettings {
  handedness: 'Right' | 'Left';
  enemyHighlightColor: 'Red' | 'Purple' | 'Yellow (Deuteranopia)' | 'Yellow (Protanopia)';
  showCorpses: boolean;
  showBlood: boolean;
  showBulletTracers: boolean;
  showMatureContent: boolean;
  walkMode: 'Hold' | 'Toggle';
  crouchMode: 'Hold' | 'Toggle';
  autoEquipPrioritize: 'Strongest' | 'Most Recent';
  dontAutoEquipMelee: boolean;
  mouseDpi: number;
  sensitivity: number;
  scopedMultiplier: number;
  adsMultiplier: number;
  rawInputBuffer: boolean;
  invertMouse: boolean;
  crosshairCode: string;
  minimapRotate: 'Rotate' | 'Fixed';
  minimapCentered: boolean;
  minimapSize: number;
  minimapZoom: number;
  minimapVisionCones: boolean;
  minimapRegionNames: 'Always' | 'Buy Phase Only' | 'Never';
  masterVolume: number;
  sfxVolume: number;
  voiceOverVolume: number;
  musicVolume: number;
  menuMusicVolume: number;
  hrtfEnabled: boolean;
  teamVoiceVolume: number;
  partyVoiceVolume: number;
  muteWhenMinimized: boolean;
  monoAudio: boolean;
  keyboard: AzKeyboardBinds;
}

export interface AppPayload {
  isDesktop: boolean;
  isWindows: boolean;
  isSandbox: boolean;
  autoApply: boolean;
  valorantRunning: boolean;
  simulatedGameRunning: boolean;
  watcherState: 'watching' | 'game-sleep' | 'queued' | 'off';
  totalAccounts: number;
  syncedAccounts: number;
  pendingAccounts: number;
  hasSavedSettings: boolean;
  savedSummary: SavedSummary | null;
  lastAutoSyncAt: string | null;
  azSettings: AzPlayerSettings;
}

export interface ActionResponse {
  ok: boolean;
  message: string;
  queued: boolean;
  syncedCount: number;
  state: AppPayload;
}

export interface ValVaultBridge {
  getState: () => Promise<AppPayload>;
  saveCurrentSettings: () => Promise<ActionResponse>;
  applyResolutionPreset: (
    width: number,
    height: number,
    letterbox: boolean
  ) => Promise<ActionResponse>;
  saveAzSettings: (settings: AzPlayerSettings) => Promise<ActionResponse>;
  setAutoApply: (enabled: boolean) => Promise<ActionResponse>;
  setSimulatedGameRunning: (running: boolean) => Promise<AppPayload>;
  simulateAccountSwitch: () => Promise<ActionResponse>;
  resetSandboxDemo: () => Promise<AppPayload>;
  toggleAlwaysOnTop: (enabled: boolean) => Promise<boolean>;
  hideToTray: () => Promise<boolean>;
}
