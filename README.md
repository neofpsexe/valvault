<div align="center">

# VALVAULT

**100% offline, minimal Rust utility that keeps your local VALORANT video & graphics `.ini` settings consistent across profiles, shared PCs, and game patches.**  
Two controls (`Save Current Settings` + `Auto-Apply`) · `0%` FPS impact in-game · Zero network calls · Zero account leaks.

[![Download Windows .exe](https://img.shields.io/badge/Download-Windows_.exe-10b981?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/neofpsexe/valvault/releases/latest)
[![Built with Rust](https://img.shields.io/badge/Rust-Native_Core-000000?style=for-the-badge&logo=rust&logoColor=white)](src-tauri/src/)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-18181b?style=for-the-badge&logo=tauri&logoColor=white)](src-tauri/tauri.conf.json)
[![100% Offline](https://img.shields.io/badge/Network-100%25_Offline-22c55e?style=for-the-badge)](SECURITY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-3b82f6?style=for-the-badge)](LICENSE)

[**How It Works**](#how-it-works) · [**How to Use**](#how-to-use) · [**Security & Offline Guarantees**](#security--privacy-architecture) · [**Build from Source**](#build-from-source) · [**Disclaimer**](#legal--fair-play-disclaimer)

</div>

---

<div align="center">
  <img src="docs/images/valvault-dark.png" alt="ValVault Minimal Stage0-Style UI" width="85%" />
  <p><em>ValVault's single-screen matte interface (Obsidian Dark &amp; Graybox Light) — no tabs, no clutter, no bloat.</em></p>
</div>

---

## Why ValVault?

VALORANT creates a separate local configuration directory for every account folder under `%LOCALAPPDATA%\VALORANT\Saved\Config\<Account-ID>\WindowsClient\`.

If you share a gaming PC, switch between regional/secondary accounts, or run into Riot patch config resets, local video settings (`GameUserSettings.ini` & `RiotUserSettings.ini`) constantly drift out of sync — silently flipping **VSync On**, reverting **Fullscreen → Windowed Fullscreen**, or resetting resolution & FPS caps.

**ValVault** solves this with zero friction and zero PC performance cost:
- **Two controls only:** Click **Save Current Settings**, leave **Auto-Apply** ON, and minimize to the System Tray.
- **Built in Rust (`~10.5 MB` total):** Tiny footprint, `<0.05%` idle CPU, and **Game-Mode Sleep (`0%` FPS impact)** while VALORANT is running.
- **100% offline & ToS-conscious:** Only copies plain-text local `.ini` files when VALORANT is closed — never touches game memory, Vanguard, overlays, macros, Riot's `lockfile`, or login credentials.

---

## How It Works

### What Gets Synced Automatically (Local `.ini` Files)
ValVault reads and mirrors **only** VALORANT's two plain-text local graphics configuration files:
- **`GameUserSettings.ini`** — Resolution (`ResolutionSizeX/Y`), Display Mode (Fullscreen / Windowed Fullscreen / Windowed), VSync, Letterbox / Aspect Ratio method, Scalability Groups.
- **`RiotUserSettings.ini`** — Material/Texture/Detail/UI Quality, Anti-Aliasing, Anisotropic Filtering, Multithreaded Rendering, Bloom, Distortion, Shadows, Vignette, and FPS Caps (Always / Menus / Background / Battery).

### What ValVault Intentionally Does NOT Touch (Riot Cloud Settings)
Mouse sensitivity, keybinds, audio levels, and crosshairs are stored server-side on Riot's cloud (`Ares.PlayerSettings`), *not* in local `.ini` files. Syncing them automatically requires reading Riot's private `lockfile` or calling undocumented Riot endpoints — which violates Riot's third-party app policy.

**ValVault refuses to touch private Riot APIs, lockfiles, or game memory** so players never put their hardware or accounts at risk.

### Zero-FPS-Impact Execution Flow
1. **Capture (Read-Only):** Clicking **Save Current Settings** reads your active/last-used profile's local `.ini` files (reads `LastKnownUser` from `RiotLocalMachine.ini`). Because reading plain `.ini` files never touches game memory, this is safe even while VALORANT is open.
2. **Game-Mode Sleep:** Whenever `VALORANT-Win64-Shipping.exe` or `VALORANT.exe` is detected running (via standard OS `tasklist` — never opening a game process handle), the Rust background watcher sleeps completely and **blocks all file writes** so FPS and Vanguard are untouched.
3. **Automatic Safe Apply:** The moment VALORANT closes and another local profile folder has mismatched `.ini` settings (or a new profile folder is initialized), Rust:
   - Creates an automatic timestamped backup of that folder's previous `.ini` files (auto-pruned to the latest 15 snapshots).
   - Atomically writes your saved `GameUserSettings.ini` and `RiotUserSettings.ini` (temp file + rename so files can never be left half-written).

---

## How to Use

1. **Launch VALORANT** on your main profile and dial in your video/display/FPS settings.
2. **Open ValVault** and click **`Save Current Settings`**.
   - Your local video config is saved and **`Auto-Apply`** switches **ON** automatically.
3. **Minimize to Tray** (optional) — click the tray icon in the top-right corner so ValVault runs silently in the background.
4. **Switch profiles or update the game** — whenever VALORANT closes, ValVault automatically mirrors your saved `.ini` files to any out-of-sync local profile folder.

*(On macOS or in browser preview mode, ValVault runs in **Sandbox Mode** with realistic mock `.ini` folders on disk and a bottom test strip — `Game: Closed/Open`, `Switch Account`, `Reset` — so you can test the entire flow safely before building for Windows. On Windows, it automatically targets `%LOCALAPPDATA%\VALORANT\Saved\Config`.)*

---

## Security & Privacy Architecture

ValVault is engineered so any player or security researcher can audit the entire codebase in minutes. Full details in [`SECURITY.md`](SECURITY.md):

| Protection | Implementation |
| --- | --- |
| **Zero Network / Air-Gapped** | Zero HTTP, analytics, telemetry, or updater crates in [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml). All fonts are bundled locally. |
| **Strict Offline CSP** | [`tauri.conf.json`](src-tauri/tauri.conf.json) enforces `default-src 'none'`, `connect-src ipc: http://ipc.localhost`, `object-src 'none'`, `frame-src 'none'`, and `withGlobalTauri: false`. |
| **Zero Account / PUUID Leaks** | Never asks for or reads Riot logins, passwords, 2FA codes, cookies, or `lockfile` tokens. Verified by automated Rust tests that `AppPayload` never exposes PUUIDs, local paths, or raw `.ini` dumps. |
| **Hardcoded File Allowlist** | Reads only `GameUserSettings.ini`, `RiotUserSettings.ini`, and `RiotLocalMachine.ini`; writes only `GameUserSettings.ini` and `RiotUserSettings.ini`. Blocks `lockfile`, `.yaml`, logs, crash dumps, and binaries. |
| **Symlink & Traversal Guard** | Canonical containment + `symlink_metadata` check on every path segment blocks `..` traversal and symlink/junction escapes outside `Saved/Config`. |
| **Payload & Permission Guards** | `256 KB` max `.ini` cap, null-byte binary rejection, atomic temp-file writes, and owner-only (`0600`/`0700`) storage permissions on Unix. |
| **Process Safety Guard** | Refuses all `.ini` writes while `VALORANT-Win64-Shipping.exe` or `VALORANT.exe` is running. |

---

## Build from Source

### Prerequisites
- [Rust](https://rustup.rs/) (stable toolchain)
- [Node.js](https://nodejs.org/) (v18+)
- On Windows: [Microsoft Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) & WebView2 (pre-installed on Windows 10/11)

### Commands
```bash
# 1. Install frontend & Tauri CLI dependencies
npm install

# 2. Run all automated tests (10 Rust security/engine tests + 3 Vitest tests)
npm run test:all

# 3. Run in live development mode
npm run dev

# 4. Build native release installer
#    Windows -> src-tauri/target/release/bundle/nsis/*.exe & msi/*.msi
#    macOS   -> src-tauri/target/release/bundle/macos/ValVault.app
npm run build
```

### Project Structure
```text
valvault/
├── src-tauri/
│   ├── tauri.conf.json          # Compact 460×470 window & strict offline CSP
│   ├── Cargo.toml               # Minimal zero-network Rust dependencies
│   └── src/
│       ├── lib.rs               # Tauri v2 commands, System Tray & zero-leak tests
│       ├── auto_watcher.rs      # Lightweight Rust background thread + Game-Mode Sleep
│       ├── valorant_fs.rs       # Allowlisted .ini I/O, symlink guard, atomic backups
│       ├── ini_engine.rs        # GameUserSettings / RiotUserSettings parser
│       ├── process_guard.rs     # Non-invasive Windows tasklist check
│       └── vault_store.rs       # Owner-only atomic JSON state persistence
├── src/
│   ├── App.tsx                  # Minimal single-screen Stage0-style UI
│   ├── hooks/useValVault.ts     # Tauri IPC + live background event listener
│   └── shared/                  # TypeScript types, Tauri bridge & Sandbox preview
├── SECURITY.md                  # Security & privacy threat model
└── README.md
```

---

## Legal & Fair-Play Disclaimer

ValVault isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties (including VALORANT), are trademarks or registered trademarks of Riot Games, Inc.

ValVault is built for personal local configuration backup, patch-reset protection, and shared-PC / multi-profile display consistency. It does **not** encourage, endorse, or facilitate abusive smurfing, rank manipulation/deranking, boosting, or account sharing/buying — all of which violate Riot Games' Terms of Service and Community Pact. As with any unofficial third-party utility, use is at your own discretion.
