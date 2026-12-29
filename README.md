<div align="center">

# VALVAULT

**100% offline, minimal Rust utility that keeps your local VALORANT video, graphics & resolution `.ini` settings consistent across profiles, shared PCs, and game patches.**  
Save Current Settings · Auto-Apply · Pro Resolution Presets · `0%` FPS impact in-game · Zero network calls.

[![Download Latest Release](https://img.shields.io/badge/Download-Latest_Release_(Windows_.exe)-10b981?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/neofpsexe/valvault/releases/latest)
[![Built with Rust](https://img.shields.io/badge/Rust-Native_Core-000000?style=for-the-badge&logo=rust&logoColor=white)](src-tauri/src/)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-18181b?style=for-the-badge&logo=tauri&logoColor=white)](src-tauri/tauri.conf.json)
[![100% Offline](https://img.shields.io/badge/Network-100%25_Offline-22c55e?style=for-the-badge)](SECURITY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-3b82f6?style=for-the-badge)](LICENSE)

[**Download & Launch**](#download--launch) · [**How to Use**](#how-to-use) · [**Pro Resolutions**](#pro-resolution-presets--custom-res) · [**Security**](#security--privacy-architecture) · [**Build from Source**](#build-from-source) · [**Disclaimer**](#legal--fair-play-disclaimer)

</div>

---

<div align="center">
  <img src="docs/images/valvault-dark.png" alt="ValVault Minimal Stage0-Style UI with Pro Resolution Presets" width="85%" />
  <p><em>ValVault's single-screen matte interface (Obsidian Dark &amp; Graybox Light) — Save Current Settings, Auto-Apply, and Pro Resolution Presets.</em></p>
</div>

---

## Download & Launch

> **Important:** Do **not** click the green `Code → Download ZIP` button — that downloads raw source code, not the runnable app.  
> Always download the ready-to-run app from the **[Releases page](https://github.com/neofpsexe/valvault/releases/latest)** under **Assets**.

### Windows 10 / 11 (For VALORANT)

Go to **[Releases → Latest](https://github.com/neofpsexe/valvault/releases/latest)**, scroll down to **Assets**, and pick **either** file:

| File | Best For | Size |
| --- | --- | --- |
| **`ValVault_*_x64-setup.exe`** *(Recommended)* | Standard Windows installer — creates Start Menu & Desktop shortcuts (no admin needed) | ~2.3 MB |
| **`ValVault_*_x64-portable.exe`** | Zero-install standalone `.exe` — just double-click to launch directly | ~5 MB |
| **`ValVault_*_x64_en-US.msi`** | Standard Windows MSI installer | ~3.3 MB |

**How to run & find ValVault on Windows:**
1. Double-click the downloaded `.exe`.
2. **If Windows SmartScreen pops up ("Windows protected your PC"):**  
   Because ValVault is a free open-source build without a paid EV code-signing certificate, Windows may show a warning on first launch. Click **`More info`** → **`Run anyway`** (or [build from source](#build-from-source) yourself to verify).
3. **Where to launch it anytime:**
   - Press the **`Windows`** key, type **`ValVault`**, and hit Enter (or use the Desktop shortcut if installed via `setup.exe`).
   - If you minimized ValVault to the **System Tray**, click the small **`^` arrow** near the bottom-right clock and click the **ValVault** icon to bring the window back.

### macOS (Apple Silicon — Sandbox Demo Mode)

*(VALORANT PC only runs on Windows, so macOS launches ValVault in built-in **Sandbox Mode** with realistic mock `.ini` folders so you can preview and test everything safely.)*

1. Go to **[Releases → Latest](https://github.com/neofpsexe/valvault/releases/latest)** → **Assets** → download **`ValVault_*_aarch64.dmg`**.
2. Open the `.dmg` and drag **`ValVault.app`** into your **Applications** folder.
3. **First launch on macOS (unsigned open-source build):**  
   If macOS says *"ValVault cannot be opened because the developer cannot be verified"* or *"is damaged"*, either:
   - Right-click `ValVault.app` in Applications → **Open** → **Open** (or go to *System Settings → Privacy & Security → Open Anyway*), **or**
   - Clear the macOS download quarantine flag in Terminal:
     ```bash
     xattr -cr /Applications/ValVault.app && open /Applications/ValVault.app
     ```
4. Anytime after that, press **`Cmd + Space`**, type **`ValVault`**, and hit Enter.

---

## How to Use

1. **Launch VALORANT** on your primary profile and configure your video/display/FPS settings.
2. **Open ValVault** and click **`Save Current Settings`**.
   - Reads your active profile's `GameUserSettings.ini` & `RiotUserSettings.ini` safely (strictly read-only — works even while VALORANT is open) and switches **`Auto-Apply`** to **ON**.
3. **Minimize to Tray** (optional) — click the minimize-to-tray icon in the top-right corner so ValVault runs silently in the background at `<0.05%` CPU.
4. **Switch profiles or install a patch** — while VALORANT runs, Rust enters **Game-Mode Sleep (`0%` FPS impact)**. The moment VALORANT closes, Rust automatically backs up any out-of-sync local profile folder and atomically mirrors your saved `.ini` files.

---

## Pro Resolution Presets & Custom Res

Pick any popular VALORANT pro resolution in 1 click or enter any custom **`Width × Height`** (`640–7680 × 480–4320`) with **`Fill`** (`bShouldLetterbox=False`) or **`Letterbox`** (`bShouldLetterbox=True`):

| Preset | Aspect | Pro Usage |
| --- | --- | --- |
| **`1920 × 1080`** | `16:9 Native` | ~68% of pros (*TenZ, aspas, Chronicle*) |
| **`1280 × 960`** | `4:3 Fill` | ~20% of pros (*nAts, Jinggg*) |
| **`1440 × 1080`** | `4:3 HD` | ~5% of pros (crisp 4:3 clarity) |
| **`1280 × 1024`** | `5:4 Fill` | ~3% of pros (legacy 5:4) |
| **`1680 × 1050`** | `16:10` | Widescreen stretch |
| **`1024 × 768`** | `4:3 FPS` | Low-spec FPS boost |
| **Custom `W × H`** | Any | Custom dimensions patched safely in-place |

- Patches **only** `ResolutionSizeX/Y`, `LastUserConfirmedResolutionSizeX/Y`, and `bShouldLetterbox` / `bLastConfirmedShouldLetterbox` inside `GameUserSettings.ini` — preserving all other Unreal Engine keys, monitor IDs, and scalability groups.
- **GPU Tip for `Fill` (non-16:9):** In **NVIDIA Control Panel** (*Adjust desktop size and position*) or **AMD Software**, set scaling mode to **Full-screen / Full panel** performed on the **GPU**. *(Note: VALORANT locks 3D HFOV at 103°; Fill stretches HUD/UI cleanly without modifying game memory or drivers.)*

---

## What ValVault Syncs vs. Does NOT Touch

- **Synced automatically (local plain-text `.ini` only):**
  - `GameUserSettings.ini`: Resolution, Display Mode (Fullscreen / Borderless / Windowed), VSync, Letterbox/Fill, Scalability Groups.
  - `RiotUserSettings.ini`: Material/Texture/Detail/UI Quality, Anti-Aliasing, Anisotropic Filtering, Multithreaded Rendering, Bloom, Distortion, Shadows, Vignette, and FPS Caps.
- **Intentionally NOT touched (Riot cloud settings):**
  - Mouse sensitivity, keybinds, audio levels, and crosshairs live on Riot's cloud servers (`Ares.PlayerSettings`), *not* in local `.ini` files. ValVault **refuses** to read Riot's private `lockfile`, call undocumented Riot APIs, hook game memory, inject overlays, or send macros — keeping accounts safe.

---

## Security & Privacy Architecture

Full threat model in [`SECURITY.md`](SECURITY.md):

| Protection | Implementation |
| --- | --- |
| **Zero Network / Air-Gapped** | Zero HTTP, analytics, telemetry, or updater crates in [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml). All fonts bundled offline. |
| **Strict Offline CSP** | [`tauri.conf.json`](src-tauri/tauri.conf.json) enforces `default-src 'none'`, `connect-src ipc: http://ipc.localhost`, `object-src 'none'`, `frame-src 'none'`, and `withGlobalTauri: false`. |
| **Zero Account / PUUID Leaks** | Never asks for or reads Riot logins, passwords, 2FA codes, cookies, or `lockfile` tokens. Automated Rust tests verify `AppPayload` never exposes PUUIDs, local paths, or raw `.ini` dumps. |
| **Hardcoded File Allowlist** | Reads only `GameUserSettings.ini`, `RiotUserSettings.ini`, and `RiotLocalMachine.ini`; writes only `GameUserSettings.ini` and `RiotUserSettings.ini`. |
| **Symlink & Traversal Guard** | Canonical containment + `symlink_metadata` check on every path segment blocks `..` traversal and symlink/junction escapes outside `Saved/Config`. |
| **Payload & Backup Guards** | `256 KB` max `.ini` cap, null-byte binary rejection, atomic temp-file writes, owner-only (`0600`/`0700`) permissions, and automatic backup pruning (latest 15). |
| **Process Safety Guard** | Uses non-invasive OS `tasklist` (never opens a game handle) and blocks all `.ini` writes while `VALORANT-Win64-Shipping.exe` or `VALORANT.exe` is running. |

---

## Build from Source

### Prerequisites
- [Rust](https://rustup.rs/) (stable toolchain)
- [Node.js](https://nodejs.org/) (v18+)
- Windows: [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) & WebView2 (built into Windows 10/11)

```bash
git clone https://github.com/neofpsexe/valvault.git
cd valvault
npm install
npm run test:all   # 11 Rust security/engine tests + 3 Vitest tests
npm run dev        # Run desktop app in dev mode
npm run build      # Build native Windows (.exe/.msi) or macOS (.app/.dmg) installer
```

---

## Legal & Fair-Play Disclaimer

ValVault isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties (including VALORANT), are trademarks or registered trademarks of Riot Games, Inc.

ValVault is built for personal local configuration backup, patch-reset protection, and shared-PC / multi-profile display consistency. It does **not** encourage, endorse, or facilitate abusive smurfing, rank manipulation/deranking, boosting, or account sharing/buying — all of which violate Riot Games' Terms of Service and Community Pact. As with any unofficial third-party utility, use is at your own discretion.
