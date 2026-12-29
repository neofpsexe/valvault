import { LocalSettingDiff, ParsedLocalConfig } from './types';

export const DEFAULT_LOCAL_CONFIG: ParsedLocalConfig = {
  resolutionX: 1920,
  resolutionY: 1080,
  fullscreenMode: 0,
  vSync: false,
  letterbox: true,
  resolutionQuality: 100,
  materialQuality: 0,
  textureQuality: 0,
  detailQuality: 0,
  uiQuality: 0,
  antiAliasing: 0,
  anisotropicFiltering: 1,
  improveClarity: false,
  experimentalSharpening: false,
  bloom: false,
  distortion: false,
  castShadows: false,
  vignette: false,
  multithreadedRendering: true,
  limitFpsAlways: false,
  maxFpsAlways: 240,
  limitFpsInMenus: true,
  maxFpsInMenus: 144,
  limitFpsInBackground: true,
  maxFpsInBackground: 30,
  limitFpsOnBattery: true,
  maxFpsOnBattery: 60,
};

/**
 * Parses an INI file into section -> key -> value map while remaining resilient
 * to Windows CRLF, blank lines, comments, and duplicate sections.
 */
export function parseIniSections(raw: string): Record<string, Record<string, string>> {
  const sections: Record<string, Record<string, string>> = {};
  let currentSection = '__root__';
  sections[currentSection] = {};

  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) {
      continue;
    }
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      currentSection = trimmed.slice(1, -1).trim();
      if (!sections[currentSection]) {
        sections[currentSection] = {};
      }
      continue;
    }
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex > 0) {
      const key = trimmed.slice(0, eqIndex).trim();
      const val = trimmed.slice(eqIndex + 1).trim();
      sections[currentSection][key] = val;
    }
  }
  return sections;
}

function findKey(sections: Record<string, Record<string, string>>, key: string): string | undefined {
  for (const sec of Object.values(sections)) {
    if (key in sec) {
      return sec[key];
    }
  }
  return undefined;
}

function parseBool(val: string | undefined, fallback: boolean): boolean {
  if (val === undefined) return fallback;
  const lower = val.toLowerCase();
  if (lower === 'true' || lower === '1') return true;
  if (lower === 'false' || lower === '0') return false;
  return fallback;
}

