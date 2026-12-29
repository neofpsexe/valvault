import { describe, expect, it } from 'vitest';
import {
  buildGameUserSettingsIni,
  buildRiotUserSettingsIni,
  DEFAULT_LOCAL_CONFIG,
  diffLocalConfigs,
  extractLocalConfig,
  parseFolderMetadata,
  parseLastKnownUser,
} from '../src/shared/iniEngine';

describe('iniEngine', () => {
  it('round-trips GameUserSettings.ini and RiotUserSettings.ini cleanly', () => {
    const custom = {
      ...DEFAULT_LOCAL_CONFIG,
      resolutionX: 1280,
      resolutionY: 960,
      fullscreenMode: 0 as const,
      vSync: false,
      letterbox: false,
      materialQuality: 1,
      textureQuality: 2,
      detailQuality: 0,
      uiQuality: 1,
      antiAliasing: 2,
      anisotropicFiltering: 3,
      improveClarity: true,
      bloom: true,
      distortion: true,
      castShadows: true,
      multithreadedRendering: true,
      limitFpsAlways: true,
      maxFpsAlways: 240,
    };

    const rawGame = buildGameUserSettingsIni(custom);
    const rawRiot = buildRiotUserSettingsIni(custom);
    const parsed = extractLocalConfig(rawGame, rawRiot);

    expect(parsed.resolutionX).toBe(1280);
    expect(parsed.resolutionY).toBe(960);
    expect(parsed.fullscreenMode).toBe(0);
    expect(parsed.vSync).toBe(false);
    expect(parsed.letterbox).toBe(false);
    expect(parsed.materialQuality).toBe(1);
    expect(parsed.textureQuality).toBe(2);
    expect(parsed.antiAliasing).toBe(2);
    expect(parsed.anisotropicFiltering).toBe(3);
    expect(parsed.improveClarity).toBe(true);
    expect(parsed.bloom).toBe(true);
    expect(parsed.distortion).toBe(true);
    expect(parsed.castShadows).toBe(true);
    expect(parsed.limitFpsAlways).toBe(true);
    expect(parsed.maxFpsAlways).toBe(240);
  });

  it('computes accurate local config diffs between Main and Alt', () => {
    const main = { ...DEFAULT_LOCAL_CONFIG, resolutionX: 1920, resolutionY: 1080, textureQuality: 0, vSync: false };
    const alt = { ...DEFAULT_LOCAL_CONFIG, resolutionX: 1280, resolutionY: 960, textureQuality: 2, vSync: true };

    const diffs = diffLocalConfigs(main, alt);
    const keys = diffs.map((d) => d.key);

    expect(keys).toContain('resolutionX');
    expect(keys).toContain('textureQuality');
    expect(keys).toContain('vSync');
    expect(diffs.length).toBe(3);
  });

  it('parses LastKnownUser from RiotLocalMachine.ini and folder PUUID/region', () => {
    const raw = '[UserInfo]\r\nLastKnownUser=8f2a9c10-4b7d-4e3a-9c12-77a1f0011223\r\n';
    expect(parseLastKnownUser(raw)).toBe('8f2a9c10-4b7d-4e3a-9c12-77a1f0011223');

    const meta = parseFolderMetadata('8f2a9c10-4b7d-4e3a-9c12-77a1f0011223-na');
    expect(meta.puuid).toBe('8f2a9c10-4b7d-4e3a-9c12-77a1f0011223');
    expect(meta.region).toBe('NA');
  });
});
