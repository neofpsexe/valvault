use crate::models::ParsedLocalConfig;
use std::collections::HashMap;

pub fn parse_ini_sections(raw: &str) -> HashMap<String, HashMap<String, String>> {
    let mut sections: HashMap<String, HashMap<String, String>> = HashMap::new();
    let mut current = String::from("__root__");
    sections.insert(current.clone(), HashMap::new());

    for line in raw.replace("\r\n", "\n").lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with(';') || trimmed.starts_with('#') {
            continue;
        }
        if trimmed.starts_with('[') && trimmed.ends_with(']') && trimmed.len() >= 2 {
            current = trimmed[1..trimmed.len() - 1].trim().to_string();
            sections.entry(current.clone()).or_default();
            continue;
        }
        if let Some(eq) = trimmed.find('=') {
            let key = trimmed[..eq].trim().to_string();
            let val = trimmed[eq + 1..].trim().to_string();
            if !key.is_empty() {
                sections.entry(current.clone()).or_default().insert(key, val);
            }
        }
    }

    sections
}

fn find_key<'a>(sections: &'a HashMap<String, HashMap<String, String>>, key: &str) -> Option<&'a str> {
    for map in sections.values() {
        if let Some(v) = map.get(key) {
            return Some(v.as_str());
        }
    }
    None
}

fn parse_bool(val: Option<&str>, fallback: bool) -> bool {
    match val.map(|s| s.to_ascii_lowercase()) {
        Some(ref s) if s == "true" || s == "1" => true,
        Some(ref s) if s == "false" || s == "0" => false,
        _ => fallback,
    }
}

fn parse_f64(val: Option<&str>, fallback: f64) -> f64 {
    val.and_then(|s| s.parse::<f64>().ok())
        .filter(|n| n.is_finite())
        .unwrap_or(fallback)
}

pub fn extract_local_config(raw_game: &str, raw_riot: &str) -> ParsedLocalConfig {
    let def = ParsedLocalConfig::default();
    let game = parse_ini_sections(raw_game);
    let riot = parse_ini_sections(raw_riot);

    let fs_raw = parse_f64(
        find_key(&game, "FullscreenMode").or_else(|| find_key(&game, "PreferredFullscreenMode")),
        def.fullscreen_mode as f64,
    )
    .round() as i32;
    let fullscreen_mode = match fs_raw {
        1 => 1,
        2 => 2,
        _ => 0,
    };

    let disable_distortion = parse_bool(
        find_key(&riot, "EAresBoolSettingName::DisableDistortion"),
        !def.distortion,
    );

    let bloom_fallback = parse_f64(find_key(&riot, "EAresIntSettingName::BloomQuality"), 0.0) > 0.0;
    let shadow_fallback = parse_f64(find_key(&game, "sg.ShadowQuality"), 0.0) > 0.0;

    ParsedLocalConfig {
        resolution_x: parse_f64(
            find_key(&game, "ResolutionSizeX")
                .or_else(|| find_key(&game, "LastUserConfirmedResolutionSizeX")),
            def.resolution_x as f64,
        )
        .round()
        .max(0.0) as u32,
        resolution_y: parse_f64(
            find_key(&game, "ResolutionSizeY")
                .or_else(|| find_key(&game, "LastUserConfirmedResolutionSizeY")),
            def.resolution_y as f64,
        )
        .round()
        .max(0.0) as u32,
        fullscreen_mode,
        v_sync: parse_bool(find_key(&game, "bUseVSync"), def.v_sync),
        letterbox: parse_bool(find_key(&game, "bShouldLetterbox"), def.letterbox),
        resolution_quality: parse_f64(
            find_key(&game, "sg.ResolutionQuality"),
            def.resolution_quality as f64,
        )
        .round()
        .max(0.0) as u32,
        material_quality: parse_f64(
            find_key(&riot, "EAresIntSettingName::MaterialQuality")
                .or_else(|| find_key(&game, "sg.ShadingQuality")),
            def.material_quality as f64,
        )
        .round() as i32,
        texture_quality: parse_f64(
            find_key(&riot, "EAresIntSettingName::TextureQuality")
                .or_else(|| find_key(&game, "sg.TextureQuality")),
            def.texture_quality as f64,
        )
        .round() as i32,
        detail_quality: parse_f64(
            find_key(&riot, "EAresIntSettingName::DetailQuality")
                .or_else(|| find_key(&game, "sg.EffectsQuality")),
            def.detail_quality as f64,
        )
        .round() as i32,
        ui_quality: parse_f64(
            find_key(&riot, "EAresIntSettingName::UIQuality"),
            def.ui_quality as f64,
        )
        .round() as i32,
        anti_aliasing: parse_f64(
            find_key(&riot, "EAresIntSettingName::AntiAliasing")
                .or_else(|| find_key(&game, "sg.AntiAliasingQuality")),
            def.anti_aliasing as f64,
        )
        .round() as i32,
        anisotropic_filtering: parse_f64(
            find_key(&riot, "EAresIntSettingName::AnisotropicFiltering"),
            def.anisotropic_filtering as f64,
        )
        .round() as i32,
        improve_clarity: parse_bool(
            find_key(&riot, "EAresBoolSettingName::ImproveClarity"),
            def.improve_clarity,
        ),
        experimental_sharpening: parse_bool(
            find_key(&riot, "EAresBoolSettingName::ExperimentalSharpening"),
            def.experimental_sharpening,
        ),
        bloom: parse_bool(
            find_key(&riot, "EAresBoolSettingName::EnableBloom"),
            bloom_fallback,
        ),
        distortion: !disable_distortion,
        cast_shadows: parse_bool(
            find_key(&riot, "EAresBoolSettingName::CastShadows"),
            shadow_fallback,
        ),
        vignette: parse_bool(
            find_key(&riot, "EAresBoolSettingName::Vignette"),
            def.vignette,
        ),
        multithreaded_rendering: parse_bool(
            find_key(&riot, "EAresBoolSettingName::MultithreadedRendering"),
            def.multithreaded_rendering,
        ),
        limit_fps_always: parse_bool(
            find_key(&riot, "EAresBoolSettingName::LimitFramerateAlways"),
            def.limit_fps_always,
        ),
        max_fps_always: parse_f64(
            find_key(&riot, "EAresFloatSettingName::MaxFramerateAlways"),
            def.max_fps_always as f64,
        )
        .round()
        .max(0.0) as u32,
        limit_fps_in_menus: parse_bool(
            find_key(&riot, "EAresBoolSettingName::LimitFramerateInMenus"),
            def.limit_fps_in_menus,
        ),
        max_fps_in_menus: parse_f64(
            find_key(&riot, "EAresFloatSettingName::MaxFramerateInMenus"),
            def.max_fps_in_menus as f64,
        )
        .round()
        .max(0.0) as u32,
        limit_fps_in_background: parse_bool(
            find_key(&riot, "EAresBoolSettingName::LimitFramerateInBackground"),
            def.limit_fps_in_background,
        ),
        max_fps_in_background: parse_f64(
            find_key(&riot, "EAresFloatSettingName::MaxFramerateInBackground"),
            def.max_fps_in_background as f64,
        )
        .round()
        .max(0.0) as u32,
        limit_fps_on_battery: parse_bool(
            find_key(&riot, "EAresBoolSettingName::LimitFramerateOnBattery"),
            def.limit_fps_on_battery,
        ),
        max_fps_on_battery: parse_f64(
            find_key(&riot, "EAresFloatSettingName::MaxFramerateOnBattery"),
            def.max_fps_on_battery as f64,
        )
        .round()
        .max(0.0) as u32,
    }
}

