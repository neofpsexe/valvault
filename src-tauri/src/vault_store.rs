use crate::models::{AzPlayerSettings, ConfigMode, VaultState};
use crate::valorant_fs::enforce_owner_only_permissions;
use std::fs;
use std::path::{Path, PathBuf};

pub fn create_initial_vault(mode: ConfigMode) -> VaultState {
    VaultState {
        version: 2,
        config_mode: mode,
        auto_apply: false,
        master_snapshot: None,
        last_auto_sync_at: None,
        az_settings: AzPlayerSettings::default(),
    }
}

pub struct VaultStore {
    file_path: PathBuf,
    state: VaultState,
}

impl VaultStore {
    pub fn load_or_init(app_data_dir: &Path, default_mode: ConfigMode) -> Result<Self, String> {
        fs::create_dir_all(app_data_dir)
            .map_err(|e| format!("Failed creating app data directory: {}", e))?;
        enforce_owner_only_permissions(app_data_dir, true);
        let file_path = app_data_dir.join("valvault-minimal.json");

        let state = if file_path.exists() {
            fs::read_to_string(&file_path)
                .ok()
                .and_then(|raw| serde_json::from_str::<VaultState>(&raw).ok())
                .filter(|v| v.version == 2)
                .unwrap_or_else(|| create_initial_vault(default_mode.clone()))
        } else {
            create_initial_vault(default_mode)
        };

        let store = Self { file_path, state };
        store.persist()?;
        Ok(store)
    }

    pub fn state(&self) -> &VaultState {
        &self.state
    }

    pub fn state_mut(&mut self) -> &mut VaultState {
        &mut self.state
    }

    pub fn persist(&self) -> Result<(), String> {
        let json = serde_json::to_string_pretty(&self.state)
            .map_err(|e| format!("Failed serializing vault state: {}", e))?;
        let tmp = self.file_path.with_extension("json.tmp");
        fs::write(&tmp, json).map_err(|e| format!("Failed writing temp file: {}", e))?;
        enforce_owner_only_permissions(&tmp, false);
        fs::rename(&tmp, &self.file_path)
            .map_err(|e| format!("Failed saving vault state: {}", e))?;
        enforce_owner_only_permissions(&self.file_path, false);
        Ok(())
    }
}
