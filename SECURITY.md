# Security & Privacy Architecture

ValVault is engineered to run **100% offline** with zero telemetry, zero network dependencies, and strict filesystem isolation.

## 1. Zero Network & Air-Gapped WebView
- **No HTTP/Network crates in Rust:** `src-tauri/Cargo.toml` contains zero networking, telemetry, analytics, or auto-updater crates (`tauri`, `serde`, `serde_json`, `chrono`, `rand` only).
- **Strict Offline Content Security Policy (`src-tauri/tauri.conf.json`):**
  - `default-src 'none'`
  - `connect-src ipc: http://ipc.localhost` (blocks all external HTTP, HTTPS, WebSocket, and beacon requests)
  - `object-src 'none'`, `frame-src 'none'`, `form-action 'none'`, `base-uri 'none'`
  - `withGlobalTauri: false`
- **Offline Bundled Fonts:** All typography (`Plus Jakarta Sans`, `JetBrains Mono`) is bundled locally — zero calls to Google Fonts or CDNs.

## 2. Zero Account Detail Leaks
- ValVault **never** asks for, reads, or stores Riot usernames, passwords, 2FA codes, auth cookies, or Riot Client `lockfile` tokens.
- The UI payload (`AppPayload`) strictly excludes Riot account PUUIDs, local user paths, and raw config text (verified by automated Rust unit tests in `src-tauri/src/lib.rs`).
- On Unix/macOS, ValVault enforces owner-only permissions (`0700` directories / `0600` files) on its local config store and automatic backups.

## 3. Strict Filesystem Boundaries & Anti-Tampering
- **Hardcoded Filename Allowlist (`src-tauri/src/valorant_fs.rs`):**
  - Read-only allowed: `GameUserSettings.ini`, `RiotUserSettings.ini`, `RiotLocalMachine.ini`.
  - Write allowed: `GameUserSettings.ini` and `RiotUserSettings.ini` only.
  - Sensitive Riot files (`lockfile`, `RiotClientPrivateSettings.yaml`, logs, crash dumps, executables) are explicitly blocked.
- **Path Traversal & Symlink/Junction Blocking:** Every read and write checks lexical containment, canonical path containment, and `symlink_metadata` on every path segment — rejecting symlink escapes out of `%LOCALAPPDATA%\VALORANT\Saved\Config`.
- **Payload Validation & Atomic Writes:** All `.ini` files are capped at `256 KB`, null-byte binary payloads are rejected, writes use temp-file + atomic rename, and backups are automatically capped to the latest 15 snapshots.
- **Process Safety Guard:** On Windows, queries `tasklist` (never opening a process handle to VALORANT or Vanguard) and refuses to write `.ini` files while `VALORANT-Win64-Shipping.exe` or `VALORANT.exe` is running.
