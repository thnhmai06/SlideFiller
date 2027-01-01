/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: preferences.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
};

use serde_json::Value;

use crate::{files::blocking, folder};

/// What was saved in `file`, or `None` when there is nothing or it cannot be read.
pub fn load(file: &Path) -> Option<Value> {
    serde_json::from_slice(&fs::read(file).ok()?).ok()
}

/// Replaces what was saved in `file` whole, or leaves the old content.
pub fn save(file: &Path, content: &Value) -> std::io::Result<()> {
    if let Some(folder) = file.parent() {
        fs::create_dir_all(folder)?;
    }
    let temporary = file.with_extension("json.tmp");
    let mut written = fs::File::create(&temporary)?;
    written.write_all(content.to_string().as_bytes())?;
    // Without this a power loss can leave the renamed file empty.
    written.sync_all()?;
    drop(written);
    fs::rename(temporary, file)
}

fn preferences() -> PathBuf {
    folder::current().join("Settings/DesktopSettings.json")
}

fn draft() -> PathBuf {
    folder::current().join("Settings/Draft.json")
}

/// The saved preferences for the page.
#[tauri::command]
pub fn preferences_load() -> Option<Value> {
    load(&preferences())
}

/// Saves the preferences of the page. Not `async`, so that saves happen in the order they were asked for.
#[tauri::command]
pub fn preferences_save(preferences: Value) -> Result<(), String> {
    save(&self::preferences(), &preferences).map_err(|error| error.to_string())
}

/// The saved draft of New for the page.
#[tauri::command]
pub fn draft_load() -> Option<Value> {
    load(&draft())
}

/// Saves the draft of New. It is saved while the user types, so a slow drive must not hold up the window; the page asks
/// for one save at a time.
#[tauri::command]
pub async fn draft_save(draft: Value) -> Result<(), String> {
    blocking(move || save(&self::draft(), &draft).map_err(|error| error.to_string())).await?
}
