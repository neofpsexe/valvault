import { describe, expect, it } from 'vitest';
import {
  computeCm360,
  computeEdpi,
  formatAzSummaryText,
  formatKeyboardEventLabel,
  formatMouseButtonLabel,
  KEYBIND_GROUPS,
} from '../src/shared/azHelpers';
import { DEFAULT_AZ_SETTINGS } from '../src/shared/mockBridge';

describe('azHelpers', () => {
  it('computes eDPI and cm/360 accurately for VALORANT yaw 0.07', () => {
    expect(computeEdpi(800, 0.32)).toBe(256);
    expect(computeCm360(800, 0.32)).toBeCloseTo(51.0268, 3);
    expect(computeEdpi(0, 0.5)).toBe(0);
    expect(computeCm360(0, 0.5)).toBe(0);
  });

  it('formats keyboard and mouse captures cleanly', () => {
    expect(formatKeyboardEventLabel({ code: 'Escape', key: 'Escape' })).toBeNull();
    expect(formatKeyboardEventLabel({ code: 'ShiftLeft', key: 'Shift' })).toBe('Left Shift');
    expect(formatKeyboardEventLabel({ code: 'KeyQ', key: 'q' })).toBe('Q');
    expect(formatKeyboardEventLabel({ code: 'Digit4', key: '4' })).toBe('4');
    expect(formatKeyboardEventLabel({ code: 'Space', key: ' ' })).toBe('Space');
    expect(formatMouseButtonLabel(0)).toBe('Left Click');
    expect(formatMouseButtonLabel(2)).toBe('Right Click');
    expect(formatMouseButtonLabel(3)).toBe('Mouse 4');
    expect(formatMouseButtonLabel(4)).toBe('Mouse 5');
  });

  it('covers all 32 keyboard binds across 4 groups without duplicates', () => {
    const keys = KEYBIND_GROUPS.flatMap((g) => g.items.map((i) => i.key));
    expect(keys.length).toBe(32);
    expect(new Set(keys).size).toBe(32);
  });

  it('formats complete A–Z clipboard summary including handedness, sensitivity, and binds', () => {
    const text = formatAzSummaryText(
      {
        ...DEFAULT_AZ_SETTINGS,
        handedness: 'Left',
        mouseDpi: 1600,
        sensitivity: 0.25,
      },
      {
        resolution: '1280 × 960',
        resolutionX: 1280,
        resolutionY: 960,
        letterbox: false,
        displayMode: 'Fullscreen',
        fpsLabel: '240 FPS',
        vSync: false,
        capturedAt: '2026-12-29T00:00:00Z',
      }
    );

    expect(text).toContain('1280 × 960 (Fill)');
    expect(text).toContain('First-Person Handedness: Left-Handed');
    expect(text).toContain('DPI: 1600 | Sensitivity: 0.25 | eDPI: 400');
    expect(text).toContain('Ability 2: Q');
    expect(text).toContain('HRTF: On');
  });
});
