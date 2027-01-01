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

use std::fs;

use serde_json::json;
use slidefiller_desktop_lib::preferences;

const FILE: &str = "Settings/DesktopSettings.json";

#[test]
fn load_without_a_file_is_none() {
    let folder = tempfile::tempdir().unwrap();

    assert_eq!(preferences::load(&folder.path().join(FILE)), None);
}

#[test]
fn load_of_a_corrupt_file_is_none() {
    let folder = tempfile::tempdir().unwrap();
    let settings = folder.path().join("Settings");
    fs::create_dir(&settings).unwrap();
    fs::write(settings.join("DesktopSettings.json"), "{ \"theme\": ").unwrap();

    assert_eq!(preferences::load(&folder.path().join(FILE)), None);
}

#[test]
fn save_then_load_gives_what_was_saved_and_leaves_the_daemon_settings_alone() {
    let folder = tempfile::tempdir().unwrap();
    let settings = folder.path().join("Settings");
    fs::create_dir(&settings).unwrap();
    fs::write(settings.join("UserSettings.json"), "daemon's").unwrap();

    preferences::save(&folder.path().join(FILE), &json!({ "theme": "tối" })).unwrap();
    preferences::save(&folder.path().join(FILE), &json!({ "theme": "sáng" })).unwrap();

    assert_eq!(
        preferences::load(&folder.path().join(FILE)),
        Some(json!({ "theme": "sáng" }))
    );
    assert_eq!(
        fs::read_to_string(settings.join("UserSettings.json")).unwrap(),
        "daemon's"
    );
    assert_eq!(fs::read_dir(settings).unwrap().count(), 2);
}

#[test]
fn save_that_fails_leaves_the_old_file() {
    let folder = tempfile::tempdir().unwrap();
    preferences::save(&folder.path().join(FILE), &json!({ "theme": "dark" })).unwrap();
    // A folder where the temporary file goes makes the write fail.
    fs::create_dir(folder.path().join("Settings/DesktopSettings.json.tmp")).unwrap();

    let saved = preferences::save(&folder.path().join(FILE), &json!({ "theme": "light" }));

    assert!(saved.is_err());
    assert_eq!(
        preferences::load(&folder.path().join(FILE)),
        Some(json!({ "theme": "dark" }))
    );
}
