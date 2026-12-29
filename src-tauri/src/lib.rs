mod auto_watcher;
mod ini_engine;
mod models;
mod process_guard;
mod valorant_fs;
mod vault_store;

use auto_watcher::{find_out_of_sync_targets, run_auto_sync_cycle};
use chrono::Utc;
use ini_engine::{extract_local_config, patch_game_user_settings_resolution};
use models::{
    ActionResponse, AppPayload, AzPlayerSettings, ConfigMode, MasterLocalSnapshot, SavedSummary,
};
use process_guard::check_valorant_process;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::Duration;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindow};
use valorant_fs::{
    enforce_owner_only_permissions, ensure_sandbox_demo, get_sandbox_config_path,
    resolve_config_root, scan_config_directory, simulate_new_account_login,
};
use vault_store::{create_initial_vault, VaultStore};

struct AppRuntime {
    app_data_dir: PathBuf,
    backups_dir: PathBuf,
    store: VaultStore,
    simulated_game_running: bool,
}

type SharedState = Mutex<AppRuntime>;

fn format_display_mode(mode: u8) -> &'static str {
    match mode {
        0 => "Fullscreen",
        1 => "Windowed Fullscreen",
        _ => "Windowed",
    }
}

fn build_payload(rt: &mut AppRuntime) -> Result<AppPayload, String> {
    let mode = rt.store.state().config_mode.clone();
    if mode == ConfigMode::Sandbox {
        ensure_sandbox_demo(&get_sandbox_config_path(&rt.app_data_dir), false)?;
    }

    let config_root = resolve_config_root(&mode, &rt.app_data_dir);
    let detected = scan_config_directory(&config_root);
    let process_check = check_valorant_process(rt.simulated_game_running);

    let auto_apply = rt.store.state().auto_apply;
    let master = rt.store.state().master_snapshot.clone();

    let total_accounts = detected.len();
    let pending_accounts = master
        .as_ref()
        .map(|m| find_out_of_sync_targets(&detected, m).len())
        .unwrap_or(0);
    let synced_accounts = if master.is_some() {
        total_accounts.saturating_sub(pending_accounts)
    } else {
        0
    };

    let watcher_state = if !auto_apply {
        "off"
    } else if process_check.running && pending_accounts > 0 {
        "queued"
    } else if process_check.running {
        "game-sleep"
    } else {
        "watching"
    };

    let saved_summary = master.as_ref().map(|m| SavedSummary {
        resolution: format!("{} × {}", m.parsed.resolution_x, m.parsed.resolution_y),
        resolution_x: m.parsed.resolution_x,
        resolution_y: m.parsed.resolution_y,
        letterbox: m.parsed.letterbox,
        display_mode: format_display_mode(m.parsed.fullscreen_mode).to_string(),
        fps_label: if m.parsed.limit_fps_always {
            format!("{} FPS", m.parsed.max_fps_always)
        } else {
            "Uncapped FPS".to_string()
        },
        v_sync: m.parsed.v_sync,
        captured_at: m.captured_at.clone(),
    });

    Ok(AppPayload {
        is_desktop: true,
        is_windows: cfg!(target_os = "windows"),
        is_sandbox: mode == ConfigMode::Sandbox,
        auto_apply,
        valorant_running: process_check.running,
        simulated_game_running: process_check.simulated,
        watcher_state: watcher_state.to_string(),
        total_accounts,
        synced_accounts,
        pending_accounts,
        has_saved_settings: master.is_some(),
        saved_summary,
        last_auto_sync_at: rt.store.state().last_auto_sync_at.clone(),
        az_settings: rt.store.state().az_settings.clone(),
    })
}

