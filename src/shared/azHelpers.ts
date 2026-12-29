import { AzKeyboardBinds, AzPlayerSettings, SavedSummary } from './types';

export function computeEdpi(dpi: number, sensitivity: number): number {
  if (!Number.isFinite(dpi) || !Number.isFinite(sensitivity) || dpi <= 0 || sensitivity <= 0) {
    return 0;
  }
  return Math.round(dpi * sensitivity);
}

/**
 * VALORANT yaw = 0.07 deg/dot.
 * cm/360 = (360 / (eDPI * 0.07)) * 2.54
 */
export function computeCm360(dpi: number, sensitivity: number): number {
  const edpi = dpi * sensitivity;
  if (!Number.isFinite(edpi) || edpi <= 0) return 0;
  return (360 / (edpi * 0.07)) * 2.54;
}

const CODE_LABELS: Record<string, string> = {
  Space: 'Space',
  ShiftLeft: 'Left Shift',
  ShiftRight: 'Right Shift',
  ControlLeft: 'Left Ctrl',
  ControlRight: 'Right Ctrl',
  AltLeft: 'Left Alt',
  AltRight: 'Right Alt',
  MetaLeft: 'Left Win',
  MetaRight: 'Right Win',
  Tab: 'Tab',
  CapsLock: 'Caps Lock',
  Enter: 'Enter',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Insert: 'Insert',
  Home: 'Home',
  End: 'End',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  ArrowUp: 'Up Arrow',
  ArrowDown: 'Down Arrow',
  ArrowLeft: 'Left Arrow',
  ArrowRight: 'Right Arrow',
};

export function formatKeyboardEventLabel(e: { code: string; key: string }): string | null {
  if (e.code === 'Escape' || e.key === 'Escape') return null;
  if (CODE_LABELS[e.code]) return CODE_LABELS[e.code];
  if (/^Key[A-Z]$/.test(e.code)) return e.code.slice(3);
  if (/^Digit[0-9]$/.test(e.code)) return e.code.slice(5);
  if (/^F([1-9]|1[0-2])$/.test(e.code)) return e.code;
  if (/^Numpad[0-9]$/.test(e.code)) return `Num ${e.code.slice(6)}`;
  if (e.key && e.key.length === 1 && e.key !== ' ') return e.key.toUpperCase();
  return e.code || e.key || null;
}

export function formatMouseButtonLabel(button: number): string {
  switch (button) {
    case 0:
      return 'Left Click';
    case 1:
      return 'Middle Click';
    case 2:
      return 'Right Click';
    case 3:
      return 'Mouse 4';
    case 4:
      return 'Mouse 5';
    default:
      return `Mouse ${button + 1}`;
  }
}

export interface KeybindGroup {
  title: string;
  items: { key: keyof AzKeyboardBinds; label: string }[];
}

export const KEYBIND_GROUPS: KeybindGroup[] = [
  {
    title: 'MOVEMENT',
    items: [
      { key: 'moveForward', label: 'Move Forward' },
      { key: 'moveBack', label: 'Move Back' },
      { key: 'moveLeft', label: 'Strafe Left' },
      { key: 'moveRight', label: 'Strafe Right' },
      { key: 'walk', label: 'Walk' },
      { key: 'crouch', label: 'Crouch' },
      { key: 'jumpPrimary', label: 'Jump (Primary)' },
      { key: 'jumpSecondary', label: 'Jump (Secondary)' },
    ],
  },
  {
    title: 'COMBAT & EQUIPMENT',
    items: [
      { key: 'fire', label: 'Fire' },
      { key: 'altFire', label: 'Alt Fire / ADS' },
      { key: 'reload', label: 'Reload' },
      { key: 'primaryWeapon', label: 'Primary Weapon' },
      { key: 'secondaryWeapon', label: 'Secondary Weapon' },
      { key: 'melee', label: 'Melee' },
      { key: 'spike', label: 'Equip Spike' },
      { key: 'lastUsedWeapon', label: 'Last Used Weapon' },
      { key: 'dropWeapon', label: 'Drop Equipped' },
      { key: 'inspectWeapon', label: 'Inspect Weapon' },
      { key: 'useObject', label: 'Use Object / Rope' },
    ],
  },
  {
    title: 'ABILITIES',
    items: [
      { key: 'ability1', label: 'Ability 1' },
      { key: 'ability2', label: 'Ability 2' },
      { key: 'ability3', label: 'Signature Ability' },
      { key: 'ultimate', label: 'Ultimate' },
    ],
  },
  {
    title: 'COMMS & INTERFACE',
    items: [
      { key: 'ping', label: 'Ping' },
      { key: 'pingWheel', label: 'Ping Wheel' },
      { key: 'teamVoice', label: 'Team Voice (PTT)' },
      { key: 'partyVoice', label: 'Party Voice (PTT)' },
      { key: 'radioCommand', label: 'Radio Commands' },
      { key: 'scoreboard', label: 'Scoreboard' },
      { key: 'mapToggle', label: 'Map Toggle' },
      { key: 'buyMenu', label: 'Buy Menu' },
      { key: 'spray', label: 'Spray' },
    ],
  },
];

