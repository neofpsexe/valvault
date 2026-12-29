import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppPayload, AzPlayerSettings, ValVaultBridge } from '../shared/types';
import { createBrowserMockBridge } from '../shared/mockBridge';
import {
  createTauriBridge,
  isTauriRuntime,
  subscribeTauriStateUpdates,
} from '../shared/tauriBridge';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  detail?: string;
}

export function useValVault() {
  const bridge: ValVaultBridge = useMemo(
    () => (isTauriRuntime() ? createTauriBridge() : createBrowserMockBridge()),
    []
  );

  const [data, setData] = useState<AppPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], title: string, detail?: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, type, title, detail }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    bridge
      .getState()
      .then(setData)
      .catch((err) => pushToast('error', 'Failed to load ValVault', String(err)));
  }, [bridge, pushToast]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    subscribeTauriStateUpdates((payload) => {
      setData(payload);
      pushToast('success', 'Settings auto-applied to switched account');
    }).then((unlisten) => {
      cleanup = unlisten;
    });
    return () => {
      cleanup?.();
    };
  }, [pushToast]);

  const saveCurrentSettings = useCallback(async () => {
    setBusy(true);
    try {
      const res = await bridge.saveCurrentSettings();
      setData(res.state);
      pushToast(res.queued ? 'info' : 'success', res.message);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [bridge, pushToast]);

  const applyResolutionPreset = useCallback(
    async (width: number, height: number, letterbox: boolean) => {
      setBusy(true);
      try {
        const res = await bridge.applyResolutionPreset(width, height, letterbox);
        setData(res.state);
        pushToast(res.queued ? 'info' : 'success', res.message);
      } catch (err) {
        pushToast('error', err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    },
    [bridge, pushToast]
  );

  const saveAzSettings = useCallback(
    async (settings: AzPlayerSettings): Promise<boolean> => {
      setBusy(true);
      try {
        const res = await bridge.saveAzSettings(settings);
        setData(res.state);
        pushToast('success', res.message);
        return true;
      } catch (err) {
        pushToast('error', err instanceof Error ? err.message : String(err));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [bridge, pushToast]
  );

  const toggleAlwaysOnTop = useCallback(async () => {
    const next = !alwaysOnTop;
    try {
      const applied = await bridge.toggleAlwaysOnTop(next);
      setAlwaysOnTop(applied);
      pushToast('info', applied ? 'Window pinned on top' : 'Window unpinned');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : String(err));
    }
  }, [alwaysOnTop, bridge, pushToast]);

  const setAutoApply = useCallback(
    async (enabled: boolean) => {
      setBusy(true);
      try {
        const res = await bridge.setAutoApply(enabled);
        setData(res.state);
        pushToast(enabled ? 'success' : 'info', res.message);
      } catch (err) {
        pushToast('error', err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    },
    [bridge, pushToast]
  );

  const toggleSimGame = useCallback(
    async (running: boolean) => {
      setBusy(true);
      try {
        const next = await bridge.setSimulatedGameRunning(running);
        setData(next);
      } finally {
        setBusy(false);
      }
    },
    [bridge]
  );

  const simulateAccountSwitch = useCallback(async () => {
    setBusy(true);
    try {
      const res = await bridge.simulateAccountSwitch();
      setData(res.state);
      pushToast(res.queued ? 'warning' : res.syncedCount > 0 ? 'success' : 'info', res.message);
    } finally {
      setBusy(false);
    }
  }, [bridge, pushToast]);

  const resetSandbox = useCallback(async () => {
    setBusy(true);
    try {
      const next = await bridge.resetSandboxDemo();
      setData(next);
      pushToast('info', 'Demo reset');
    } finally {
      setBusy(false);
    }
  }, [bridge, pushToast]);

  const hideToTray = useCallback(async () => {
    await bridge.hideToTray();
  }, [bridge]);

  return {
    data,
    busy,
    alwaysOnTop,
    toasts,
    dismissToast,
    notify: pushToast,
    saveCurrentSettings,
    applyResolutionPreset,
    saveAzSettings,
    setAutoApply,
    toggleSimGame,
    simulateAccountSwitch,
    resetSandbox,
    toggleAlwaysOnTop,
    hideToTray,
  };
}