fn save_current_inner(rt: &mut AppRuntime) -> Result<ActionResponse, String> {
    let mode = rt.store.state().config_mode.clone();
    if mode == ConfigMode::Sandbox {
        ensure_sandbox_demo(&get_sandbox_config_path(&rt.app_data_dir), false)?;
    }

    let config_root = resolve_config_root(&mode, &rt.app_data_dir);
    let detected = scan_config_directory(&config_root);

    let active = detected
        .iter()
        .find(|a| a.is_last_known_user)
        .or_else(|| detected.first())
        .cloned()
        .ok_or_else(|| {
            "No VALORANT config folder found yet. Open VALORANT once on your main account first."
                .to_string()
        })?;

    rt.store.state_mut().master_snapshot = Some(MasterLocalSnapshot {
        captured_at: Utc::now().to_rfc3339(),
        source_folder_name: active.folder_name.clone(),
        raw_game_user_settings: active.raw_game_user_settings.clone(),
        raw_riot_user_settings: active.raw_riot_user_settings.clone(),
        parsed: active.parsed.clone(),
    });
    rt.store.state_mut().auto_apply = true;
    rt.store.persist()?;

    let check = check_valorant_process(rt.simulated_game_running);
    let backups_dir = rt.backups_dir.clone();
    let cycle = run_auto_sync_cycle(
        &config_root,
        &backups_dir,
        &mut rt.store,
        &detected,
        check.running,
    )?;

    let state = build_payload(rt)?;
    let message = if cycle.blocked_by_game {
        format!(
            "Saved. {} account(s) queued — auto-applies when VALORANT closes.",
            cycle.pending_count
        )
    } else if !cycle.synced_folders.is_empty() {
        format!(
            "Saved and applied to {} other account(s).",
            cycle.synced_folders.len()
        )
    } else {
        "Current settings saved. Auto-Apply is ON.".to_string()
    };

    Ok(ActionResponse {
        ok: true,
        message,
        queued: cycle.blocked_by_game,
        synced_count: cycle.synced_folders.len(),
        state,
    })
}

#[tauri::command]
fn get_state(state: State<SharedState>) -> Result<AppPayload, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    build_payload(&mut rt)
}

#[tauri::command]
fn save_current_settings(state: State<SharedState>) -> Result<ActionResponse, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    save_current_inner(&mut rt)
}

#[tauri::command]
fn apply_resolution_preset(
    state: State<SharedState>,
    width: u32,
    height: u32,
    letterbox: bool,
) -> Result<ActionResponse, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    let mode = rt.store.state().config_mode.clone();
    if mode == ConfigMode::Sandbox {
        ensure_sandbox_demo(&get_sandbox_config_path(&rt.app_data_dir), false)?;
    }

    let config_root = resolve_config_root(&mode, &rt.app_data_dir);
    let detected = scan_config_directory(&config_root);

    // Use existing saved Master Snapshot or capture active account as base automatically
    let base = if let Some(existing) = rt.store.state().master_snapshot.clone() {
        existing
    } else {
        let active = detected
            .iter()
            .find(|a| a.is_last_known_user)
            .or_else(|| detected.first())
            .cloned()
            .ok_or_else(|| {
                "No VALORANT config folder found yet. Open VALORANT once first.".to_string()
            })?;
        MasterLocalSnapshot {
            captured_at: Utc::now().to_rfc3339(),
            source_folder_name: active.folder_name,
            raw_game_user_settings: active.raw_game_user_settings,
            raw_riot_user_settings: active.raw_riot_user_settings,
            parsed: active.parsed,
        }
    };

    let patched_game =
        patch_game_user_settings_resolution(&base.raw_game_user_settings, width, height, letterbox)?;
    let parsed = extract_local_config(&patched_game, &base.raw_riot_user_settings);

    rt.store.state_mut().master_snapshot = Some(MasterLocalSnapshot {
        captured_at: Utc::now().to_rfc3339(),
        source_folder_name: base.source_folder_name,
        raw_game_user_settings: patched_game,
        raw_riot_user_settings: base.raw_riot_user_settings,
        parsed,
    });
    rt.store.state_mut().auto_apply = true;
    rt.store.persist()?;

    let check = check_valorant_process(rt.simulated_game_running);
    let backups_dir = rt.backups_dir.clone();
    let cycle = run_auto_sync_cycle(
        &config_root,
        &backups_dir,
        &mut rt.store,
        &detected,
        check.running,
    )?;

    let payload = build_payload(&mut rt)?;
    let scaling = if letterbox { "Letterbox" } else { "Fill" };
    let message = if cycle.blocked_by_game {
        format!(
            "Preset {}×{} ({}) saved — queued until VALORANT closes.",
            width, height, scaling
        )
    } else if !cycle.synced_folders.is_empty() {
        format!(
            "Applied {}×{} ({}) to {} account(s).",
            width,
            height,
            scaling,
            cycle.synced_folders.len()
        )
    } else {
        format!("Saved {}×{} ({}) preset.", width, height, scaling)
    };

    Ok(ActionResponse {
        ok: true,
        message,
        queued: cycle.blocked_by_game,
        synced_count: cycle.synced_folders.len(),
        state: payload,
    })
}

