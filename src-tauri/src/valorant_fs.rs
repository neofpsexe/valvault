use crate::ini_engine::{
    build_game_user_settings_ini, build_riot_user_settings_ini, extract_local_config,
    parse_folder_metadata, parse_last_known_user,
};
use crate::models::{AccountLocalFiles, BackupEntry, ConfigMode, ParsedLocalConfig};
use chrono::{DateTime, Utc};
use rand::Rng;
use std::fs;
use std::path::{Component, Path, PathBuf};

pub const SANDBOX_MAIN_FOLDER: &str = "8f2a9c10-4b7d-4e3a-9c12-77a1f0011223-na";
pub const SANDBOX_ALT1_FOLDER: &str = "3c91d4e2-8a11-4f5b-b022-99e4c5566778-na";
pub const SANDBOX_ALT2_FOLDER: &str = "d44e71b9-2f08-49a1-8e55-12ab34cd56ef-eu";

/// Hard security caps: VALORANT .ini configs are typically 1-8 KB plain text.
pub const MAX_INI_BYTES: usize = 256 * 1024;
const MAX_BACKUPS_RETAINED: usize = 15;

/// Strict filename allowlists — ValVault can NEVER read or write Riot lockfiles,
/// private YAML tokens, credentials, logs, crash dumps, or executables.
const ALLOWED_READ_FILES: &[&str] = &[
    "GameUserSettings.ini",
    "RiotUserSettings.ini",
    "RiotLocalMachine.ini",
];
const ALLOWED_WRITE_FILES: &[&str] = &["GameUserSettings.ini", "RiotUserSettings.ini"];

const SYSTEM_FOLDERS: &[&str] = &[
    "crashreportclient",
    "windows",
    "windowsclient",
    "logs",
    "crashes",
];

pub fn get_windows_live_config_path() -> PathBuf {
    let base = std::env::var("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|_| {
            let home = std::env::var("USERPROFILE")
                .or_else(|_| std::env::var("HOME"))
                .unwrap_or_else(|_| ".".to_string());
            PathBuf::from(home).join("AppData").join("Local")
        });
    base.join("VALORANT").join("Saved").join("Config")
}

pub fn get_sandbox_config_path(app_data_dir: &Path) -> PathBuf {
    app_data_dir
        .join("sandbox-valorant")
        .join("Saved")
        .join("Config")
}

pub fn resolve_config_root(mode: &ConfigMode, app_data_dir: &Path) -> PathBuf {
    match mode {
        ConfigMode::WindowsLive => get_windows_live_config_path(),
        ConfigMode::Sandbox => get_sandbox_config_path(app_data_dir),
    }
}

fn normalize_lexical(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for comp in path.components() {
        match comp {
            Component::CurDir => {}
            Component::ParentDir => {
                out.pop();
            }
            other => out.push(other.as_os_str()),
        }
    }
    out
}

/// Rejects any symlink or junction along the relative path from `base_dir` to `target_path`,
/// and verifies canonical containment whenever `base_dir` exists on disk.
pub fn assert_path_inside(base_dir: &Path, target_path: &Path) -> Result<PathBuf, String> {
    let base = normalize_lexical(base_dir);
    let target = normalize_lexical(target_path);

    if !target.starts_with(&base) {
        return Err(format!(
            "Security guard blocked out-of-scope filesystem access: {}",
            target.display()
        ));
    }

    // Walk every path segment below `base` and refuse symlinks / reparse points
    if let Ok(rel) = target.strip_prefix(&base) {
        let mut cursor = base.clone();
        for comp in rel.components() {
            cursor.push(comp);
            if let Ok(meta) = fs::symlink_metadata(&cursor) {
                if meta.file_type().is_symlink() {
                    return Err(format!(
                        "Security guard blocked symlink access: {}",
                        cursor.display()
                    ));
                }
            }
        }
    }

    // Canonical check for existing base + existing nearest ancestor
    if let Ok(canon_base) = fs::canonicalize(&base) {
        let mut probe = target.clone();
        while !probe.exists() {
            if !probe.pop() {
                break;
            }
        }
        if probe.exists() {
            if let Ok(canon_probe) = fs::canonicalize(&probe) {
                if !canon_probe.starts_with(&canon_base) {
                    return Err(format!(
                        "Security guard blocked canonical escape: {}",
                        canon_probe.display()
                    ));
                }
            }
        }
    }

    Ok(target)
}

