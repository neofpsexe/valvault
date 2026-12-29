import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { ActionResponse, AppPayload, AzPlayerSettings, ValVaultBridge } from './types';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function subscribeTauriStateUpdates(
  onUpdate: (payload: AppPayload) => void
): Promise<() => void> {
  if (!isTauriRuntime()) return () => {};
  return listen<AppPayload>('valvault:state-changed', (event) => {
    onUpdate(event.payload);
  });
}

export function createTauriBridge(): ValVaultBridge {
  return {
    getState: () => invoke<AppPayload>('get_state'),
    saveCurrentSettings: () => invoke<ActionResponse>('save_current_settings'),
    applyResolutionPreset: (width: number, height: number, letterbox: boolean) =>
      invoke<ActionResponse>('apply_resolution_preset', { width, height, letterbox }),
    saveAzSettings: (settings: AzPlayerSettings) =>
      invoke<ActionResponse>('save_az_settings', { settings }),
    setAutoApply: (enabled: boolean) => invoke<ActionResponse>('set_auto_apply', { enabled }),
    setSimulatedGameRunning: (running: boolean) =>
      invoke<AppPayload>('set_simulated_game_running', { running }),
    simulateAccountSwitch: () => invoke<ActionResponse>('simulate_account_switch'),
    resetSandboxDemo: () => invoke<AppPayload>('reset_sandbox_demo'),
    toggleAlwaysOnTop: (enabled: boolean) => invoke<boolean>('toggle_always_on_top', { enabled }),
    hideToTray: () => invoke<boolean>('hide_to_tray'),
  };
}