#[tauri::command]
fn set_auto_apply(state: State<SharedState>, enabled: bool) -> Result<ActionResponse, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    rt.store.state_mut().auto_apply = enabled;
    rt.store.persist()?;

    let mut synced_count = 0;
    let mut queued = false;

    if enabled {
        let mode = rt.store.state().config_mode.clone();
        let config_root = resolve_config_root(&mode, &rt.app_data_dir);
        let detected = scan_config_directory(&config_root);
        let check = check_valorant_process(rt.simulated_game_running);
        let backups_dir = rt.backups_dir.clone();
        let cycle = run_auto_sync_cycle(
            &config_root,
            &backups_dir,
            &mut rt.store,
            &detected,
            check.running,
        )?;
        synced_count = cycle.synced_folders.len();
        queued = cycle.blocked_by_game;
    }

    let payload = build_payload(&mut rt)?;
    let message = if !enabled {
        "Auto-Apply paused.".to_string()
    } else if queued {
        "Auto-Apply ON — will sync as soon as VALORANT closes.".to_string()
    } else if synced_count > 0 {
        format!("Auto-Apply ON — synced {} account(s).", synced_count)
    } else {
        "Auto-Apply ON.".to_string()
    };

    Ok(ActionResponse {
        ok: true,
        message,
        queued,
        synced_count,
        state: payload,
    })
}

#[tauri::command]
fn set_simulated_game_running(
    state: State<SharedState>,
    running: bool,
) -> Result<AppPayload, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    rt.simulated_game_running = running;

    if !running && rt.store.state().auto_apply {
        let mode = rt.store.state().config_mode.clone();
        let config_root = resolve_config_root(&mode, &rt.app_data_dir);
        let detected = scan_config_directory(&config_root);
        let backups_dir = rt.backups_dir.clone();
        let _ = run_auto_sync_cycle(&config_root, &backups_dir, &mut rt.store, &detected, false)?;
    }

    build_payload(&mut rt)
}

#[tauri::command]
fn simulate_account_switch(state: State<SharedState>) -> Result<ActionResponse, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    let sandbox_root = get_sandbox_config_path(&rt.app_data_dir);
    ensure_sandbox_demo(&sandbox_root, false)?;
    let _ = simulate_new_account_login(&sandbox_root)?;

    let detected = scan_config_directory(&sandbox_root);
    let check = check_valorant_process(rt.simulated_game_running);
    let backups_dir = rt.backups_dir.clone();
    let cycle = run_auto_sync_cycle(
        &sandbox_root,
        &backups_dir,
        &mut rt.store,
        &detected,
        check.running,
    )?;

    let payload = build_payload(&mut rt)?;
    let message = if cycle.blocked_by_game {
        "New account detected — queued until VALORANT closes.".to_string()
    } else if !cycle.synced_folders.is_empty() {
        "New account detected — settings auto-applied.".to_string()
    } else {
        "New account detected. Save settings & turn Auto-Apply ON.".to_string()
    };

    Ok(ActionResponse {
        ok: true,
        message,
        queued: cycle.blocked_by_game,
        synced_count: cycle.synced_folders.len(),
        state: payload,
    })
}

#[tauri::command]
fn reset_sandbox_demo(state: State<SharedState>) -> Result<AppPayload, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    ensure_sandbox_demo(&get_sandbox_config_path(&rt.app_data_dir), true)?;
    *rt.store.state_mut() = create_initial_vault(ConfigMode::Sandbox);
    rt.store.persist()?;
    rt.simulated_game_running = false;
    build_payload(&mut rt)
}

fn save_az_inner(
    rt: &mut AppRuntime,
    settings: AzPlayerSettings,
) -> Result<ActionResponse, String> {
    rt.store.state_mut().az_settings = settings.sanitized();
    rt.store.persist()?;
    let payload = build_payload(rt)?;
    Ok(ActionResponse {
        ok: true,
        message: "A–Z settings saved offline.".to_string(),
        queued: false,
        synced_count: 0,
        state: payload,
    })
}

