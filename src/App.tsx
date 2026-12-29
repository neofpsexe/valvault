import { useEffect, useState } from 'react';
import { Loader2, Minimize2, Moon, Pin, PinOff, Sun, X } from 'lucide-react';
import { useValVault } from './hooks/useValVault';
import { ToastBanner } from './components/ToastBanner';
import { AzSettingsSheet } from './components/AzSettingsSheet';

const THEME_KEY = 'valvault-theme-v1';

interface ProResPreset {
  width: number;
  height: number;
  aspect: string;
  meta: string;
  defaultLetterbox: boolean;
}

const PRO_RES_PRESETS: ProResPreset[] = [
  { width: 1920, height: 1080, aspect: '16:9 Native', meta: '~68% · TenZ, aspas', defaultLetterbox: true },
  { width: 1280, height: 960, aspect: '4:3 Fill', meta: '~20% · nAts, Jinggg', defaultLetterbox: false },
  { width: 1440, height: 1080, aspect: '4:3 HD', meta: '~5% · Crisp 4:3', defaultLetterbox: false },
  { width: 1280, height: 1024, aspect: '5:4 Fill', meta: '~3% · Legacy 5:4', defaultLetterbox: false },
  { width: 1680, height: 1050, aspect: '16:10', meta: 'Widescreen Fill', defaultLetterbox: false },
  { width: 1024, height: 768, aspect: '4:3 FPS', meta: 'Low-Spec Boost', defaultLetterbox: false },
];