pub fn assert_allowed_ini_filename(path: &Path, for_write: bool) -> Result<(), String> {
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Security guard blocked invalid filename.".to_string())?;
    let allowlist = if for_write {
        ALLOWED_WRITE_FILES
    } else {
        ALLOWED_READ_FILES
    };
    if !allowlist.contains(&file_name) {
        return Err(format!(
            "Security guard blocked non-allowlisted file: {}",
            file_name
        ));
    }
    Ok(())
}

pub fn validate_ini_content(content: &str) -> Result<(), String> {
    if content.len() > MAX_INI_BYTES {
        return Err(format!(
            "Security guard rejected oversized config ({} bytes > {} byte cap).",
            content.len(),
            MAX_INI_BYTES
        ));
    }
    if content.as_bytes().contains(&0) {
        return Err("Security guard rejected binary / null-byte config content.".to_string());
    }
    Ok(())
}

fn safe_read_ini(base_dir: &Path, file_path: &Path) -> Result<String, String> {
    assert_allowed_ini_filename(file_path, false)?;
    let checked = assert_path_inside(base_dir, file_path)?;
    let meta = fs::symlink_metadata(&checked).map_err(|e| format!("Failed reading metadata: {}", e))?;
    if meta.file_type().is_symlink() || !meta.is_file() {
        return Err("Security guard blocked non-regular file read.".to_string());
    }
    if meta.len() as usize > MAX_INI_BYTES {
        return Err("Security guard blocked oversized .ini read.".to_string());
    }
    let content = fs::read_to_string(&checked).map_err(|e| format!("Failed reading .ini: {}", e))?;
    validate_ini_content(&content)?;
    Ok(content)
}

fn validate_single_segment(name: &str) -> Result<(), String> {
    if name.is_empty() || name.contains('/') || name.contains('\\') || name.contains("..") {
        return Err(format!("Invalid identifier: {}", name));
    }
    Ok(())
}

#[cfg(unix)]
pub fn enforce_owner_only_permissions(path: &Path, is_dir: bool) {
    use std::os::unix::fs::PermissionsExt;
    let mode = if is_dir { 0o700 } else { 0o600 };
    let _ = fs::set_permissions(path, fs::Permissions::from_mode(mode));
}

#[cfg(not(unix))]
pub fn enforce_owner_only_permissions(_path: &Path, _is_dir: bool) {}