#[tauri::command]
fn save_az_settings(
    state: State<SharedState>,
    settings: AzPlayerSettings,
) -> Result<ActionResponse, String> {
    let mut rt = state.lock().map_err(|_| "State lock poisoned".to_string())?;
    save_az_inner(&mut rt, settings)
}

#[tauri::command]
fn toggle_always_on_top(window: WebviewWindow, enabled: bool) -> Result<bool, String> {
    window
        .set_always_on_top(enabled)
        .map_err(|e| format!("Failed updating window pin: {}", e))?;
    Ok(enabled)
}

#[tauri::command]
fn hide_to_tray(window: WebviewWindow) -> Result<bool, String> {
    window
        .hide()
        .map_err(|e| format!("Failed hiding window: {}", e))?;
    Ok(true)
}

/// Ultra-light Rust background thread (<0.05% CPU idle, sleeps at 0% FPS impact while VALORANT runs).
fn spawn_auto_watcher(app_handle: AppHandle) {
    std::thread::spawn(move || loop {
        let sleep_secs = {
            let state = app_handle.state::<SharedState>();
            let Ok(mut rt) = state.lock() else {
                std::thread::sleep(Duration::from_secs(5));
                continue;
            };

            if !rt.store.state().auto_apply || rt.store.state().master_snapshot.is_none() {
                5
            } else {
                let check = check_valorant_process(rt.simulated_game_running);
                if check.running {
                    // Game-Mode Sleep: zero disk activity while VALORANT is running
                    5
                } else {
                    let mode = rt.store.state().config_mode.clone();
                    let config_root = resolve_config_root(&mode, &rt.app_data_dir);
                    let detected = scan_config_directory(&config_root);
                    let backups_dir = rt.backups_dir.clone();

                    if let Ok(cycle) = run_auto_sync_cycle(
                        &config_root,
                        &backups_dir,
                        &mut rt.store,
                        &detected,
                        false,
                    ) {
                        if !cycle.synced_folders.is_empty() {
                            if let Ok(payload) = build_payload(&mut rt) {
                                let _ = app_handle.emit("valvault:state-changed", payload);
                            }
                        }
                    }
                    3
                }
            }
        };

        std::thread::sleep(Duration::from_secs(sleep_secs));
    });
}

fn setup_system_tray(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let open_item = MenuItem::with_id(app, "open", "Open ValVault", true, None::<&str>)?;
    let save_item = MenuItem::with_id(
        app,
        "save_current",
        "Save Current Settings",
        true,
        None::<&str>,
    )?;
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open_item, &save_item, &quit_item])?;

    let mut builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("ValVault — Auto-Apply VALORANT Settings")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.set_focus();
                }
            }
            "save_current" => {
                let state = app.state::<SharedState>();
                if let Ok(mut rt) = state.lock() {
                    if let Ok(resp) = save_current_inner(&mut rt) {
                        let _ = app.emit("valvault:state-changed", resp.state);
                    }
                };
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.set_focus();
                }
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Could not resolve app data dir: {}", e))?;
            let backups_dir = app_data_dir.join("backups");
            fs::create_dir_all(&backups_dir)?;
            enforce_owner_only_permissions(&backups_dir, true);

            let default_mode = if cfg!(target_os = "windows") {
                ConfigMode::WindowsLive
            } else {
                ConfigMode::Sandbox
            };

            let store = VaultStore::load_or_init(&app_data_dir, default_mode)?;
            if store.state().config_mode == ConfigMode::Sandbox {
                ensure_sandbox_demo(&get_sandbox_config_path(&app_data_dir), false)?;
            }

            app.manage(Mutex::new(AppRuntime {
                app_data_dir,
                backups_dir,
                store,
                simulated_game_running: false,
            }));

            let _ = setup_system_tray(app);
            spawn_auto_watcher(app.handle().clone());

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_state,
            save_current_settings,
            apply_resolution_preset,
            save_az_settings,
            set_auto_apply,
            set_simulated_game_running,
            simulate_account_switch,
            reset_sandbox_demo,
            toggle_always_on_top,
            hide_to_tray,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ValVault");
}

