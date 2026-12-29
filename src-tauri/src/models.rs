use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum ConfigMode {
    #[serde(rename = "windows-live")]
    WindowsLive,
    #[serde(rename = "sandbox")]
    Sandbox,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParsedLocalConfig {
    pub resolution_x: u32,
    pub resolution_y: u32,
    pub fullscreen_mode: u8,
    pub v_sync: bool,
    pub letterbox: bool,
    pub resolution_quality: u32,
    pub material_quality: i32,
    pub texture_quality: i32,
    pub detail_quality: i32,
    pub ui_quality: i32,
    pub anti_aliasing: i32,
    pub anisotropic_filtering: i32,
    pub improve_clarity: bool,
    pub experimental_sharpening: bool,
    pub bloom: bool,
    pub distortion: bool,
    pub cast_shadows: bool,
    pub vignette: bool,
    pub multithreaded_rendering: bool,
    pub limit_fps_always: bool,
    pub max_fps_always: u32,
    pub limit_fps_in_menus: bool,
    pub max_fps_in_menus: u32,
    pub limit_fps_in_background: bool,
    pub max_fps_in_background: u32,
    pub limit_fps_on_battery: bool,
    pub max_fps_on_battery: u32,
}

impl Default for ParsedLocalConfig {
    fn default() -> Self {
        Self {
            resolution_x: 1920,
            resolution_y: 1080,
            fullscreen_mode: 0,
            v_sync: false,
            letterbox: true,
            resolution_quality: 100,
            material_quality: 0,
            texture_quality: 0,
            detail_quality: 0,
            ui_quality: 0,
            anti_aliasing: 0,
            anisotropic_filtering: 1,
            improve_clarity: false,
            experimental_sharpening: false,
            bloom: false,
            distortion: false,
            cast_shadows: false,
            vignette: false,
            multithreaded_rendering: true,
            limit_fps_always: false,
            max_fps_always: 240,
            limit_fps_in_menus: true,
            max_fps_in_menus: 144,
            limit_fps_in_background: true,
            max_fps_in_background: 30,
            limit_fps_on_battery: true,
            max_fps_on_battery: 60,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountLocalFiles {
    pub folder_name: String,
    pub puuid: String,
    pub region: String,
    pub config_subfolder: String,
    pub has_game_user_settings: bool,
    pub has_riot_user_settings: bool,
    pub last_modified: String,
    pub is_last_known_user: bool,
    pub parsed: ParsedLocalConfig,
    pub raw_game_user_settings: String,
    pub raw_riot_user_settings: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MasterLocalSnapshot {
    pub captured_at: String,
    pub source_folder_name: String,
    pub raw_game_user_settings: String,
    pub raw_riot_user_settings: String,
    pub parsed: ParsedLocalConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupEntry {
    pub id: String,
    pub folder_name: String,
    pub account_label: String,
    pub created_at: String,
    pub reason: String,
    pub has_game_user_settings: bool,
    pub has_riot_user_settings: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultState {
    pub version: u32,
    pub config_mode: ConfigMode,
    pub auto_apply: bool,
    pub master_snapshot: Option<MasterLocalSnapshot>,
    pub last_auto_sync_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedSummary {
    pub resolution: String,
    pub resolution_x: u32,
    pub resolution_y: u32,
    pub letterbox: bool,
    pub display_mode: String,
    pub fps_label: String,
    pub v_sync: bool,
    pub captured_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppPayload {
    pub is_desktop: bool,
    pub is_windows: bool,
    pub is_sandbox: bool,
    pub auto_apply: bool,
    pub valorant_running: bool,
    pub simulated_game_running: bool,
    pub watcher_state: String, // "watching" | "game-sleep" | "queued" | "off"
    pub total_accounts: usize,
    pub synced_accounts: usize,
    pub pending_accounts: usize,
    pub has_saved_settings: bool,
    pub saved_summary: Option<SavedSummary>,
    pub last_auto_sync_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActionResponse {
    pub ok: bool,
    pub message: String,
    pub queued: bool,
    pub synced_count: usize,
    pub state: AppPayload,
}