pub fn ensure_sandbox_demo(sandbox_config_root: &Path, force_reset: bool) -> Result<(), String> {
    let sentinel = sandbox_config_root
        .join(SANDBOX_MAIN_FOLDER)
        .join("WindowsClient")
        .join("GameUserSettings.ini");

    if !force_reset && sentinel.exists() {
        return Ok(());
    }

    if force_reset && sandbox_config_root.exists() {
        fs::remove_dir_all(sandbox_config_root)
            .map_err(|e| format!("Failed to reset sandbox directory: {}", e))?;
    }

    let write_account = |folder: &str, cfg: &ParsedLocalConfig| -> Result<(), String> {
        let dir = sandbox_config_root.join(folder).join("WindowsClient");
        fs::create_dir_all(&dir).map_err(|e| format!("Failed creating sandbox dir: {}", e))?;
        fs::write(
            dir.join("GameUserSettings.ini"),
            build_game_user_settings_ini(cfg),
        )
        .map_err(|e| format!("Failed writing GameUserSettings.ini: {}", e))?;
        fs::write(
            dir.join("RiotUserSettings.ini"),
            build_riot_user_settings_ini(cfg),
        )
        .map_err(|e| format!("Failed writing RiotUserSettings.ini: {}", e))?;
        Ok(())
    };

    let global_dir = sandbox_config_root.join("WindowsClient");
    fs::create_dir_all(&global_dir).map_err(|e| format!("Failed creating global dir: {}", e))?;
    let last_user_puuid = SANDBOX_MAIN_FOLDER.trim_end_matches("-na");
    fs::write(
        global_dir.join("RiotLocalMachine.ini"),
        format!("[UserInfo]\r\nLastKnownUser={}\r\n", last_user_puuid),
    )
    .map_err(|e| format!("Failed writing RiotLocalMachine.ini: {}", e))?;

    write_account(
        SANDBOX_MAIN_FOLDER,
        &ParsedLocalConfig {
            resolution_x: 1920,
            resolution_y: 1080,
            fullscreen_mode: 0,
            v_sync: false,
            material_quality: 0,
            texture_quality: 0,
            detail_quality: 0,
            ui_quality: 0,
            anti_aliasing: 0,
            anisotropic_filtering: 2,
            improve_clarity: false,
            bloom: false,
            distortion: false,
            cast_shadows: false,
            vignette: false,
            multithreaded_rendering: true,
            limit_fps_always: true,
            max_fps_always: 240,
            limit_fps_in_menus: true,
            max_fps_in_menus: 144,
            limit_fps_in_background: true,
            max_fps_in_background: 30,
            ..ParsedLocalConfig::default()
        },
    )?;

    write_account(
        SANDBOX_ALT1_FOLDER,
        &ParsedLocalConfig {
            resolution_x: 1920,
            resolution_y: 1080,
            fullscreen_mode: 1,
            v_sync: true,
            material_quality: 2,
            texture_quality: 2,
            detail_quality: 2,
            ui_quality: 2,
            anti_aliasing: 3,
            anisotropic_filtering: 4,
            improve_clarity: true,
            bloom: true,
            distortion: true,
            cast_shadows: true,
            vignette: true,
            multithreaded_rendering: true,
            limit_fps_always: false,
            max_fps_always: 144,
            limit_fps_in_menus: false,
            max_fps_in_menus: 144,
            limit_fps_in_background: false,
            max_fps_in_background: 60,
            ..ParsedLocalConfig::default()
        },
    )?;

    write_account(
        SANDBOX_ALT2_FOLDER,
        &ParsedLocalConfig {
            resolution_x: 1280,
            resolution_y: 960,
            fullscreen_mode: 0,
            v_sync: false,
            letterbox: false,
            material_quality: 1,
            texture_quality: 1,
            detail_quality: 0,
            ui_quality: 1,
            anti_aliasing: 1,
            anisotropic_filtering: 1,
            improve_clarity: false,
            bloom: true,
            distortion: true,
            cast_shadows: false,
            vignette: false,
            multithreaded_rendering: false,
            limit_fps_always: true,
            max_fps_always: 144,
            limit_fps_in_menus: true,
            max_fps_in_menus: 60,
            limit_fps_in_background: true,
            max_fps_in_background: 30,
            ..ParsedLocalConfig::default()
        },
    )?;

    Ok(())
}

fn read_last_known_user(config_root: &Path) -> Option<String> {
    let candidates = [
        config_root.join("WindowsClient").join("RiotLocalMachine.ini"),
        config_root.join("Windows").join("RiotLocalMachine.ini"),
    ];
    for candidate in candidates {
        if let Ok(raw) = safe_read_ini(config_root, &candidate) {
            if let Some(user) = parse_last_known_user(&raw) {
                return Some(user.to_ascii_lowercase());
            }
        }
    }
    None
}

