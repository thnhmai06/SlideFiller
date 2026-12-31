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

#![cfg(windows)]

use slidefiller_desktop_lib::windows::register;
use windows_registry::CURRENT_USER;

#[test]
fn the_sender_of_notifications_has_a_name_and_an_icon() {
    let folder = tempfile::tempdir().unwrap();
    let icon = folder.path().join("app").join("icon.png");
    let id = format!("slidefiller.test.{}", std::process::id());

    register(&id, &icon).unwrap();

    let path = format!(r"Software\Classes\AppUserModelId\{id}");
    let key = CURRENT_USER.open(&path).unwrap();
    assert_eq!(key.get_string("DisplayName").unwrap(), "SlideFiller");
    assert_eq!(key.get_string("IconUri").unwrap(), icon.to_string_lossy());
    assert!(icon.exists());
    CURRENT_USER.remove_tree(&path).unwrap();
}