export function formatAzSummaryText(
  az: AzPlayerSettings,
  savedSummary: SavedSummary | null
): string {
  const edpi = computeEdpi(az.mouseDpi, az.sensitivity);
  const cm360 = computeCm360(az.mouseDpi, az.sensitivity).toFixed(1);

  const lines: string[] = ['=== VALVAULT — A–Z VALORANT SETTINGS ==='];

  if (savedSummary) {
    lines.push(
      '',
      '[VIDEO / DISPLAY (.ini Auto-Synced)]',
      `Resolution: ${savedSummary.resolution} (${savedSummary.letterbox ? 'Letterbox' : 'Fill'})`,
      `Display: ${savedSummary.displayMode} | ${savedSummary.fpsLabel} | VSync ${savedSummary.vSync ? 'On' : 'Off'}`
    );
  }

  lines.push(
    '',
    '[HANDEDNESS & GENERAL]',
    `First-Person Handedness: ${az.handedness}-Handed`,
    `Enemy Highlight: ${az.enemyHighlightColor}`,
    `Walk: ${az.walkMode} | Crouch: ${az.crouchMode}`,
    `Auto-Equip: ${az.autoEquipPrioritize} | Skip Melee: ${az.dontAutoEquipMelee ? 'On' : 'Off'}`,
    `Corpses: ${az.showCorpses ? 'On' : 'Off'} | Blood: ${az.showBlood ? 'On' : 'Off'} | Tracers: ${az.showBulletTracers ? 'On' : 'Off'} | Mature: ${az.showMatureContent ? 'On' : 'Off'}`,
    '',
    '[MOUSE & SENSITIVITY]',
    `DPI: ${az.mouseDpi} | Sensitivity: ${az.sensitivity} | eDPI: ${edpi} (${cm360} cm/360°)`,
    `Scoped Mult: ${az.scopedMultiplier} | ADS Mult: ${az.adsMultiplier}`,
    `RawInputBuffer: ${az.rawInputBuffer ? 'On' : 'Off'} | Invert Mouse: ${az.invertMouse ? 'On' : 'Off'}`,
    '',
    '[CROSSHAIR CODE]',
    az.crosshairCode || '(none)',
    '',
    '[KEYBOARD & MOUSE BINDS]'
  );

  for (const group of KEYBIND_GROUPS) {
    lines.push(`-- ${group.title} --`);
    for (const item of group.items) {
      lines.push(`${item.label}: ${az.keyboard[item.key]}`);
    }
  }

  lines.push(
    '',
    '[MINIMAP]',
    `Orientation: ${az.minimapRotate} | Centered: ${az.minimapCentered ? 'On' : 'Off'}`,
    `Size: ${az.minimapSize.toFixed(2)} | Zoom: ${az.minimapZoom.toFixed(2)}`,
    `Vision Cones: ${az.minimapVisionCones ? 'On' : 'Off'} | Region Names: ${az.minimapRegionNames}`,
    '',
    '[AUDIO & VOICE]',
    `Master: ${az.masterVolume}% | SFX: ${az.sfxVolume}% | Voice-Over: ${az.voiceOverVolume}%`,
    `Music: ${az.musicVolume}% | Menu Music: ${az.menuMusicVolume}%`,
    `Team Voice: ${az.teamVoiceVolume}% | Party Voice: ${az.partyVoiceVolume}%`,
    `HRTF: ${az.hrtfEnabled ? 'On' : 'Off'} | Mute Minimized: ${az.muteWhenMinimized ? 'On' : 'Off'} | Mono: ${az.monoAudio ? 'On' : 'Off'}`
  );

  return lines.join('\n');
}