pub fn scan_config_directory(config_root: &Path) -> Vec<AccountLocalFiles> {
    if !config_root.exists() {
        return Vec::new();
    }

    let last_known_user = read_last_known_user(config_root);
    let Ok(entries) = fs::read_dir(config_root) else {
        return Vec::new();
    };

    let mut results = Vec::new();

    for entry in entries.flatten() {
        let Ok(ft) = entry.file_type() else {
            continue;
        };
        // Never follow symlinked directories inside Saved/Config
        if ft.is_symlink() || !ft.is_dir() {
            continue;
        }
        let folder_name = entry.file_name().to_string_lossy().to_string();
        if SYSTEM_FOLDERS.contains(&folder_name.to_ascii_lowercase().as_str()) {
            continue;
        }

        let account_dir = entry.path();
        if assert_path_inside(config_root, &account_dir).is_err() {
            continue;
        }

        let win_client = account_dir.join("WindowsClient");
        let win_legacy = account_dir.join("Windows");

        let config_subfolder = if win_client.is_dir()
            && fs::symlink_metadata(&win_client)
                .map(|m| !m.file_type().is_symlink())
                .unwrap_or(false)
        {
            "WindowsClient"
        } else if win_legacy.is_dir()
            && fs::symlink_metadata(&win_legacy)
                .map(|m| !m.file_type().is_symlink())
                .unwrap_or(false)
        {
            "Windows"
        } else {
            continue;
        };

        let target_dir = account_dir.join(config_subfolder);
        let game_path = target_dir.join("GameUserSettings.ini");
        let riot_path = target_dir.join("RiotUserSettings.ini");

        let raw_game = safe_read_ini(config_root, &game_path).ok();
        let raw_riot = safe_read_ini(config_root, &riot_path).ok();

        let has_game = raw_game.is_some();
        let has_riot = raw_riot.is_some();
        if !has_game && !has_riot {
            continue;
        }

        let raw_game_str = raw_game.unwrap_or_default();
        let raw_riot_str = raw_riot.unwrap_or_default();

        let mtime = [&game_path, &riot_path]
            .iter()
            .filter_map(|p| fs::metadata(p).ok()?.modified().ok())
            .max();
        let last_modified = mtime
            .map(DateTime::<Utc>::from)
            .unwrap_or_else(Utc::now)
            .to_rfc3339();

        let (puuid, region) = parse_folder_metadata(&folder_name);
        let is_last_known_user = last_known_user.as_ref().is_some_and(|u| {
            folder_name.to_ascii_lowercase().starts_with(u)
                || puuid.to_ascii_lowercase() == *u
        });

        let parsed = extract_local_config(&raw_game_str, &raw_riot_str);

        results.push(AccountLocalFiles {
            folder_name,
            puuid,
            region,
            config_subfolder: config_subfolder.to_string(),
            has_game_user_settings: has_game,
            has_riot_user_settings: has_riot,
            last_modified,
            is_last_known_user,
            parsed,
            raw_game_user_settings: raw_game_str,
            raw_riot_user_settings: raw_riot_str,
        });
    }

    results.sort_by(|a, b| {
        b.is_last_known_user
            .cmp(&a.is_last_known_user)
            .then_with(|| b.last_modified.cmp(&a.last_modified))
    });

    results
}

fn get_account_subdir(config_root: &Path, folder_name: &str) -> Result<PathBuf, String> {
    validate_single_segment(folder_name)?;
    let account_dir = assert_path_inside(config_root, &config_root.join(folder_name))?;
    let win_client = account_dir.join("WindowsClient");
    let win_legacy = account_dir.join("Windows");

    if win_client.exists() {
        return assert_path_inside(config_root, &win_client);
    }
    if win_legacy.exists() {
        return assert_path_inside(config_root, &win_legacy);
    }
    let checked = assert_path_inside(config_root, &win_client)?;
    fs::create_dir_all(&checked).map_err(|e| format!("Failed creating WindowsClient dir: {}", e))?;
    Ok(checked)
}

fn atomic_write_ini(config_root: &Path, dest: &Path, content: &str) -> Result<(), String> {
    assert_allowed_ini_filename(dest, true)?;
    validate_ini_content(content)?;
    let checked_dest = assert_path_inside(config_root, dest)?;

    let rand_suffix: u32 = rand::thread_rng().gen();
    let tmp_name = format!(
        "{}.valvault-tmp-{}-{}",
        checked_dest
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("config"),
        std::process::id(),
        rand_suffix
    );
    let tmp_path = assert_path_inside(config_root, &checked_dest.with_file_name(tmp_name))?;
    fs::write(&tmp_path, content).map_err(|e| format!("Failed writing temp file: {}", e))?;
    fs::rename(&tmp_path, &checked_dest).map_err(|e| {
        let _ = fs::remove_file(&tmp_path);
        format!("Failed committing atomic write: {}", e)
    })?;
    Ok(())
}

