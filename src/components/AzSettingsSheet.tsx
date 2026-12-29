import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, X } from 'lucide-react';
import { AzKeyboardBinds, AzPlayerSettings, SavedSummary } from '../shared/types';
import { DEFAULT_AZ_SETTINGS } from '../shared/mockBridge';
import {
  computeCm360,
  computeEdpi,
  formatAzSummaryText,
  formatKeyboardEventLabel,
  formatMouseButtonLabel,
  KEYBIND_GROUPS,
} from '../shared/azHelpers';

type AzSection = 'aim' | 'keyboard' | 'map-audio' | 'all';

interface AzSettingsSheetProps {
  settings: AzPlayerSettings;
  savedSummary: SavedSummary | null;
  busy: boolean;
  onSave: (next: AzPlayerSettings) => Promise<boolean>;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string) => void;
}

const ENEMY_COLORS: AzPlayerSettings['enemyHighlightColor'][] = [
  'Red',
  'Purple',
  'Yellow (Deuteranopia)',
  'Yellow (Protanopia)',
];

const REGION_MODES: AzPlayerSettings['minimapRegionNames'][] = [
  'Always',
  'Buy Phase Only',
  'Never',
];

function BoolPill({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="interactive-tile rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-left"
    >
      <span className="text-[11px] text-muted truncate">{label}</span>
      <span
        className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded shrink-0 ${
          value ? 'badge-solid' : 'theme-pill text-dim'
        }`}
      >
        {value ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

function VolumeRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted">{label}</span>
        <span className="font-mono text-main font-semibold">{value}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 cursor-pointer"
      />
    </div>
  );
}

export function AzSettingsSheet({
  settings,
  savedSummary,
  busy,
  onSave,
  onNotify,
}: AzSettingsSheetProps) {
  const [draft, setDraft] = useState<AzPlayerSettings>(settings);
  const [section, setSection] = useState<AzSection>('aim');
  const [recordingKey, setRecordingKey] = useState<keyof AzKeyboardBinds | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings),
    [draft, settings]
  );

  // Live Keyboard / Mouse Button / Scroll Wheel Keybind Recorder
  useEffect(() => {
    if (!recordingKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const label = formatKeyboardEventLabel(e);
      if (label) {
        setDraft((prev) => ({
          ...prev,
          keyboard: { ...prev.keyboard, [recordingKey]: label },
        }));
      }
      setRecordingKey(null);
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-keybind-control="true"]')) return;
      e.preventDefault();
      e.stopPropagation();
      const label = formatMouseButtonLabel(e.button);
      setDraft((prev) => ({
        ...prev,
        keyboard: { ...prev.keyboard, [recordingKey]: label },
      }));
      setRecordingKey(null);
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const label = e.deltaY < 0 ? 'Mouse Wheel Up' : 'Mouse Wheel Down';
      setDraft((prev) => ({
        ...prev,
        keyboard: { ...prev.keyboard, [recordingKey]: label },
      }));
      setRecordingKey(null);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('mousedown', handleMouseDown, true);
    window.addEventListener('contextmenu', handleContextMenu, true);
    window.addEventListener('wheel', handleWheel, { capture: true, passive: false });

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('mousedown', handleMouseDown, true);
      window.removeEventListener('contextmenu', handleContextMenu, true);
      window.removeEventListener('wheel', handleWheel, true);
    };
  }, [recordingKey]);

  const copyText = async (id: string, text: string, toastLabel: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify('success', toastLabel);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      onNotify('error', 'Clipboard copy failed');
    }
  };

  const edpi = computeEdpi(draft.mouseDpi, draft.sensitivity);
  const cm360 = computeCm360(draft.mouseDpi, draft.sensitivity);

  const showAim = section === 'aim' || section === 'all';
  const showKeyboard = section === 'keyboard' || section === 'all';
  const showMapAudio = section === 'map-audio' || section === 'all';

  return (
    <div className="w-full max-w-md flex flex-col gap-2.5">
      {/* Sub-Section Segmented Filter */}
      <div className="surface rounded-xl p-1 grid grid-cols-4 gap-1">
        {(
          [
            ['aim', 'Aim & Hand'],
            ['keyboard', 'Keyboard'],
            ['map-audio', 'Map & Audio'],
            ['all', 'All A–Z'],
          ] as [AzSection, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setRecordingKey(null);
              setSection(id);
            }}
            className={`seg-tab py-1.5 text-[11px] font-medium ${section === id ? 'active' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Scrollable A–Z Sections */}
      <div className="space-y-2.5 max-h-[calc(100vh-236px)] overflow-y-auto pr-0.5">
        {showAim && (
          <>
            {/* Handedness Card */}
            <div className="surface rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim">
                  FIRST-PERSON HANDEDNESS
                </span>
                <span className="text-[10px] font-mono text-muted">
                  {draft.handedness}-Handed
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg surface-inset">
                {(['Right', 'Left'] as const).map((hand) => (
                  <button
                    key={hand}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, handedness: hand }))}
                    className={`seg-tab py-1.5 text-xs ${draft.handedness === hand ? 'active' : ''}`}
                  >
                    {hand}-Handed
                  </button>
                ))}
              </div>
            </div>

            {/* Mouse & Sensitivity Card */}
            <div className="surface rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim">
                  MOUSE &amp; SENSITIVITY
                </span>
                <div className="flex items-center gap-1.5 font-mono text-[10px]">
                  <span className="px-1.5 py-0.5 rounded theme-pill text-main font-semibold">
                    {edpi} eDPI
                  </span>
                  <span className="px-1.5 py-0.5 rounded theme-pill text-muted">
                    {cm360.toFixed(1)} cm/360°
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">Mouse DPI</span>
                  <input
                    type="number"
                    min={100}
                    max={32000}
                    step={50}
                    value={draft.mouseDpi}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        mouseDpi: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg font-mono text-xs"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">Aim Sensitivity</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0.01}
                      max={20}
                      step={0.005}
                      value={draft.sensitivity}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          sensitivity: Number.parseFloat(e.target.value) || 0,
                        }))
                      }
                      className="w-full min-w-0 px-2.5 py-1.5 rounded-lg font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        copyText('sens', String(draft.sensitivity), `Copied sens ${draft.sensitivity}`)
                      }
                      title="Copy Sensitivity"
                      aria-label="Copy Sensitivity"
                      className="btn-secondary p-1.5 rounded-lg shrink-0"
                    >
                      {copiedId === 'sens' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </label>

                <label className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">Scoped Multiplier</span>
                  <input
                    type="number"
                    min={0.1}
                    max={5}
                    step={0.05}
                    value={draft.scopedMultiplier}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        scopedMultiplier: Number.parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg font-mono text-xs"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">ADS Multiplier</span>
                  <input
                    type="number"
                    min={0.1}
                    max={5}
                    step={0.05}
                    value={draft.adsMultiplier}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        adsMultiplier: Number.parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg font-mono text-xs"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <BoolPill
                  label="RawInputBuffer"
                  value={draft.rawInputBuffer}
                  onChange={(v) => setDraft((p) => ({ ...p, rawInputBuffer: v }))}
                />
                <BoolPill
                  label="Invert Mouse"
                  value={draft.invertMouse}
                  onChange={(v) => setDraft((p) => ({ ...p, invertMouse: v }))}
                />
              </div>
            </div>

            {/* Crosshair Import Code Card */}
            <div className="surface rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim">
                  CROSSHAIR PROFILE CODE
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText('xhair', draft.crosshairCode, 'Crosshair code copied — paste in VALORANT')
                  }
                  className="btn-secondary text-[10px] font-mono px-2 py-0.5 rounded inline-flex items-center gap-1"
                >
                  {copiedId === 'xhair' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                value={draft.crosshairCode}
                onChange={(e) => setDraft((p) => ({ ...p, crosshairCode: e.target.value }))}
                placeholder="0;P;c;5;h;0;0l;4;0o;2;0a;1;0f;0;1b;0"
                aria-label="Crosshair profile code"
                className="w-full px-2.5 py-1.5 rounded-lg font-mono text-[11px]"
              />
            </div>

            {/* General, Accessibility & Controls Behavior */}
            <div className="surface rounded-xl p-3.5 space-y-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim block">
                GENERAL &amp; CONTROLS
              </span>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 col-span-2">
                  <span className="text-[10px] font-mono text-dim block">
                    Enemy Highlight Color
                  </span>
                  <select
                    value={draft.enemyHighlightColor}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        enemyHighlightColor: e.target
                          .value as AzPlayerSettings['enemyHighlightColor'],
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs"
                  >
                    {ENEMY_COLORS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">Walk Input</span>
                  <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-lg surface-inset">
                    {(['Hold', 'Toggle'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, walkMode: m }))}
                        className={`seg-tab py-1 text-[11px] ${draft.walkMode === m ? 'active' : ''}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">Crouch Input</span>
                  <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-lg surface-inset">
                    {(['Hold', 'Toggle'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, crouchMode: m }))}
                        className={`seg-tab py-1 text-[11px] ${draft.crouchMode === m ? 'active' : ''}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1 col-span-2">
                  <span className="text-[10px] font-mono text-dim block">
                    Auto-Equip Prioritize
                  </span>
                  <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-lg surface-inset">
                    {(['Strongest', 'Most Recent'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, autoEquipPrioritize: m }))}
                        className={`seg-tab py-1 text-[11px] ${
                          draft.autoEquipPrioritize === m ? 'active' : ''
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <BoolPill
                  label="Show Corpses"
                  value={draft.showCorpses}
                  onChange={(v) => setDraft((p) => ({ ...p, showCorpses: v }))}
                />
                <BoolPill
                  label="Show Blood"
                  value={draft.showBlood}
                  onChange={(v) => setDraft((p) => ({ ...p, showBlood: v }))}
                />
                <BoolPill
                  label="Bullet Tracers"
                  value={draft.showBulletTracers}
                  onChange={(v) => setDraft((p) => ({ ...p, showBulletTracers: v }))}
                />
                <BoolPill
                  label="Skip Melee Equip"
                  value={draft.dontAutoEquipMelee}
                  onChange={(v) => setDraft((p) => ({ ...p, dontAutoEquipMelee: v }))}
                />
                <BoolPill
                  label="Mature Content"
                  value={draft.showMatureContent}
                  onChange={(v) => setDraft((p) => ({ ...p, showMatureContent: v }))}
                />
              </div>
            </div>
          </>
        )}

        {showKeyboard && (
          <div className="space-y-2.5">
            <div className="px-1 flex items-center justify-between text-[10px] font-mono text-dim">
              <span>Click any keycap &amp; press key, mouse button, or wheel</span>
              {recordingKey && (
                <span className="text-amber-400 font-semibold">Esc to cancel</span>
              )}
            </div>

            {KEYBIND_GROUPS.map((group) => (
              <div key={group.title} className="surface rounded-xl p-3.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim">
                  {group.title}
                </div>
                <div className="divider-list">
                  {group.items.map((item) => {
                    const isRecording = recordingKey === item.key;
                    const bindValue = draft.keyboard[item.key];
                    return (
                      <div
                        key={item.key}
                        className="py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs text-muted truncate">{item.label}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            data-keybind-control="true"
                            onClick={() =>
                              setRecordingKey(isRecording ? null : item.key)
                            }
                            className={`min-w-[96px] px-2.5 py-1 rounded-md font-mono text-[11px] text-center transition-all ${
                              isRecording
                                ? 'btn-primary animate-pulse'
                                : bindValue === 'Unbound'
                                  ? 'surface-inset text-dim'
                                  : 'interactive-tile text-main font-semibold'
                            }`}
                          >
                            {isRecording ? 'Press key…' : bindValue}
                          </button>
                          {isRecording && (
                            <button
                              type="button"
                              data-keybind-control="true"
                              title="Set Unbound"
                              aria-label={`Unbind ${item.label}`}
                              onClick={() => {
                                setDraft((p) => ({
                                  ...p,
                                  keyboard: { ...p.keyboard, [item.key]: 'Unbound' },
                                }));
                                setRecordingKey(null);
                              }}
                              className="btn-secondary p-1 rounded-md"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {showMapAudio && (
          <>
            {/* Minimap Card */}
            <div className="surface rounded-xl p-3.5 space-y-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim block">
                MINIMAP
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">Orientation</span>
                  <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-lg surface-inset">
                    {(['Rotate', 'Fixed'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, minimapRotate: m }))}
                        className={`seg-tab py-1 text-[11px] ${
                          draft.minimapRotate === m ? 'active' : ''
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="space-y-1">
                  <span className="text-[10px] font-mono text-dim block">Region Names</span>
                  <select
                    value={draft.minimapRegionNames}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        minimapRegionNames: e.target
                          .value as AzPlayerSettings['minimapRegionNames'],
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded-lg text-[11px]"
                  >
                    {REGION_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted">Minimap Size</span>
                    <span className="font-mono text-main font-semibold">
                      {draft.minimapSize.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.2}
                    step={0.01}
                    value={draft.minimapSize}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, minimapSize: Number(e.target.value) }))
                    }
                    className="w-full h-1.5 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted">Minimap Zoom</span>
                    <span className="font-mono text-main font-semibold">
                      {draft.minimapZoom.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.0}
                    step={0.01}
                    value={draft.minimapZoom}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, minimapZoom: Number(e.target.value) }))
                    }
                    className="w-full h-1.5 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <BoolPill
                  label="Keep Centered"
                  value={draft.minimapCentered}
                  onChange={(v) => setDraft((p) => ({ ...p, minimapCentered: v }))}
                />
                <BoolPill
                  label="Vision Cones"
                  value={draft.minimapVisionCones}
                  onChange={(v) => setDraft((p) => ({ ...p, minimapVisionCones: v }))}
                />
              </div>
            </div>

            {/* Audio & Voice Card */}
            <div className="surface rounded-xl p-3.5 space-y-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim block">
                AUDIO &amp; VOICE
              </span>

              <div className="space-y-2.5">
                <VolumeRow
                  label="Master Volume"
                  value={draft.masterVolume}
                  onChange={(v) => setDraft((p) => ({ ...p, masterVolume: v }))}
                />
                <VolumeRow
                  label="Sound Effects (SFX)"
                  value={draft.sfxVolume}
                  onChange={(v) => setDraft((p) => ({ ...p, sfxVolume: v }))}
                />
                <VolumeRow
                  label="Agent Voice-Over"
                  value={draft.voiceOverVolume}
                  onChange={(v) => setDraft((p) => ({ ...p, voiceOverVolume: v }))}
                />
                <VolumeRow
                  label="All Music"
                  value={draft.musicVolume}
                  onChange={(v) => setDraft((p) => ({ ...p, musicVolume: v }))}
                />
                <VolumeRow
                  label="Menu Music"
                  value={draft.menuMusicVolume}
                  onChange={(v) => setDraft((p) => ({ ...p, menuMusicVolume: v }))}
                />
                <VolumeRow
                  label="Team Voice"
                  value={draft.teamVoiceVolume}
                  onChange={(v) => setDraft((p) => ({ ...p, teamVoiceVolume: v }))}
                />
                <VolumeRow
                  label="Party Voice"
                  value={draft.partyVoiceVolume}
                  onChange={(v) => setDraft((p) => ({ ...p, partyVoiceVolume: v }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <BoolPill
                  label="Enable HRTF"
                  value={draft.hrtfEnabled}
                  onChange={(v) => setDraft((p) => ({ ...p, hrtfEnabled: v }))}
                />
                <BoolPill
                  label="Mute Minimized"
                  value={draft.muteWhenMinimized}
                  onChange={(v) => setDraft((p) => ({ ...p, muteWhenMinimized: v }))}
                />
                <BoolPill
                  label="Mono Audio"
                  value={draft.monoAudio}
                  onChange={(v) => setDraft((p) => ({ ...p, monoAudio: v }))}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Compact Sticky Action Bar */}
      <div className="surface rounded-xl p-2.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              copyText(
                'all',
                formatAzSummaryText(draft, savedSummary),
                'Copied full A–Z settings sheet'
              )
            }
            className="btn-secondary px-3 py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5"
          >
            {copiedId === 'all' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            Copy All
          </button>

          <button
            type="button"
            disabled={busy}
            title="Reset A–Z fields to defaults"
            aria-label="Reset A–Z defaults"
            onClick={() => {
              setRecordingKey(null);
              setDraft(structuredClone(DEFAULT_AZ_SETTINGS));
              onNotify('info', 'Loaded defaults — click Save A–Z to apply');
            }}
            className="btn-ghost p-2 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={busy || !isDirty}
            onClick={() => onSave(draft)}
            className="btn-primary flex-1 py-2 px-3 rounded-lg text-xs font-semibold"
          >
            {isDirty ? 'Save A–Z •' : 'Saved Offline'}
          </button>
        </div>

        <p className="text-[10px] font-mono text-dim text-center leading-snug">
          Riot stores these in Riot Cloud (not .ini) — saved offline here with zero API hooks.
        </p>
      </div>
    </div>
  );
}