fn ini_bool(v: bool) -> &'static str {
    if v {
        "True"
    } else {
        "False"
    }
}

pub fn build_game_user_settings_ini(cfg: &ParsedLocalConfig) -> String {
    [
        "[/Script/ShooterGame.ShooterGameUserSettings]".to_string(),
        format!("bUseVSync={}", ini_bool(cfg.v_sync)),
        "bUseDynamicResolution=False".to_string(),
        format!("ResolutionSizeX={}", cfg.resolution_x),
        format!("ResolutionSizeY={}", cfg.resolution_y),
        format!("LastUserConfirmedResolutionSizeX={}", cfg.resolution_x),
        format!("LastUserConfirmedResolutionSizeY={}", cfg.resolution_y),
        "WindowPosX=-1".to_string(),
        "WindowPosY=-1".to_string(),
        format!("FullscreenMode={}", cfg.fullscreen_mode),
        format!("LastConfirmedFullscreenMode={}", cfg.fullscreen_mode),
        format!("PreferredFullscreenMode={}", cfg.fullscreen_mode),
        format!("bShouldLetterbox={}", ini_bool(cfg.letterbox)),
        format!("bLastConfirmedShouldLetterbox={}", ini_bool(cfg.letterbox)),
        String::new(),
        "[ScalabilityGroups]".to_string(),
        format!("sg.ResolutionQuality={:.6}", cfg.resolution_quality as f64),
        "sg.ViewDistanceQuality=3".to_string(),
        format!("sg.AntiAliasingQuality={}", cfg.anti_aliasing),
        format!("sg.ShadowQuality={}", if cfg.cast_shadows { 2 } else { 0 }),
        "sg.PostProcessQuality=0".to_string(),
        format!("sg.TextureQuality={}", cfg.texture_quality),
        format!("sg.EffectsQuality={}", cfg.detail_quality),
        "sg.FoliageQuality=0".to_string(),
        format!("sg.ShadingQuality={}", cfg.material_quality),
        String::new(),
    ]
    .join("\r\n")
}

