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

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AzKeyboardBinds {
    pub move_forward: String,
    pub move_back: String,
    pub move_left: String,
    pub move_right: String,
    pub walk: String,
    pub crouch: String,
    pub jump_primary: String,
    pub jump_secondary: String,
    pub fire: String,
    pub alt_fire: String,
    pub reload: String,
    pub primary_weapon: String,
    pub secondary_weapon: String,
    pub melee: String,
    pub spike: String,
    pub last_used_weapon: String,
    pub drop_weapon: String,
    pub inspect_weapon: String,
    pub use_object: String,
    pub ability1: String,
    pub ability2: String,
    pub ability3: String,
    pub ultimate: String,
    pub ping: String,
    pub ping_wheel: String,
    pub team_voice: String,
    pub party_voice: String,
    pub radio_command: String,
    pub scoreboard: String,
    pub map_toggle: String,
    pub buy_menu: String,
    pub spray: String,
}

impl Default for AzKeyboardBinds {
    fn default() -> Self {
        Self {
            move_forward: "W".to_string(),
            move_back: "S".to_string(),
            move_left: "A".to_string(),
            move_right: "D".to_string(),
            walk: "Left Shift".to_string(),
            crouch: "Left Ctrl".to_string(),
            jump_primary: "Space".to_string(),
            jump_secondary: "Mouse Wheel Down".to_string(),
            fire: "Left Click".to_string(),
            alt_fire: "Right Click".to_string(),
            reload: "R".to_string(),
            primary_weapon: "1".to_string(),
            secondary_weapon: "2".to_string(),
            melee: "3".to_string(),
            spike: "4".to_string(),
            last_used_weapon: "Unbound".to_string(),
            drop_weapon: "G".to_string(),
            inspect_weapon: "Y".to_string(),
            use_object: "F".to_string(),
            ability1: "C".to_string(),
            ability2: "Q".to_string(),
            ability3: "E".to_string(),
            ultimate: "X".to_string(),
            ping: "Z".to_string(),
            ping_wheel: "Mouse 4".to_string(),
            team_voice: "V".to_string(),
            party_voice: "U".to_string(),
            radio_command: ",".to_string(),
            scoreboard: "Tab".to_string(),
            map_toggle: "M".to_string(),
            buy_menu: "B".to_string(),
            spray: "T".to_string(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AzPlayerSettings {
    // Handedness & General
    pub handedness: String, // "Right" | "Left"
    pub enemy_highlight_color: String,
    pub show_corpses: bool,
    pub show_blood: bool,
    pub show_bullet_tracers: bool,
    pub show_mature_content: bool,
    // Controls Behavior
    pub walk_mode: String,             // "Hold" | "Toggle"
    pub crouch_mode: String,           // "Hold" | "Toggle"
    pub auto_equip_prioritize: String, // "Strongest" | "Most Recent"
    pub dont_auto_equip_melee: bool,
    // Mouse & Sensitivity
    pub mouse_dpi: u32,
    pub sensitivity: f64,
    pub scoped_multiplier: f64,
    pub ads_multiplier: f64,
    pub raw_input_buffer: bool,
    pub invert_mouse: bool,
    // Crosshair (official Riot import code)
    pub crosshair_code: String,
    // Minimap
    pub minimap_rotate: String, // "Rotate" | "Fixed"
    pub minimap_centered: bool,
    pub minimap_size: f64,
    pub minimap_zoom: f64,
    pub minimap_vision_cones: bool,
    pub minimap_region_names: String, // "Always" | "Buy Phase Only" | "Never"
    // Audio
    pub master_volume: u32,
    pub sfx_volume: u32,
    pub voice_over_volume: u32,
    pub music_volume: u32,
    pub menu_music_volume: u32,
    pub hrtf_enabled: bool,
    pub team_voice_volume: u32,
    pub party_voice_volume: u32,
    pub mute_when_minimized: bool,
    pub mono_audio: bool,
    // Full Keyboard & Mouse Keybinds
    pub keyboard: AzKeyboardBinds,
}

fn sanitize_short(s: &str, max_len: usize, fallback: &str) -> String {
    let cleaned: String = s
        .chars()
        .filter(|c| !c.is_control())
        .take(max_len)
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed.to_string()
    }
}

impl AzPlayerSettings {
    pub fn sanitized(mut self) -> Self {
        self.handedness = if self.handedness == "Left" {
            "Left".to_string()
        } else {
            "Right".to_string()
        };
        self.enemy_highlight_color = match self.enemy_highlight_color.as_str() {
            "Red" | "Purple" | "Yellow (Deuteranopia)" | "Yellow (Protanopia)" => {
                self.enemy_highlight_color
            }
            _ => "Yellow (Deuteranopia)".to_string(),
        };
        self.walk_mode = if self.walk_mode == "Toggle" {
            "Toggle".to_string()
        } else {
            "Hold".to_string()
        };
        self.crouch_mode = if self.crouch_mode == "Toggle" {
            "Toggle".to_string()
        } else {
            "Hold".to_string()
        };
        self.auto_equip_prioritize = if self.auto_equip_prioritize == "Most Recent" {
            "Most Recent".to_string()
        } else {
            "Strongest".to_string()
        };
        self.mouse_dpi = self.mouse_dpi.clamp(100, 32000);
        self.sensitivity = if self.sensitivity.is_finite() {
            self.sensitivity.clamp(0.01, 20.0)
        } else {
            0.32
        };
        self.scoped_multiplier = if self.scoped_multiplier.is_finite() {
            self.scoped_multiplier.clamp(0.1, 5.0)
        } else {
            1.0
        };
        self.ads_multiplier = if self.ads_multiplier.is_finite() {
            self.ads_multiplier.clamp(0.1, 5.0)
        } else {
            1.0
        };
        self.crosshair_code = self
            .crosshair_code
            .chars()
            .filter(|c| !c.is_control())
            .take(512)
            .collect::<String>()
            .trim()
            .to_string();
        self.minimap_rotate = if self.minimap_rotate == "Fixed" {
            "Fixed".to_string()
        } else {
            "Rotate".to_string()
        };
        self.minimap_size = if self.minimap_size.is_finite() {
            self.minimap_size.clamp(0.5, 1.5)
        } else {
            1.1
        };
        self.minimap_zoom = if self.minimap_zoom.is_finite() {
            self.minimap_zoom.clamp(0.5, 1.5)
        } else {
            0.9
        };
        self.minimap_region_names = match self.minimap_region_names.as_str() {
            "Always" | "Buy Phase Only" | "Never" => self.minimap_region_names,
            _ => "Always".to_string(),
        };
        self.master_volume = self.master_volume.min(100);
        self.sfx_volume = self.sfx_volume.min(100);
        self.voice_over_volume = self.voice_over_volume.min(100);
        self.music_volume = self.music_volume.min(100);
        self.menu_music_volume = self.menu_music_volume.min(100);
        self.team_voice_volume = self.team_voice_volume.min(100);
        self.party_voice_volume = self.party_voice_volume.min(100);

        let k = &mut self.keyboard;
        k.move_forward = sanitize_short(&k.move_forward, 32, "Unbound");
        k.move_back = sanitize_short(&k.move_back, 32, "Unbound");
        k.move_left = sanitize_short(&k.move_left, 32, "Unbound");
        k.move_right = sanitize_short(&k.move_right, 32, "Unbound");
        k.walk = sanitize_short(&k.walk, 32, "Unbound");
        k.crouch = sanitize_short(&k.crouch, 32, "Unbound");
        k.jump_primary = sanitize_short(&k.jump_primary, 32, "Unbound");
        k.jump_secondary = sanitize_short(&k.jump_secondary, 32, "Unbound");
        k.fire = sanitize_short(&k.fire, 32, "Unbound");
        k.alt_fire = sanitize_short(&k.alt_fire, 32, "Unbound");
        k.reload = sanitize_short(&k.reload, 32, "Unbound");
        k.primary_weapon = sanitize_short(&k.primary_weapon, 32, "Unbound");
        k.secondary_weapon = sanitize_short(&k.secondary_weapon, 32, "Unbound");
        k.melee = sanitize_short(&k.melee, 32, "Unbound");
        k.spike = sanitize_short(&k.spike, 32, "Unbound");
        k.last_used_weapon = sanitize_short(&k.last_used_weapon, 32, "Unbound");
        k.drop_weapon = sanitize_short(&k.drop_weapon, 32, "Unbound");
        k.inspect_weapon = sanitize_short(&k.inspect_weapon, 32, "Unbound");
        k.use_object = sanitize_short(&k.use_object, 32, "Unbound");
        k.ability1 = sanitize_short(&k.ability1, 32, "Unbound");
        k.ability2 = sanitize_short(&k.ability2, 32, "Unbound");
        k.ability3 = sanitize_short(&k.ability3, 32, "Unbound");
        k.ultimate = sanitize_short(&k.ultimate, 32, "Unbound");
        k.ping = sanitize_short(&k.ping, 32, "Unbound");
        k.ping_wheel = sanitize_short(&k.ping_wheel, 32, "Unbound");
        k.team_voice = sanitize_short(&k.team_voice, 32, "Unbound");
        k.party_voice = sanitize_short(&k.party_voice, 32, "Unbound");
        k.radio_command = sanitize_short(&k.radio_command, 32, "Unbound");
        k.scoreboard = sanitize_short(&k.scoreboard, 32, "Unbound");
        k.map_toggle = sanitize_short(&k.map_toggle, 32, "Unbound");
        k.buy_menu = sanitize_short(&k.buy_menu, 32, "Unbound");
        k.spray = sanitize_short(&k.spray, 32, "Unbound");
        self
    }
}

impl Default for AzPlayerSettings {
    fn default() -> Self {
        Self {
            handedness: "Right".to_string(),
            enemy_highlight_color: "Yellow (Deuteranopia)".to_string(),
            show_corpses: false,
            show_blood: false,
            show_bullet_tracers: true,
            show_mature_content: false,
            walk_mode: "Hold".to_string(),
            crouch_mode: "Hold".to_string(),
            auto_equip_prioritize: "Strongest".to_string(),
            dont_auto_equip_melee: true,
            mouse_dpi: 800,
            sensitivity: 0.32,
            scoped_multiplier: 1.0,
            ads_multiplier: 1.0,
            raw_input_buffer: true,
            invert_mouse: false,
            crosshair_code: "0;s;1;P;c;5;h;0;m;1;0l;4;0t;2;0o;1;0a;1;0f;0;1b;0".to_string(),
            minimap_rotate: "Rotate".to_string(),
            minimap_centered: false,
            minimap_size: 1.1,
            minimap_zoom: 0.9,
            minimap_vision_cones: true,
            minimap_region_names: "Always".to_string(),
            master_volume: 75,
            sfx_volume: 100,
            voice_over_volume: 60,
            music_volume: 0,
            menu_music_volume: 15,
            hrtf_enabled: true,
            team_voice_volume: 85,
            party_voice_volume: 90,
            mute_when_minimized: true,
            mono_audio: false,
            keyboard: AzKeyboardBinds::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultState {
    pub version: u32,
    pub config_mode: ConfigMode,
    pub auto_apply: bool,
    pub master_snapshot: Option<MasterLocalSnapshot>,
    pub last_auto_sync_at: Option<String>,
    #[serde(default)]
    pub az_settings: AzPlayerSettings,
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
    pub watcher_state: String,
    pub total_accounts: usize,
    pub synced_accounts: usize,
    pub pending_accounts: usize,
    pub has_saved_settings: bool,
    pub saved_summary: Option<SavedSummary>,
    pub last_auto_sync_at: Option<String>,
    pub az_settings: AzPlayerSettings,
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