fn prune_old_backups(backups_dir: &Path) {
    let mut existing = list_backups(backups_dir);
    if existing.len() <= MAX_BACKUPS_RETAINED {
        return;
    }
    for old in existing.drain(MAX_BACKUPS_RETAINED..) {
        if validate_single_segment(&old.id).is_ok() {
            if let Ok(path) = assert_path_inside(backups_dir, &backups_dir.join(&old.id)) {
                let _ = fs::remove_dir_all(path);
            }
        }
    }
}

pub fn create_account_backup(
    config_root: &Path,
    backups_dir: &Path,
    folder_name: &str,
    account_label: &str,
    reason: &str,
) -> Result<BackupEntry, String> {
    let dir = get_account_subdir(config_root, folder_name)?;
    let game_path = dir.join("GameUserSettings.ini");
    let riot_path = dir.join("RiotUserSettings.ini");

    let rand_hex: u32 = rand::thread_rng().gen();
    let id = format!(
        "bkp-{}-{:06x}",
        Utc::now().timestamp_millis(),
        rand_hex & 0xFFFFFF
    );
    let backup_folder = assert_path_inside(backups_dir, &backups_dir.join(&id))?;
    fs::create_dir_all(&backup_folder)
        .map_err(|e| format!("Failed creating backup folder: {}", e))?;
    enforce_owner_only_permissions(&backup_folder, true);

    let mut has_game = false;
    let mut has_riot = false;

    if let Ok(content) = safe_read_ini(config_root, &game_path) {
        let dest = backup_folder.join("GameUserSettings.ini");
        fs::write(&dest, content)
            .map_err(|e| format!("Failed backing up GameUserSettings.ini: {}", e))?;
        enforce_owner_only_permissions(&dest, false);
        has_game = true;
    }
    if let Ok(content) = safe_read_ini(config_root, &riot_path) {
        let dest = backup_folder.join("RiotUserSettings.ini");
        fs::write(&dest, content)
            .map_err(|e| format!("Failed backing up RiotUserSettings.ini: {}", e))?;
        enforce_owner_only_permissions(&dest, false);
        has_riot = true;
    }

    let meta = BackupEntry {
        id,
        folder_name: folder_name.to_string(),
        account_label: account_label.to_string(),
        created_at: Utc::now().to_rfc3339(),
        reason: reason.to_string(),
        has_game_user_settings: has_game,
        has_riot_user_settings: has_riot,
    };

    let meta_path = backup_folder.join("meta.json");
    let meta_json = serde_json::to_string_pretty(&meta)
        .map_err(|e| format!("Failed serializing backup metadata: {}", e))?;
    fs::write(&meta_path, meta_json)
        .map_err(|e| format!("Failed writing backup metadata: {}", e))?;
    enforce_owner_only_permissions(&meta_path, false);

    prune_old_backups(backups_dir);
    Ok(meta)
}

#[allow(dead_code)]
pub fn list_backups(backups_dir: &Path) -> Vec<BackupEntry> {
    let Ok(entries) = fs::read_dir(backups_dir) else {
        return Vec::new();
    };
    let mut backups = Vec::new();
    for entry in entries.flatten() {
        if !entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            continue;
        }
        let meta_path = entry.path().join("meta.json");
        if let Ok(raw) = fs::read_to_string(meta_path) {
            if let Ok(meta) = serde_json::from_str::<BackupEntry>(&raw) {
                backups.push(meta);
            }
        }
    }
    backups.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    backups
}

pub fn write_master_ini_to_account(
    config_root: &Path,
    folder_name: &str,
    raw_game: &str,
    raw_riot: &str,
) -> Result<(), String> {
    let dir = get_account_subdir(config_root, folder_name)?;

    if !raw_game.trim().is_empty() {
        atomic_write_ini(config_root, &dir.join("GameUserSettings.ini"), raw_game)?;
    }
    if !raw_riot.trim().is_empty() {
        atomic_write_ini(config_root, &dir.join("RiotUserSettings.ini"), raw_riot)?;
    }
    Ok(())
}