export default function App() {
  const vv = useValVault();
  const [activeTab, setActiveTab] = useState<'sync' | 'az'>('sync');
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [letterbox, setLetterbox] = useState(false);
  const [customW, setCustomW] = useState('1440');
  const [customH, setCustomH] = useState('1080');
  const [theme, setTheme] = useState<'obsidian' | 'graybox'>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'graybox' ? 'graybox' : 'obsidian';
    } catch {
      return 'obsidian';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'graybox') root.setAttribute('data-theme', 'graybox');
    else root.removeAttribute('data-theme');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (vv.data?.savedSummary) {
      setLetterbox(vv.data.savedSummary.letterbox);
      setCustomW(String(vv.data.savedSummary.resolutionX));
      setCustomH(String(vv.data.savedSummary.resolutionY));
    }
  }, [
    vv.data?.savedSummary?.resolutionX,
    vv.data?.savedSummary?.resolutionY,
    vv.data?.savedSummary?.letterbox,
  ]);

  if (!vv.data) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <Loader2 className="w-5 h-5 text-muted animate-spin" />
      </div>
    );
  }

  const d = vv.data;
  const currentX = d.savedSummary?.resolutionX ?? 0;
  const currentY = d.savedSummary?.resolutionY ?? 0;
  const isStretchedAspect =
    d.savedSummary !== null &&
    !d.savedSummary.letterbox &&
    Math.abs(currentX / Math.max(1, currentY) - 16 / 9) > 0.03;

  const statusText =
    d.watcherState === 'watching'
      ? 'Watching · 0% FPS impact in-game'
      : d.watcherState === 'game-sleep'
        ? 'Sleeping while VALORANT runs (0% FPS impact)'
        : d.watcherState === 'queued'
          ? `Queued (${d.pendingAccounts}) · applies when VALORANT closes`
          : 'Off · enable to auto-apply on account switch';

  const statusDot =
    d.watcherState === 'watching'
      ? 'bg-emerald-400'
      : d.watcherState === 'queued'
        ? 'bg-amber-400'
        : d.watcherState === 'game-sleep'
          ? 'bg-sky-400'
          : 'bg-zinc-500';

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number.parseInt(customW, 10);
    const h = Number.parseInt(customH, 10);
    if (!Number.isFinite(w) || !Number.isFinite(h)) return;
    vv.applyResolutionPreset(w, h, letterbox);
  };

  const handleScalingToggle = (nextLetterbox: boolean) => {
    setLetterbox(nextLetterbox);
    if (d.savedSummary) {
      vv.applyResolutionPreset(
        d.savedSummary.resolutionX,
        d.savedSummary.resolutionY,
        nextLetterbox
      );
    }
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between select-none">
      {/* Stage0 Matte Backdrop */}
      <div id="studio-bg" />
      <div id="studio-grid" />

      {/* Minimal 48px Top Bar */}
      <header className="relative z-10 h-12 top-bar px-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <svg width="14" height="14" viewBox="0 0 16 16" className="text-main shrink-0">
            <rect x="7" y="1" width="2" height="4" fill="currentColor" />
            <rect x="7" y="11" width="2" height="4" fill="currentColor" />
            <rect x="1" y="7" width="4" height="2" fill="currentColor" />
            <rect x="11" y="7" width="4" height="2" fill="currentColor" />
          </svg>
          <span className="text-xs font-bold tracking-tight text-main">VALVAULT</span>
          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded theme-pill text-dim">
            {d.isDesktop ? 'RUST' : 'DEMO'}
          </span>
        </div>

        {/* Clean 2-Pill Mode Switcher: Sync | A–Z */}
        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg surface-inset">
          <button
            type="button"
            onClick={() => setActiveTab('sync')}
            className={`seg-tab px-2.5 py-1 text-[11px] font-medium ${
              activeTab === 'sync' ? 'active' : ''
            }`}
          >
            Sync
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('az')}
            className={`seg-tab px-2.5 py-1 text-[11px] font-medium ${
              activeTab === 'az' ? 'active' : ''
            }`}
          >
            A–Z
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-mono mr-0.5 ${
              d.valorantRunning ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                d.valorantRunning ? 'bg-rose-400' : 'bg-emerald-400'
              }`}
            />
            {d.valorantRunning ? 'In-Game' : 'Ready'}
          </span>

          {d.isDesktop && (
            <button
              onClick={vv.toggleAlwaysOnTop}
              title={vv.alwaysOnTop ? 'Unpin window' : 'Pin window always on top'}
              className={`p-1.5 rounded-md ${
                vv.alwaysOnTop ? 'badge-solid' : 'btn-ghost'
              }`}
              aria-label="Toggle always on top"
            >
              {vv.alwaysOnTop ? (
                <PinOff className="w-3.5 h-3.5" />
              ) : (
                <Pin className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            onClick={() => setTheme((t) => (t === 'obsidian' ? 'graybox' : 'obsidian'))}
            title="Toggle Dark / Graybox Light"
            className="btn-ghost p-1.5 rounded-md"
            aria-label="Toggle theme"
          >
            {theme === 'obsidian' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          {d.isDesktop && (
            <button
              onClick={vv.hideToTray}
              title="Minimize to System Tray"
              className="btn-ghost p-1.5 rounded-md"
              aria-label="Minimize to tray"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Center Single-Screen Controls or A–Z Sheet */}
      <main
        className={`relative z-10 flex-1 flex justify-center p-4 ${
          activeTab === 'sync' ? 'items-center' : 'items-start'
        }`}
      >
        {activeTab === 'az' ? (
          <AzSettingsSheet
            settings={d.azSettings}
            savedSummary={d.savedSummary}
            busy={vv.busy}
            onSave={vv.saveAzSettings}
            onNotify={vv.notify}
          />
        ) : (
        <div className="w-full max-w-sm space-y-2.5">
          {/* Card 1: Saved Settings + Primary CTA */}
          <div className="surface rounded-xl p-4 space-y-3.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-dim">
                <span>{d.hasSavedSettings ? 'SAVED SETTINGS' : 'NO SETTINGS SAVED'}</span>
                <span>
                  {d.hasSavedSettings
                    ? `${d.syncedAccounts}/${d.totalAccounts} SYNCED`
                    : `${d.totalAccounts} ACCOUNTS`}
                </span>
              </div>

              {d.savedSummary ? (
                <div className="pt-0.5">
                  <div className="text-lg font-bold tracking-tight text-main font-mono">
                    {d.savedSummary.resolution}
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    {d.savedSummary.displayMode} · {d.savedSummary.letterbox ? 'Letterbox' : 'Fill'} ·{' '}
                    {d.savedSummary.fpsLabel} · VSync {d.savedSummary.vSync ? 'On' : 'Off'}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted pt-0.5 leading-relaxed">
                  Open VALORANT on your main profile, then save your settings once.
                </p>
              )}
            </div>

            <button
              onClick={vv.saveCurrentSettings}
              disabled={vv.busy || d.totalAccounts === 0}
              className="btn-primary w-full py-2.5 px-4 rounded-lg text-xs font-semibold"
            >
              {d.hasSavedSettings ? 'Update Saved Settings' : 'Save Current Settings'}
            </button>
          </div>

          {/* Card 2: Auto-Apply Switch */}
          <div className="surface rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs font-bold text-main">Auto-Apply</div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted mt-0.5 truncate">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDot}`} />
                <span className="truncate">{statusText}</span>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={d.autoApply}
              disabled={vv.busy}
              onClick={() => vv.setAutoApply(!d.autoApply)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                d.autoApply ? 'badge-solid justify-end' : 'surface-inset justify-start'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full transition-transform ${
                  d.autoApply ? '' : 'bg-zinc-500'
                }`}
                style={
                  d.autoApply ? { backgroundColor: 'var(--accent-ink)' } : undefined
                }
              />
            </button>
          </div>

          {/* Card 3: Pro Resolution Presets & Custom Resolution */}
          <div className="surface rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim">
                PRO RESOLUTIONS
              </span>

              <div
                className="inline-flex items-center gap-0.5 p-0.5 rounded-md surface-inset"
                title="Aspect ratio method written to bShouldLetterbox"
              >
                <button
                  type="button"
                  disabled={vv.busy}
                  onClick={() => handleScalingToggle(false)}
                  className={`seg-tab text-[10px] font-mono px-2 py-0.5 ${
                    !letterbox ? 'active' : ''
                  }`}
                >
                  Fill
                </button>
                <button
                  type="button"
                  disabled={vv.busy}
                  onClick={() => handleScalingToggle(true)}
                  className={`seg-tab text-[10px] font-mono px-2 py-0.5 ${
                    letterbox ? 'active' : ''
                  }`}
                >
                  Letterbox
                </button>
              </div>
            </div>

            {/* 6 Popular Pro Resolution Tiles */}
            <div className="grid grid-cols-3 gap-1.5">
              {PRO_RES_PRESETS.map((preset) => {
                const isActive = currentX === preset.width && currentY === preset.height;
                return (
                  <button
                    key={`${preset.width}x${preset.height}`}
                    type="button"
                    disabled={vv.busy || d.totalAccounts === 0}
                    onClick={() =>
                      vv.applyResolutionPreset(
                        preset.width,
                        preset.height,
                        preset.defaultLetterbox
                      )
                    }
                    title={`${preset.width}×${preset.height} · ${preset.aspect} (${preset.meta})`}
                    className={`rounded-lg px-2 py-2 text-left transition-all ${
                      isActive ? 'btn-primary' : 'interactive-tile'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-mono font-bold leading-tight ${
                        isActive ? '' : 'text-main'
                      }`}
                    >
                      {preset.width}×{preset.height}
                    </div>
                    <div
                      className={`text-[9px] font-mono mt-0.5 truncate ${
                        isActive ? 'opacity-75' : 'text-dim'
                      }`}
                    >
                      {preset.aspect}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom W x H Input */}
            <form onSubmit={handleApplyCustom} className="flex items-center gap-1.5 pt-1 divider-t">
              <span className="text-[10px] font-mono text-dim shrink-0">Custom</span>
              <input
                type="number"
                min={640}
                max={7680}
                value={customW}
                onChange={(e) => setCustomW(e.target.value)}
                aria-label="Custom width"
                className="w-full min-w-0 px-2 py-1 rounded-md font-mono text-xs text-center"
              />
              <span className="text-[11px] font-mono text-dim">×</span>
              <input
                type="number"
                min={480}
                max={4320}
                value={customH}
                onChange={(e) => setCustomH(e.target.value)}
                aria-label="Custom height"
                className="w-full min-w-0 px-2 py-1 rounded-md font-mono text-xs text-center"
              />
              <button
                type="submit"
                disabled={vv.busy || d.totalAccounts === 0}
                className="btn-secondary text-[11px] font-semibold px-2.5 py-1 rounded-md shrink-0"
              >
                Apply
              </button>
            </form>

            {isStretchedAspect && (
              <div className="text-[10px] font-mono text-dim leading-snug">
                GPU tip: Set NVIDIA/AMD Display Scaling → Full-screen (GPU) for edge-to-edge fill.
              </div>
            )}
          </div>

          {/* Quiet Footer + Legal Disclaimer Trigger */}
          <div className="text-center text-[10px] font-mono text-dim pt-0.5 flex items-center justify-center gap-1.5 flex-wrap">
            <span>Local .ini only · Not affiliated with Riot</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setShowDisclaimer(true)}
              className="text-muted hover:text-main underline underline-offset-4 transition-colors"
            >
              Disclaimer
            </button>
          </div>
        </div>
        )}
      </main>

      {/* Clean Stage0 Legal & Fair-Play Disclaimer Modal */}
      {showDisclaimer && (
        <div
          onClick={() => setShowDisclaimer(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Legal and Fair Play Notice"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm surface-elevated rounded-xl p-5 space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between pb-2.5 divider-b">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-dim">
                LEGAL &amp; FAIR PLAY NOTICE
              </span>
              <button
                type="button"
                onClick={() => setShowDisclaimer(false)}
                className="btn-ghost p-1 rounded-md"
                aria-label="Close disclaimer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 text-muted leading-relaxed text-[11px]">
              <p>
                <strong className="text-main">Riot Games Notice:</strong> ValVault isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and VALORANT are trademarks or registered trademarks of Riot Games, Inc.
              </p>
              <p>
                <strong className="text-main">Fair Play Only:</strong> Intended strictly for local <code className="font-mono text-main">.ini</code> backup and display/video config consistency across your own accounts, shared PCs, or after game patches. ValVault does not support or encourage smurfing abuse, rank manipulation, boosting, or account sharing/buying.
              </p>
              <p>
                <strong className="text-main">How It Operates:</strong> Copies plain-text local <code className="font-mono text-main">.ini</code> files only while VALORANT is closed. Zero memory reading, zero overlays, zero macros, and zero Riot API or login access. As with any third-party utility, use is at your own discretion.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowDisclaimer(false)}
              className="btn-primary w-full py-2 rounded-lg text-xs"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Non-Windows Sandbox Test Strip (Hidden on Windows) */}
      {d.isSandbox && (
        <footer className="relative z-10 px-4 py-2.5 divider-t flex items-center justify-center gap-2 flex-wrap text-[11px] font-mono">
          <span className="text-dim">Sandbox:</span>
          <button
            onClick={() => vv.toggleSimGame(!d.simulatedGameRunning)}
            disabled={vv.busy}
            className={`px-2 py-1 rounded ${
              d.simulatedGameRunning ? 'status-danger' : 'btn-secondary'
            }`}
          >
            {d.simulatedGameRunning ? 'Game: Open' : 'Game: Closed'}
          </button>
          <button
            onClick={vv.simulateAccountSwitch}
            disabled={vv.busy}
            className="btn-secondary px-2 py-1 rounded"
          >
            Switch Account
          </button>
          <button onClick={vv.resetSandbox} disabled={vv.busy} className="btn-ghost px-2 py-1 rounded">
            Reset
          </button>
        </footer>
      )}

      <ToastBanner toasts={vv.toasts} onDismiss={vv.dismissToast} />
    </div>
  );
}
