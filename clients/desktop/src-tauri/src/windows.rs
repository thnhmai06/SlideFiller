/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: windows.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

//! What Windows needs beyond Tauri: a name for the notifications.

use std::{fs, path::Path};

use windows_registry::{CURRENT_USER, Result};

/// Says who sends the notifications. Windows shows none of a program that it does not know, and a portable app has no
/// installer that would tell it.
pub fn register(identifier: &str, icon: &Path) -> Result<()> {
    if !icon.exists() {
        let _ = icon.parent().map(fs::create_dir_all);
        let _ = fs::write(icon, include_bytes!("../icons/128x128.png"));
    }
    let key = CURRENT_USER.create(format!(r"Software\Classes\AppUserModelId\{identifier}"))?;
    key.set_string("DisplayName", "SlideFiller")?;
    key.set_string("IconUri", icon.to_string_lossy())
}