#[allow(dead_code)]
pub fn restore_account_backup(
    config_root: &Path,
    backups_dir: &Path,
    backup_id: &str,
) -> Result<BackupEntry, String> {
    validate_single_segment(backup_id)?;
    let backup_folder = assert_path_inside(backups_dir, &backups_dir.join(backup_id))?;
    let meta_path = backup_folder.join("meta.json");
    let raw_meta =
        fs::read_to_string(&meta_path).map_err(|_| format!("Backup {} not found.", backup_id))?;
    let meta: BackupEntry =
        serde_json::from_str(&raw_meta).map_err(|e| format!("Invalid backup metadata: {}", e))?;

    let dir = get_account_subdir(config_root, &meta.folder_name)?;
    let src_game = backup_folder.join("GameUserSettings.ini");
    let src_riot = backup_folder.join("RiotUserSettings.ini");

    if src_game.exists() {
        let content = safe_read_ini(backups_dir, &src_game)?;
        atomic_write_ini(config_root, &dir.join("GameUserSettings.ini"), &content)?;
    }
    if src_riot.exists() {
        let content = safe_read_ini(backups_dir, &src_riot)?;
        atomic_write_ini(config_root, &dir.join("RiotUserSettings.ini"), &content)?;
    }

    Ok(meta)
}