function parseNum(val: string | undefined, fallback: number): number {
  if (val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Extracts structured, human-readable VALORANT Video/Graphics/FPS settings
 * from GameUserSettings.ini and RiotUserSettings.ini.
 */
export function extractLocalConfig(
  rawGameUserSettings: string,
  rawRiotUserSettings: string
): ParsedLocalConfig {
  const game = parseIniSections(rawGameUserSettings || '');
  const riot = parseIniSections(rawRiotUserSettings || '');

  const fullscreenRaw = parseNum(
    findKey(game, 'FullscreenMode') ?? findKey(game, 'PreferredFullscreenMode'),
    DEFAULT_LOCAL_CONFIG.fullscreenMode
  );
  const fullscreenMode: 0 | 1 | 2 = fullscreenRaw === 1 ? 1 : fullscreenRaw === 2 ? 2 : 0;

  const disableDistortion = parseBool(
    findKey(riot, 'EAresBoolSettingName::DisableDistortion'),
    !DEFAULT_LOCAL_CONFIG.distortion
  );

  return {
    resolutionX: Math.round(
      parseNum(
        findKey(game, 'ResolutionSizeX') ?? findKey(game, 'LastUserConfirmedResolutionSizeX'),
        DEFAULT_LOCAL_CONFIG.resolutionX
      )
    ),
    resolutionY: Math.round(
      parseNum(
        findKey(game, 'ResolutionSizeY') ?? findKey(game, 'LastUserConfirmedResolutionSizeY'),
        DEFAULT_LOCAL_CONFIG.resolutionY
      )
    ),
    fullscreenMode,
    vSync: parseBool(findKey(game, 'bUseVSync'), DEFAULT_LOCAL_CONFIG.vSync),
    letterbox: parseBool(findKey(game, 'bShouldLetterbox'), DEFAULT_LOCAL_CONFIG.letterbox),
    resolutionQuality: Math.round(
      parseNum(findKey(game, 'sg.ResolutionQuality'), DEFAULT_LOCAL_CONFIG.resolutionQuality)
    ),
    materialQuality: Math.round(
      parseNum(
        findKey(riot, 'EAresIntSettingName::MaterialQuality') ?? findKey(game, 'sg.ShadingQuality'),
        DEFAULT_LOCAL_CONFIG.materialQuality
      )
    ),
    textureQuality: Math.round(
      parseNum(
        findKey(riot, 'EAresIntSettingName::TextureQuality') ?? findKey(game, 'sg.TextureQuality'),
        DEFAULT_LOCAL_CONFIG.textureQuality
      )
    ),
    detailQuality: Math.round(
      parseNum(
        findKey(riot, 'EAresIntSettingName::DetailQuality') ?? findKey(game, 'sg.EffectsQuality'),
        DEFAULT_LOCAL_CONFIG.detailQuality
      )
    ),
    uiQuality: Math.round(
      parseNum(findKey(riot, 'EAresIntSettingName::UIQuality'), DEFAULT_LOCAL_CONFIG.uiQuality)
    ),
    antiAliasing: Math.round(
      parseNum(
        findKey(riot, 'EAresIntSettingName::AntiAliasing') ?? findKey(game, 'sg.AntiAliasingQuality'),
        DEFAULT_LOCAL_CONFIG.antiAliasing
      )
    ),
    anisotropicFiltering: Math.round(
      parseNum(
        findKey(riot, 'EAresIntSettingName::AnisotropicFiltering'),
        DEFAULT_LOCAL_CONFIG.anisotropicFiltering
      )
    ),
    improveClarity: parseBool(
      findKey(riot, 'EAresBoolSettingName::ImproveClarity'),
      DEFAULT_LOCAL_CONFIG.improveClarity
    ),
    experimentalSharpening: parseBool(
      findKey(riot, 'EAresBoolSettingName::ExperimentalSharpening'),
      DEFAULT_LOCAL_CONFIG.experimentalSharpening
    ),
    bloom: parseBool(
      findKey(riot, 'EAresBoolSettingName::EnableBloom'),
      parseNum(findKey(riot, 'EAresIntSettingName::BloomQuality'), 0) > 0
    ),
    distortion: !disableDistortion,
    castShadows: parseBool(
      findKey(riot, 'EAresBoolSettingName::CastShadows'),
      parseNum(findKey(game, 'sg.ShadowQuality'), 0) > 0
    ),
    vignette: parseBool(findKey(riot, 'EAresBoolSettingName::Vignette'), DEFAULT_LOCAL_CONFIG.vignette),
    multithreadedRendering: parseBool(
      findKey(riot, 'EAresBoolSettingName::MultithreadedRendering'),
      DEFAULT_LOCAL_CONFIG.multithreadedRendering
    ),
    limitFpsAlways: parseBool(
      findKey(riot, 'EAresBoolSettingName::LimitFramerateAlways'),
      DEFAULT_LOCAL_CONFIG.limitFpsAlways
    ),
    maxFpsAlways: Math.round(
      parseNum(findKey(riot, 'EAresFloatSettingName::MaxFramerateAlways'), DEFAULT_LOCAL_CONFIG.maxFpsAlways)
    ),
    limitFpsInMenus: parseBool(
      findKey(riot, 'EAresBoolSettingName::LimitFramerateInMenus'),
      DEFAULT_LOCAL_CONFIG.limitFpsInMenus
    ),
    maxFpsInMenus: Math.round(
      parseNum(findKey(riot, 'EAresFloatSettingName::MaxFramerateInMenus'), DEFAULT_LOCAL_CONFIG.maxFpsInMenus)
    ),
    limitFpsInBackground: parseBool(
      findKey(riot, 'EAresBoolSettingName::LimitFramerateInBackground'),
      DEFAULT_LOCAL_CONFIG.limitFpsInBackground
    ),
    maxFpsInBackground: Math.round(
      parseNum(
        findKey(riot, 'EAresFloatSettingName::MaxFramerateInBackground'),
        DEFAULT_LOCAL_CONFIG.maxFpsInBackground
      )
    ),
    limitFpsOnBattery: parseBool(
      findKey(riot, 'EAresBoolSettingName::LimitFramerateOnBattery'),
      DEFAULT_LOCAL_CONFIG.limitFpsOnBattery
    ),
    maxFpsOnBattery: Math.round(
      parseNum(
        findKey(riot, 'EAresFloatSettingName::MaxFramerateOnBattery'),
        DEFAULT_LOCAL_CONFIG.maxFpsOnBattery
      )
    ),
  };
}

export function formatFullscreenMode(mode: 0 | 1 | 2): string {
  if (mode === 0) return 'Fullscreen';
  if (mode === 1) return 'Windowed Fullscreen';
  return 'Windowed';
}

export function formatQualityTier(level: number): string {
  if (level <= 0) return 'Low';
  if (level === 1) return 'Medium';
  return 'High';
}

export function formatAntiAliasing(level: number): string {
  switch (level) {
    case 0:
      return 'None';
    case 1:
      return 'FXAA';
    case 2:
      return 'MSAA 2x';
    case 3:
      return 'MSAA 4x';
    default:
      return `Level ${level}`;
  }
}

export function formatAnisotropic(level: number): string {
  const map = ['1x', '2x', '4x', '8x', '16x'];
  return map[level] ?? `${level}x`;
}

export function diffLocalConfigs(
  master: ParsedLocalConfig,
  account: ParsedLocalConfig
): LocalSettingDiff[] {
  const diffs: LocalSettingDiff[] = [];

  const check = (
    key: keyof ParsedLocalConfig,
    label: string,
    category: LocalSettingDiff['category'],
    mVal: string,
    aVal: string
  ) => {
    if (mVal !== aVal) {
      diffs.push({ key, label, category, masterValue: mVal, accountValue: aVal });
    }
  };

  check(
    'resolutionX',
    'Resolution',
    'Display',
    `${master.resolutionX} × ${master.resolutionY}`,
    `${account.resolutionX} × ${account.resolutionY}`
  );
  check(
    'fullscreenMode',
    'Display Mode',
    'Display',
    formatFullscreenMode(master.fullscreenMode),
    formatFullscreenMode(account.fullscreenMode)
  );
  check('vSync', 'VSync', 'Display', master.vSync ? 'On' : 'Off', account.vSync ? 'On' : 'Off');
  check(
    'letterbox',
    'Aspect Ratio Method',
    'Display',
    master.letterbox ? 'Letterbox' : 'Fill',
    account.letterbox ? 'Letterbox' : 'Fill'
  );
  check(
    'multithreadedRendering',
    'Multithreaded Rendering',
    'Graphics',
    master.multithreadedRendering ? 'On' : 'Off',
    account.multithreadedRendering ? 'On' : 'Off'
  );
  check(
    'materialQuality',
    'Material Quality',
    'Graphics',
    formatQualityTier(master.materialQuality),
    formatQualityTier(account.materialQuality)
  );
  check(
    'textureQuality',
    'Texture Quality',
    'Graphics',
    formatQualityTier(master.textureQuality),
    formatQualityTier(account.textureQuality)
  );
  check(
    'detailQuality',
    'Detail Quality',
    'Graphics',
    formatQualityTier(master.detailQuality),
    formatQualityTier(account.detailQuality)
  );
  check(
    'uiQuality',
    'UI Quality',
    'Graphics',
    formatQualityTier(master.uiQuality),
    formatQualityTier(account.uiQuality)
  );
  check(
    'antiAliasing',
    'Anti-Aliasing',
    'Graphics',
    formatAntiAliasing(master.antiAliasing),
    formatAntiAliasing(account.antiAliasing)
  );
  check(
    'anisotropicFiltering',
    'Anisotropic Filtering',
    'Graphics',
    formatAnisotropic(master.anisotropicFiltering),
    formatAnisotropic(account.anisotropicFiltering)
  );
  check(
    'improveClarity',
    'Improve Clarity',
    'Graphics',
    master.improveClarity ? 'On' : 'Off',
    account.improveClarity ? 'On' : 'Off'
  );
  check(
    'experimentalSharpening',
    'Experimental Sharpening',
    'Graphics',
    master.experimentalSharpening ? 'On' : 'Off',
    account.experimentalSharpening ? 'On' : 'Off'
  );
  check('bloom', 'Bloom', 'Graphics', master.bloom ? 'On' : 'Off', account.bloom ? 'On' : 'Off');
  check(
    'distortion',
    'Distortion',
    'Graphics',
    master.distortion ? 'On' : 'Off',
    account.distortion ? 'On' : 'Off'
  );
  check(
    'castShadows',
    'Cast Shadows',
    'Graphics',
    master.castShadows ? 'On' : 'Off',
    account.castShadows ? 'On' : 'Off'
  );
  check('vignette', 'Vignette', 'Graphics', master.vignette ? 'On' : 'Off', account.vignette ? 'On' : 'Off');
  check(
    'limitFpsAlways',
    'Limit FPS Always',
    'Framerate',
    master.limitFpsAlways ? `On (${master.maxFpsAlways} FPS)` : 'Off (Uncapped)',
    account.limitFpsAlways ? `On (${account.maxFpsAlways} FPS)` : 'Off (Uncapped)'
  );
  check(
    'limitFpsInMenus',
    'Limit FPS in Menus',
    'Framerate',
    master.limitFpsInMenus ? `On (${master.maxFpsInMenus} FPS)` : 'Off',
    account.limitFpsInMenus ? `On (${account.maxFpsInMenus} FPS)` : 'Off'
  );
  check(
    'limitFpsInBackground',
    'Limit FPS in Background',
    'Framerate',
    master.limitFpsInBackground ? `On (${master.maxFpsInBackground} FPS)` : 'Off',
    account.limitFpsInBackground ? `On (${account.maxFpsInBackground} FPS)` : 'Off'
  );

  return diffs;
}

/**
 * Generates realistic VALORANT GameUserSettings.ini text from ParsedLocalConfig
 * (used for sandbox creation & downloadable templates).
 */
export function buildGameUserSettingsIni(cfg: ParsedLocalConfig): string {
  return [
    '[/Script/ShooterGame.ShooterGameUserSettings]',
    `bUseVSync=${cfg.vSync ? 'True' : 'False'}`,
    'bUseDynamicResolution=False',
    `ResolutionSizeX=${cfg.resolutionX}`,
    `ResolutionSizeY=${cfg.resolutionY}`,
    `LastUserConfirmedResolutionSizeX=${cfg.resolutionX}`,
    `LastUserConfirmedResolutionSizeY=${cfg.resolutionY}`,
    'WindowPosX=-1',
    'WindowPosY=-1',
    `FullscreenMode=${cfg.fullscreenMode}`,
    `LastConfirmedFullscreenMode=${cfg.fullscreenMode}`,
    `PreferredFullscreenMode=${cfg.fullscreenMode}`,
    `bShouldLetterbox=${cfg.letterbox ? 'True' : 'False'}`,
    `bLastConfirmedShouldLetterbox=${cfg.letterbox ? 'True' : 'False'}`,
    '',
    '[ScalabilityGroups]',
    `sg.ResolutionQuality=${cfg.resolutionQuality.toFixed(6)}`,
    'sg.ViewDistanceQuality=3',
    `sg.AntiAliasingQuality=${cfg.antiAliasing}`,
    `sg.ShadowQuality=${cfg.castShadows ? 2 : 0}`,
    'sg.PostProcessQuality=0',
    `sg.TextureQuality=${cfg.textureQuality}`,
    `sg.EffectsQuality=${cfg.detailQuality}`,
    'sg.FoliageQuality=0',
    `sg.ShadingQuality=${cfg.materialQuality}`,
    '',
  ].join('\r\n');
}

export function buildRiotUserSettingsIni(cfg: ParsedLocalConfig): string {
  return [
    '[Settings]',
    'LocalSettingsVersion=5',
    `EAresIntSettingName::MaterialQuality=${cfg.materialQuality}`,
    `EAresIntSettingName::TextureQuality=${cfg.textureQuality}`,
    `EAresIntSettingName::DetailQuality=${cfg.detailQuality}`,
    `EAresIntSettingName::UIQuality=${cfg.uiQuality}`,
    `EAresIntSettingName::BloomQuality=${cfg.bloom ? 1 : 0}`,
    `EAresIntSettingName::AntiAliasing=${cfg.antiAliasing}`,
    `EAresIntSettingName::AnisotropicFiltering=${cfg.anisotropicFiltering}`,
    `EAresBoolSettingName::DisableDistortion=${cfg.distortion ? 'False' : 'True'}`,
    `EAresBoolSettingName::ImproveClarity=${cfg.improveClarity ? 'True' : 'False'}`,
    `EAresBoolSettingName::ExperimentalSharpening=${cfg.experimentalSharpening ? 'True' : 'False'}`,
    `EAresBoolSettingName::EnableBloom=${cfg.bloom ? 'True' : 'False'}`,
    `EAresBoolSettingName::CastShadows=${cfg.castShadows ? 'True' : 'False'}`,
    `EAresBoolSettingName::Vignette=${cfg.vignette ? 'True' : 'False'}`,
    `EAresBoolSettingName::MultithreadedRendering=${cfg.multithreadedRendering ? 'True' : 'False'}`,
    `EAresBoolSettingName::LimitFramerateAlways=${cfg.limitFpsAlways ? 'True' : 'False'}`,
    `EAresFloatSettingName::MaxFramerateAlways=${cfg.maxFpsAlways.toFixed(6)}`,
    `EAresBoolSettingName::LimitFramerateInMenus=${cfg.limitFpsInMenus ? 'True' : 'False'}`,
    `EAresFloatSettingName::MaxFramerateInMenus=${cfg.maxFpsInMenus.toFixed(6)}`,
    `EAresBoolSettingName::LimitFramerateInBackground=${cfg.limitFpsInBackground ? 'True' : 'False'}`,
    `EAresFloatSettingName::MaxFramerateInBackground=${cfg.maxFpsInBackground.toFixed(6)}`,
    `EAresBoolSettingName::LimitFramerateOnBattery=${cfg.limitFpsOnBattery ? 'True' : 'False'}`,
    `EAresFloatSettingName::MaxFramerateOnBattery=${cfg.maxFpsOnBattery.toFixed(6)}`,
    '',
  ].join('\r\n');
}

export function parseLastKnownUser(rawRiotLocalMachineIni: string): string | null {
  const sections = parseIniSections(rawRiotLocalMachineIni || '');
  const user = findKey(sections, 'LastKnownUser');
  return user && user.trim().length > 0 ? user.trim() : null;
}

export function parseFolderMetadata(folderName: string): { puuid: string; region: string } {
  // Standard VALORANT folder format: "<uuid>-<region>" e.g. "a1b2c3d4-e5f6-4789-abcd-1234567890ab-na"
  const match = folderName.match(
    /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})(?:-([a-zA-Z0-9]+))?$/
  );
  if (match) {
    return {
      puuid: match[1].toLowerCase(),
      region: (match[2] || 'unknown').toUpperCase(),
    };
  }
  return {
    puuid: folderName,
    region: 'LOCAL',
  };
}