#[cfg(test)]
mod security_tests {
    use super::*;
    use crate::valorant_fs::{SANDBOX_ALT1_FOLDER, SANDBOX_ALT2_FOLDER, SANDBOX_MAIN_FOLDER};
    use tempfile::tempdir;

    #[test]
    fn app_payload_never_leaks_puuids_paths_or_raw_ini() {
        let temp = tempdir().unwrap();
        let data_dir = temp.path().join("valvault-data");
        let backups_dir = data_dir.join("backups");
        fs::create_dir_all(&backups_dir).unwrap();

        let store = VaultStore::load_or_init(&data_dir, ConfigMode::Sandbox).unwrap();
        let mut rt = AppRuntime {
            app_data_dir: data_dir.clone(),
            backups_dir,
            store,
            simulated_game_running: false,
        };

        let resp = save_current_inner(&mut rt).unwrap();
        let serialized = serde_json::to_string(&resp).unwrap();

        // Must NEVER leak Riot account PUUIDs, local filesystem paths, or raw INI dumps to UI
        assert!(!serialized.contains(&SANDBOX_MAIN_FOLDER[..8]));
        assert!(!serialized.contains(&SANDBOX_ALT1_FOLDER[..8]));
        assert!(!serialized.contains(&SANDBOX_ALT2_FOLDER[..8]));
        assert!(!serialized.contains("ShooterGameUserSettings"));
        assert!(!serialized.contains("LastKnownUser"));
        assert!(!serialized.contains(&data_dir.to_string_lossy().to_string()));
    }

    #[test]
    fn tauri_config_enforces_strict_offline_csp() {
        let conf_raw = include_str!("../tauri.conf.json");
        let conf: serde_json::Value = serde_json::from_str(conf_raw).unwrap();

        assert_eq!(conf["app"]["withGlobalTauri"], serde_json::json!(false));
        let csp = conf["app"]["security"]["csp"].as_str().unwrap();
        assert!(csp.contains("default-src 'none'"));
        assert!(csp.contains("connect-src ipc: http://ipc.localhost"));
        assert!(csp.contains("object-src 'none'"));
        assert!(csp.contains("frame-src 'none'"));
        assert!(!csp.contains("https://"));
    }

    #[test]
    fn az_settings_persist_and_sanitize_offline() {
        let temp = tempdir().unwrap();
        let data_dir = temp.path().join("valvault-az");
        let backups_dir = data_dir.join("backups");
        fs::create_dir_all(&backups_dir).unwrap();

        let store = VaultStore::load_or_init(&data_dir, ConfigMode::Sandbox).unwrap();
        let mut rt = AppRuntime {
            app_data_dir: data_dir.clone(),
            backups_dir,
            store,
            simulated_game_running: false,
        };

        let mut custom = AzPlayerSettings::default();
        custom.handedness = "Left".to_string();
        custom.mouse_dpi = 1600;
        custom.sensitivity = 0.245;
        custom.walk_mode = "Toggle".to_string();
        custom.master_volume = 150; // clamped to 100
        custom.keyboard.ability2 = "Mouse 4".to_string();
        custom.keyboard.crouch = "Left Alt".to_string();

        let resp = save_az_inner(&mut rt, custom).unwrap();
        assert!(resp.ok);
        assert_eq!(resp.state.az_settings.handedness, "Left");
        assert_eq!(resp.state.az_settings.mouse_dpi, 1600);
        assert!((resp.state.az_settings.sensitivity - 0.245).abs() < 1e-9);
        assert_eq!(resp.state.az_settings.walk_mode, "Toggle");
        assert_eq!(resp.state.az_settings.master_volume, 100);
        assert_eq!(resp.state.az_settings.keyboard.ability2, "Mouse 4");
        assert_eq!(resp.state.az_settings.keyboard.crouch, "Left Alt");

        // Reload fresh VaultStore from disk to confirm persistence
        let reloaded = VaultStore::load_or_init(&data_dir, ConfigMode::Sandbox).unwrap();
        assert_eq!(reloaded.state().az_settings.handedness, "Left");
        assert_eq!(reloaded.state().az_settings.keyboard.ability2, "Mouse 4");
        assert_eq!(reloaded.state().az_settings.master_volume, 100);
    }
}