/// Creates a brand-new simulated secondary profile folder with default out-of-sync
/// settings and updates RiotLocalMachine.ini's LastKnownUser so users can verify
/// Rust's Auto-Apply watcher safely in Sandbox mode.
pub fn simulate_new_account_login(sandbox_config_root: &Path) -> Result<String, String> {
    let mut rng = rand::thread_rng();
    let p1: u32 = rng.gen();
    let p2: u16 = rng.gen();
    let p3: u16 = rng.gen();
    let p4: u16 = rng.gen();
    let p5a: u32 = rng.gen();
    let p5b: u16 = rng.gen();
    let puuid = format!(
        "{:08x}-{:04x}-4{:03x}-a{:03x}-{:08x}{:04x}",
        p1,
        p2,
        p3 & 0x0FFF,
        p4 & 0x0FFF,
        p5a,
        p5b
    );
    let folder_name = format!("{}-na", puuid);

    let dir = assert_path_inside(
        sandbox_config_root,
        &sandbox_config_root.join(&folder_name).join("WindowsClient"),
    )?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed creating new alt dir: {}", e))?;

    let fresh_defaults = ParsedLocalConfig {
        resolution_x: 1920,
        resolution_y: 1080,
        fullscreen_mode: 1,
        v_sync: true,
        material_quality: 2,
        texture_quality: 2,
        detail_quality: 2,
        ui_quality: 2,
        anti_aliasing: 3,
        anisotropic_filtering: 4,
        bloom: true,
        distortion: true,
        cast_shadows: true,
        vignette: true,
        limit_fps_always: false,
        max_fps_always: 144,
        ..ParsedLocalConfig::default()
    };

    fs::write(
        dir.join("GameUserSettings.ini"),
        build_game_user_settings_ini(&fresh_defaults),
    )
    .map_err(|e| format!("Failed writing simulated GameUserSettings.ini: {}", e))?;
    fs::write(
        dir.join("RiotUserSettings.ini"),
        build_riot_user_settings_ini(&fresh_defaults),
    )
    .map_err(|e| format!("Failed writing simulated RiotUserSettings.ini: {}", e))?;

    let global_dir = sandbox_config_root.join("WindowsClient");
    fs::create_dir_all(&global_dir).map_err(|e| format!("Failed creating global dir: {}", e))?;
    fs::write(
        global_dir.join("RiotLocalMachine.ini"),
        format!("[UserInfo]\r\nLastKnownUser={}\r\n", puuid),
    )
    .map_err(|e| format!("Failed updating RiotLocalMachine.ini: {}", e))?;

    Ok(folder_name)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn blocks_path_traversal_outside_allowlist() {
        let base = tempdir().unwrap();
        let bad = base.path().join("..").join("outside.ini");
        let err = assert_path_inside(base.path(), &bad).unwrap_err();
        assert!(err.contains("Security guard blocked"));
    }

    #[test]
    fn blocks_non_allowlisted_riot_sensitive_files() {
        assert!(assert_allowed_ini_filename(Path::new("lockfile"), false).is_err());
        assert!(
            assert_allowed_ini_filename(Path::new("RiotClientPrivateSettings.yaml"), false)
                .is_err()
        );
        assert!(assert_allowed_ini_filename(Path::new("RiotLocalMachine.ini"), true).is_err());
        assert!(assert_allowed_ini_filename(Path::new("RiotLocalMachine.ini"), false).is_ok());
        assert!(assert_allowed_ini_filename(Path::new("GameUserSettings.ini"), true).is_ok());
    }

    #[test]
    fn rejects_oversized_and_binary_ini_payloads() {
        let huge = "A".repeat(MAX_INI_BYTES + 1);
        assert!(validate_ini_content(&huge).is_err());

        let binary = "[Settings]\nfoo=\0bar";
        assert!(validate_ini_content(binary).is_err());
    }

    #[cfg(unix)]
    #[test]
    fn blocks_symlink_escape_inside_config_dir() {
        use std::os::unix::fs::symlink;

        let temp = tempdir().unwrap();
        let config_root = temp.path().join("Config");
        let outside_dir = temp.path().join("OutsideSecret");
        fs::create_dir_all(&config_root).unwrap();
        fs::create_dir_all(&outside_dir).unwrap();
        fs::write(outside_dir.join("GameUserSettings.ini"), "secret").unwrap();

        let evil_account = config_root.join("evil-account");
        fs::create_dir_all(&evil_account).unwrap();
        symlink(&outside_dir, evil_account.join("WindowsClient")).unwrap();

        // Scanner ignores symlinked folder completely
        let scanned = scan_config_directory(&config_root);
        assert!(scanned.is_empty());

        // Direct write attempt is explicitly rejected by symlink guard
        let err = write_master_ini_to_account(&config_root, "evil-account", "[x]\na=1", "")
            .unwrap_err();
        assert!(err.contains("symlink"));
    }

    #[test]
    fn sandbox_scan_backup_sync_and_rollback_end_to_end() {
        let temp = tempdir().unwrap();
        let config_root = temp.path().join("Saved").join("Config");
        let backups_dir = temp.path().join("backups");

        ensure_sandbox_demo(&config_root, true).unwrap();
        let scanned = scan_config_directory(&config_root);
        assert_eq!(scanned.len(), 3);

        let main = scanned
            .iter()
            .find(|a| a.folder_name == SANDBOX_MAIN_FOLDER)
            .unwrap();
        let alt1 = scanned
            .iter()
            .find(|a| a.folder_name == SANDBOX_ALT1_FOLDER)
            .unwrap();
        assert!(main.is_last_known_user);
        assert_ne!(main.parsed, alt1.parsed);

        let bkp = create_account_backup(
            &config_root,
            &backups_dir,
            SANDBOX_ALT1_FOLDER,
            "Alt 1",
            "Rust unit test",
        )
        .unwrap();
        assert_eq!(list_backups(&backups_dir).len(), 1);

        write_master_ini_to_account(
            &config_root,
            SANDBOX_ALT1_FOLDER,
            &main.raw_game_user_settings,
            &main.raw_riot_user_settings,
        )
        .unwrap();

        let after_sync = scan_config_directory(&config_root);
        let alt1_synced = after_sync
            .iter()
            .find(|a| a.folder_name == SANDBOX_ALT1_FOLDER)
            .unwrap();
        assert_eq!(main.parsed, alt1_synced.parsed);

        restore_account_backup(&config_root, &backups_dir, &bkp.id).unwrap();
        let after_rollback = scan_config_directory(&config_root);
        let alt1_restored = after_rollback
            .iter()
            .find(|a| a.folder_name == SANDBOX_ALT1_FOLDER)
            .unwrap();
        assert_eq!(alt1_restored.parsed, alt1.parsed);
    }
}
