use crate::models::{AccountLocalFiles, MasterLocalSnapshot};
use crate::valorant_fs::{create_account_backup, write_master_ini_to_account};
use crate::vault_store::VaultStore;
use chrono::Utc;
use std::path::Path;

#[derive(Debug, Clone)]
pub struct AutoSyncCycleResult {
    pub synced_folders: Vec<String>,
    pub pending_count: usize,
    pub blocked_by_game: bool,
}

pub fn find_out_of_sync_targets(
    detected: &[AccountLocalFiles],
    master: &MasterLocalSnapshot,
) -> Vec<String> {
    detected
        .iter()
        .filter(|acc| acc.folder_name != master.source_folder_name)
        .filter(|acc| acc.parsed != master.parsed)
        .map(|acc| acc.folder_name.clone())
        .collect()
}

/// Checks all detected accounts against the saved Master Snapshot.
/// - While VALORANT is running: performs ZERO file writes (Game-Mode Sleep, 0% FPS impact).
/// - When VALORANT is closed and `auto_apply` is ON: backs up and mirrors all mismatched accounts.
pub fn run_auto_sync_cycle(
    config_root: &Path,
    backups_dir: &Path,
    store: &mut VaultStore,
    detected: &[AccountLocalFiles],
    valorant_running: bool,
) -> Result<AutoSyncCycleResult, String> {
    let auto_apply = store.state().auto_apply;
    let Some(master) = store.state().master_snapshot.clone() else {
        return Ok(AutoSyncCycleResult {
            synced_folders: Vec::new(),
            pending_count: 0,
            blocked_by_game: false,
        });
    };

    let mismatched = find_out_of_sync_targets(detected, &master);
    if mismatched.is_empty() || !auto_apply {
        return Ok(AutoSyncCycleResult {
            synced_folders: Vec::new(),
            pending_count: mismatched.len(),
            blocked_by_game: false,
        });
    }

    if valorant_running {
        return Ok(AutoSyncCycleResult {
            synced_folders: Vec::new(),
            pending_count: mismatched.len(),
            blocked_by_game: true,
        });
    }

    let mut synced_folders = Vec::new();
    for folder_name in mismatched {
        let _ = create_account_backup(
            config_root,
            backups_dir,
            &folder_name,
            &folder_name,
            "Auto-backup before ValVault sync",
        )?;

        write_master_ini_to_account(
            config_root,
            &folder_name,
            &master.raw_game_user_settings,
            &master.raw_riot_user_settings,
        )?;
        synced_folders.push(folder_name);
    }

    if !synced_folders.is_empty() {
        store.state_mut().last_auto_sync_at = Some(Utc::now().to_rfc3339());
        store.persist()?;
    }

    Ok(AutoSyncCycleResult {
        synced_folders,
        pending_count: 0,
        blocked_by_game: false,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::ConfigMode;
    use crate::valorant_fs::{
        ensure_sandbox_demo, scan_config_directory, simulate_new_account_login, SANDBOX_MAIN_FOLDER,
    };
    use tempfile::tempdir;

    #[test]
    fn queues_while_game_open_and_auto_syncs_on_switch() {
        let temp = tempdir().unwrap();
        let config_root = temp.path().join("Saved").join("Config");
        let backups_dir = temp.path().join("backups");
        let data_dir = temp.path().join("data");

        ensure_sandbox_demo(&config_root, true).unwrap();
        let mut store = VaultStore::load_or_init(&data_dir, ConfigMode::Sandbox).unwrap();
        let scanned = scan_config_directory(&config_root);
        let main = scanned
            .iter()
            .find(|a| a.folder_name == SANDBOX_MAIN_FOLDER)
            .unwrap();

        store.state_mut().auto_apply = true;
        store.state_mut().master_snapshot = Some(MasterLocalSnapshot {
            captured_at: Utc::now().to_rfc3339(),
            source_folder_name: main.folder_name.clone(),
            raw_game_user_settings: main.raw_game_user_settings.clone(),
            raw_riot_user_settings: main.raw_riot_user_settings.clone(),
            parsed: main.parsed.clone(),
        });

        // 1. Game open -> queues without touching disk
        let while_open =
            run_auto_sync_cycle(&config_root, &backups_dir, &mut store, &scanned, true).unwrap();
        assert!(while_open.blocked_by_game);
        assert_eq!(while_open.pending_count, 2);

        // 2. Game closes -> auto-applies immediately
        let after_close =
            run_auto_sync_cycle(&config_root, &backups_dir, &mut store, &scanned, false).unwrap();
        assert_eq!(after_close.synced_folders.len(), 2);

        // 3. New account login -> detected & auto-applied
        let new_folder = simulate_new_account_login(&config_root).unwrap();
        let rescanned = scan_config_directory(&config_root);
        let on_switch =
            run_auto_sync_cycle(&config_root, &backups_dir, &mut store, &rescanned, false).unwrap();
        assert_eq!(on_switch.synced_folders, vec![new_folder.clone()]);

        let final_scan = scan_config_directory(&config_root);
        let synced_new = final_scan
            .iter()
            .find(|a| a.folder_name == new_folder)
            .unwrap();
        assert_eq!(main.parsed, synced_new.parsed);
    }
}
