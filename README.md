<div align="center">

# VALVAULT

**100% offline, minimal Rust app for Windows 10 / 11 that keeps your VALORANT settings consistent across profiles, shared PCs, and game patches.**  
Auto-Apply Video/Graphics `.ini` · Pro Resolution Presets · Full A–Z Settings Sheet (Handedness, Sens/eDPI, All 32 Keybinds, Crosshair, Minimap, Audio) · `0%` FPS impact in-game · Zero network calls.

[![Direct Download Installer](https://img.shields.io/badge/Direct_Download-Windows_Installer_(.exe)-10b981?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/neofpsexe/valvault/releases/latest/download/ValVault-Setup-Windows.exe)
[![Direct Download Portable](https://img.shields.io/badge/Direct_Download-Windows_Portable_(.exe)-2563eb?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/neofpsexe/valvault/releases/latest/download/ValVault-Portable-Windows.exe)
[![All Releases](https://img.shields.io/badge/GitHub-All_Releases-18181b?style=for-the-badge&logo=github&logoColor=white)](https://github.com/neofpsexe/valvault/releases/latest)

[![Built with Rust](https://img.shields.io/badge/Rust-Native_Core-000000?style=flat-square&logo=rust&logoColor=white)](src-tauri/src/)
[![Windows 10 / 11](https://img.shields.io/badge/OS-Windows_10_%2F_11-0078d4?style=flat-square&logo=windows&logoColor=white)](#direct-download--how-to-run-windows-10--11)
[![100% Offline](https://img.shields.io/badge/Network-100%25_Offline-22c55e?style=flat-square)](SECURITY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-3b82f6?style=flat-square)](LICENSE)

[**Direct Download (Windows)**](#direct-download--how-to-run-windows-10--11) · [**How to Use**](#how-to-use-on-windows) · [**Pro Resolutions**](#pro-resolution-presets--custom-res) · [**A–Z Settings Sheet**](#a–z-settings-sheet) · [**Security**](#security--privacy-architecture) · [**Disclaimer**](#legal--fair-play-disclaimer)

</div>

---

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="docs/images/valvault-dark.png" alt="ValVault Sync & Pro Resolutions" width="100%" />
        <br /><sub><b>Sync Tab</b> — Save Current Settings, Auto-Apply &amp; Pro Resolutions</sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/images/valvault-az.png" alt="ValVault A–Z Settings Sheet" width="100%" />
        <br /><sub><b>A–Z Tab</b> — Handedness, Sens/eDPI, Crosshair, 32 Keybinds, Minimap &amp; Audio</sub>
      </td>
    </tr>
  </table>
</div>

---

## Direct Download & How to Run (Windows 10 / 11)

> **Do NOT click the green `Code → Download ZIP` button** — that downloads source code, not the `.exe` app.  
> Use one of the **Direct Download** links below (they download the ready-to-run Windows `.exe` immediately):

| Download | What It Does | Direct Link |
| --- | --- | --- |
| **Windows Installer** *(Recommended)* | Installs ValVault for your Windows user (no admin needed) and adds **Start Menu** + **Desktop** shortcuts | **[Download `ValVault-Setup-Windows.exe`](https://github.com/neofpsexe/valvault/releases/latest/download/ValVault-Setup-Windows.exe)** |
| **Windows Portable** *(Zero Install)* | Standalone `.exe` — put it anywhere (Desktop, USB, folder) and double-click to launch directly | **[Download `ValVault-Portable-Windows.exe`](https://github.com/neofpsexe/valvault/releases/latest/download/ValVault-Portable-Windows.exe)** |
| **All Release Files (`.msi` / versioned)** | View release notes, `.msi` installer, and previous versions | **[Open Latest Release](https://github.com/neofpsexe/valvault/releases/latest)** |

### Step-by-Step: How to Launch ValVault on Windows

1. **Download** either [`ValVault-Setup-Windows.exe`](https://github.com/neofpsexe/valvault/releases/latest/download/ValVault-Setup-Windows.exe) *(installer)* or [`ValVault-Portable-Windows.exe`](https://github.com/neofpsexe/valvault/releases/latest/download/ValVault-Portable-Windows.exe) *(no install)*.
2. **Double-click** the `.exe` file in your `Downloads` folder.
3. **If Windows SmartScreen pops up ("Windows protected your PC"):**
   - ValVault is a free open-source Rust app without a paid EV code-signing certificate, so Windows shows SmartScreen on first run.
   - Click **`More info`** → click **`Run anyway`**. *(Or verify the code yourself and [build from source on Windows](#build-from-source-windows).)*
4. **Where to find & reopen ValVault anytime:**
   - **Start Menu:** Press the **`Windows`** key, type **`ValVault`**, and press **`Enter`**.
   - **Desktop:** Double-click the **ValVault** shortcut (if installed with `ValVault-Setup-Windows.exe`).
   - **System Tray:** If you clicked the minimize-to-tray icon in the top-right corner, click the **`^`** arrow next to your Windows clock (bottom-right taskbar) and click the **ValVault** icon to bring it back.

*(Requires Windows 10 or Windows 11 64-bit with built-in WebView2.)*

---

## How to Use on Windows

### 1. Auto-Sync Video, Graphics & Resolution (`Sync` Tab)
1. **Open VALORANT** on your main profile and make sure your display/video/FPS settings are how you like them.
2. **Open ValVault** and click **`Save Current Settings`**.
   - ValVault reads `%LOCALAPPDATA%\VALORANT\Saved\Config\<active>\WindowsClient\GameUserSettings.ini` and `RiotUserSettings.ini` (read-only — works even while VALORANT is running) and turns **`Auto-Apply`** **ON**.
3. **Minimize to Tray** (optional) — runs in the background at `<0.05%` idle CPU.
4. **Switch profiles or update VALORANT** — while VALORANT is open, Rust enters **Game-Mode Sleep (`0%` FPS impact, zero disk writes)**. The moment VALORANT closes, ValVault automatically backs up any mismatched local profile folder and mirrors your saved `.ini` files.

### 2. Save Your Complete A–Z Settings (`A–Z` Tab)
1. Click **`A–Z`** in the top bar.
2. Set your **Handedness (`Right-Handed | Left-Handed`)**, **Mouse DPI & Sensitivity** (auto-calculates **eDPI** and **cm/360°** with 1-click Copy), **Crosshair Code (`0;P;...`)**, **General & Controls** (Walk/Crouch Hold vs Toggle, Enemy Highlight, Auto-Equip), **all 32 Keyboard & Mouse Keybinds** (click any keycap and press a key, mouse button, or scroll wheel), **Minimap**, and **Audio/HRTF**.
3. Click **`Save A–Z`** to store everything offline on your PC.
4. Use the **Pin** button in the top bar to float ValVault on top of your screen, or click **`Copy All`** to copy your full A–Z sheet to your clipboard.

---

## Pro Resolution Presets & Custom Res

Apply any popular VALORANT pro resolution in 1 click or enter any custom **`Width × Height`** (`640–7680 × 480–4320`) with **`Fill`** (`bShouldLetterbox=False`) or **`Letterbox`** (`bShouldLetterbox=True`):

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
- **GPU Tip for `Fill` (non-16:9):** In **NVIDIA Control Panel** (*Adjust desktop size and position*) or **AMD Software**, set scaling mode to **Full-screen / Full panel** performed on the **GPU**. *(VALORANT locks 3D HFOV at 103°; Fill stretches HUD/UI cleanly without modifying game memory or drivers.)*

---

## A–Z Settings Sheet

Why are Video/Resolution settings auto-synced while Handedness, Sensitivity, Keybinds, Crosshair, Minimap, and Audio live in the `A–Z` tab?

- **Auto-Synced Locally (`.ini` files):** Video, Resolution, Fill/Letterbox, Display Mode, VSync, Graphics Quality, Anti-Aliasing, Anisotropic Filtering, Multithreaded Rendering, Shadows, and FPS Caps are stored by VALORANT locally in `GameUserSettings.ini` and `RiotUserSettings.ini` — ValVault syncs these automatically while the game is closed.
- **Saved Offline in `A–Z` Tab (Zero Ban Risk):** First-Person Handedness (`Right`/`Left`), Mouse Sensitivity, Keybinds, Crosshair Code, Minimap, and Audio are stored on **Riot's cloud servers** (`Ares.PlayerSettings`), *not* in local `.ini` files. ValVault **refuses** to read Riot's private `lockfile`, call undocumented Riot APIs, hook game memory, inject overlays, or send macros — keeping your account 100% safe.

---

## Security & Privacy Architecture

Full threat model in [`SECURITY.md`](SECURITY.md):

| Protection | Implementation |
| --- | --- |
| **Zero Network / Air-Gapped** | Zero HTTP, analytics, telemetry, or updater crates in [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml). All fonts bundled offline. |
| **Strict Offline CSP** | [`tauri.conf.json`](src-tauri/tauri.conf.json) enforces `default-src 'none'`, `connect-src ipc: http://ipc.localhost`, `object-src 'none'`, `frame-src 'none'`, and `withGlobalTauri: false`. |
| **Zero Account / PUUID Leaks** | Never asks for or reads Riot logins, passwords, 2FA codes, cookies, or `lockfile` tokens. Automated Rust tests verify `AppPayload` never exposes PUUIDs, Windows paths, or raw `.ini` dumps. |
| **Hardcoded File Allowlist** | Reads only `GameUserSettings.ini`, `RiotUserSettings.ini`, and `RiotLocalMachine.ini`; writes only `GameUserSettings.ini` and `RiotUserSettings.ini`. |
| **Symlink & Traversal Guard** | Canonical containment + `symlink_metadata` check on every path segment blocks `..` traversal and symlink/junction escapes outside `Saved\Config`. |
| **Payload & Backup Guards** | `256 KB` max `.ini` cap, null-byte binary rejection, atomic temp-file writes, and automatic backup pruning (latest 15). |
| **Process Safety Guard** | Uses non-invasive Windows `tasklist` (never opens a game handle) and blocks all `.ini` writes while `VALORANT-Win64-Shipping.exe` or `VALORANT.exe` is running. |

---

## Build from Source (Windows)

### Prerequisites
- Windows 10 / 11 (64-bit)
- [Rust](https://rustup.rs/) (stable MSVC toolchain)
- [Node.js](https://nodejs.org/) (v18+)
- [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Desktop development with C++)

```powershell
git clone https://github.com/neofpsexe/valvault.git
cd valvault
npm install
npm run test:all   # 12 Rust security/engine tests + 7 Vitest tests
npm run dev        # Run desktop app locally
npm run build      # Build Windows NSIS (.exe) & MSI (.msi) installers
```

---

## Legal & Fair-Play Disclaimer

ValVault isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties (including VALORANT), are trademarks or registered trademarks of Riot Games, Inc.

ValVault is built for personal local configuration backup, patch-reset protection, and shared-PC / multi-profile display consistency. It does **not** encourage, endorse, or facilitate abusive smurfing, rank manipulation/deranking, boosting, or account sharing/buying — all of which violate Riot Games' Terms of Service and Community Pact. As with any unofficial third-party utility, use is at your own discretion.
