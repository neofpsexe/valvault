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
  setAutoApply: (enabled: boolean) => Promise<ActionResponse>;
  setSimulatedGameRunning: (running: boolean) => Promise<AppPayload>;
  simulateAccountSwitch: () => Promise<ActionResponse>;
  resetSandboxDemo: () => Promise<AppPayload>;
  hideToTray: () => Promise<boolean>;
}
