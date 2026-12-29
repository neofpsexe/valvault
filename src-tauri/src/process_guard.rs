#[derive(Debug, Clone)]
pub struct GameProcessCheck {
    pub running: bool,
    pub simulated: bool,
}

/// 100% non-invasive check to verify VALORANT is closed before writing any local .ini files.
/// On Windows, queries standard `tasklist` without opening a handle to VALORANT or Vanguard.
pub fn check_valorant_process(simulated_running: bool) -> GameProcessCheck {
    if simulated_running {
        return GameProcessCheck {
            running: true,
            simulated: true,
        };
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        use std::process::Command;

        const CREATE_NO_WINDOW: u32 = 0x08000000;
        for exe in ["VALORANT-Win64-Shipping.exe", "VALORANT.exe"] {
            if let Ok(out) = Command::new("tasklist")
                .args(["/FI", &format!("IMAGENAME eq {}", exe), "/NH"])
                .creation_flags(CREATE_NO_WINDOW)
                .output()
            {
                let stdout = String::from_utf8_lossy(&out.stdout).to_ascii_lowercase();
                if stdout.contains(&exe.to_ascii_lowercase()) {
                    return GameProcessCheck {
                        running: true,
                        simulated: false,
                    };
                }
            }
        }
    }

    GameProcessCheck {
        running: false,
        simulated: false,
    }
}