pub fn build_riot_user_settings_ini(cfg: &ParsedLocalConfig) -> String {
    [
        "[Settings]".to_string(),
        "LocalSettingsVersion=5".to_string(),
        format!("EAresIntSettingName::MaterialQuality={}", cfg.material_quality),
        format!("EAresIntSettingName::TextureQuality={}", cfg.texture_quality),
        format!("EAresIntSettingName::DetailQuality={}", cfg.detail_quality),
        format!("EAresIntSettingName::UIQuality={}", cfg.ui_quality),
        format!("EAresIntSettingName::BloomQuality={}", if cfg.bloom { 1 } else { 0 }),
        format!("EAresIntSettingName::AntiAliasing={}", cfg.anti_aliasing),
        format!(
            "EAresIntSettingName::AnisotropicFiltering={}",
            cfg.anisotropic_filtering
        ),
        format!(
            "EAresBoolSettingName::DisableDistortion={}",
            ini_bool(!cfg.distortion)
        ),
        format!(
            "EAresBoolSettingName::ImproveClarity={}",
            ini_bool(cfg.improve_clarity)
        ),
        format!(
            "EAresBoolSettingName::ExperimentalSharpening={}",
            ini_bool(cfg.experimental_sharpening)
        ),
        format!("EAresBoolSettingName::EnableBloom={}", ini_bool(cfg.bloom)),
        format!(
            "EAresBoolSettingName::CastShadows={}",
            ini_bool(cfg.cast_shadows)
        ),
        format!("EAresBoolSettingName::Vignette={}", ini_bool(cfg.vignette)),
        format!(
            "EAresBoolSettingName::MultithreadedRendering={}",
            ini_bool(cfg.multithreaded_rendering)
        ),
        format!(
            "EAresBoolSettingName::LimitFramerateAlways={}",
            ini_bool(cfg.limit_fps_always)
        ),
        format!(
            "EAresFloatSettingName::MaxFramerateAlways={:.6}",
            cfg.max_fps_always as f64
        ),
        format!(
            "EAresBoolSettingName::LimitFramerateInMenus={}",
            ini_bool(cfg.limit_fps_in_menus)
        ),
        format!(
            "EAresFloatSettingName::MaxFramerateInMenus={:.6}",
            cfg.max_fps_in_menus as f64
        ),
        format!(
            "EAresBoolSettingName::LimitFramerateInBackground={}",
            ini_bool(cfg.limit_fps_in_background)
        ),
        format!(
            "EAresFloatSettingName::MaxFramerateInBackground={:.6}",
            cfg.max_fps_in_background as f64
        ),
        format!(
            "EAresBoolSettingName::LimitFramerateOnBattery={}",
            ini_bool(cfg.limit_fps_on_battery)
        ),
        format!(
            "EAresFloatSettingName::MaxFramerateOnBattery={:.6}",
            cfg.max_fps_on_battery as f64
        ),
        String::new(),
    ]
    .join("\r\n")
}

pub fn parse_last_known_user(raw_ini: &str) -> Option<String> {
    let sections = parse_ini_sections(raw_ini);
    find_key(&sections, "LastKnownUser")
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

pub fn parse_folder_metadata(folder_name: &str) -> (String, String) {
    // Expected VALORANT folder format: "<uuid>-<region>" (36-char UUID + "-" + region)
    let parts: Vec<&str> = folder_name.split('-').collect();
    if parts.len() >= 5 {
        let uuid_candidate = parts[..5].join("-");
        let valid_uuid_lens = parts[0].len() == 8
            && parts[1].len() == 4
            && parts[2].len() == 4
            && parts[3].len() == 4
            && parts[4].len() == 12
            && uuid_candidate
                .chars()
                .all(|c| c == '-' || c.is_ascii_hexdigit());
        if valid_uuid_lens {
            let region = if parts.len() >= 6 && !parts[5].is_empty() {
                parts[5].to_ascii_uppercase()
            } else {
                "UNKNOWN".to_string()
            };
            return (uuid_candidate.to_ascii_lowercase(), region);
        }
    }
    (folder_name.to_string(), "LOCAL".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_valorant_ini_files() {
        let cfg = ParsedLocalConfig {
            resolution_x: 1280,
            resolution_y: 960,
            fullscreen_mode: 0,
            v_sync: false,
            letterbox: false,
            material_quality: 1,
            texture_quality: 2,
            anti_aliasing: 3,
            anisotropic_filtering: 4,
            bloom: true,
            distortion: true,
            cast_shadows: true,
            limit_fps_always: true,
            max_fps_always: 240,
            ..ParsedLocalConfig::default()
        };

        let raw_game = build_game_user_settings_ini(&cfg);
        let raw_riot = build_riot_user_settings_ini(&cfg);
        let parsed = extract_local_config(&raw_game, &raw_riot);

        assert_eq!(parsed, cfg);
    }

    #[test]
    fn parses_last_known_user_and_folder_puuid_region() {
        let raw = "[UserInfo]\r\nLastKnownUser=8f2a9c10-4b7d-4e3a-9c12-77a1f0011223\r\n";
        assert_eq!(
            parse_last_known_user(raw).as_deref(),
            Some("8f2a9c10-4b7d-4e3a-9c12-77a1f0011223")
        );

        let (puuid, region) = parse_folder_metadata("8f2a9c10-4b7d-4e3a-9c12-77a1f0011223-na");
        assert_eq!(puuid, "8f2a9c10-4b7d-4e3a-9c12-77a1f0011223");
        assert_eq!(region, "NA");
    }
}
