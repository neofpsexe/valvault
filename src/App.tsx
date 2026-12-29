import { useEffect, useState } from 'react';
import { Loader2, Minimize2, Moon, Sun, X } from 'lucide-react';
import { useValVault } from './hooks/useValVault';
import { ToastBanner } from './components/ToastBanner';

const THEME_KEY = 'valvault-theme-v1';

export default function App() {
  const vv = useValVault();
  const [showDisclaimer, setShowDisclaimer] = useState(false);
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

  if (!vv.data) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <Loader2 className="w-5 h-5 text-muted animate-spin" />
      </div>
    );
  }

  const d = vv.data;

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

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between select-none">
      {/* Stage0 Matte Backdrop */}
      <div id="studio-bg" />
      <div id="studio-grid" />

      {/* Minimal 48px Top Bar */}
      <header className="relative z-10 h-12 top-bar px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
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

        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-mono mr-1 ${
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

      {/* Center Single-Screen Controls */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-sm space-y-3">
          {/* Status Summary */}
          <div className="surface rounded-xl p-5 space-y-4">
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
                    {d.savedSummary.displayMode} · {d.savedSummary.fpsLabel} · VSync{' '}
                    {d.savedSummary.vSync ? 'On' : 'Off'}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted pt-0.5 leading-relaxed">
                  Open VALORANT on your main account, then save your settings once.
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

          {/* Auto-Apply Switch Card */}
          <div className="surface rounded-xl px-4 py-3.5 flex items-center justify-between gap-4">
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
                  d.autoApply ? 'bg-current opacity-20' : 'bg-zinc-500'
                }`}
                style={
                  d.autoApply
                    ? { backgroundColor: 'var(--accent-ink)', opacity: 1 }
                    : undefined
                }
              />
            </button>
          </div>

          {/* Quiet Footer + Legal Disclaimer Trigger */}
          <div className="text-center text-[10px] font-mono text-dim pt-1 flex items-center justify-center gap-1.5 flex-wrap">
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
      </main>

      {/* Clean Stage0 Legal & Fair-Play Disclaimer Modal */}
      {showDisclaimer && (
        <div
          onClick={() => setShowDisclaimer(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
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
