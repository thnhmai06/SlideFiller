/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: linux.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

#![cfg(target_os = "linux")]

use std::{fs, path::Path};

use slidefiller_desktop_lib::linux::install_entry;

#[test]
fn the_desktop_entry_follows_the_app_image() {
    let data = tempfile::tempdir().unwrap();
    let entry = data.path().join("applications/a.b.desktop");
    let line = |key: &str| {
        let text = fs::read_to_string(&entry).unwrap();
        let line = text.lines().find(|line| line.starts_with(key));
        line.unwrap().to_owned()
    };

    install_entry(
        data.path(),
        "a.b",
        Path::new("/home/u/My apps/100% $x.AppImage"),
    )
    .unwrap();
    assert_eq!(
        line("Comment="),
        "Comment=Make presentations in bulk from a template"
    );
    assert_eq!(
        line("Comment[vi]="),
        "Comment[vi]=Tự động tạo bài thuyết trình hàng loạt từ mẫu"
    );
    assert_eq!(
        line("Exec="),
        r#"Exec="/home/u/My apps/100%% \\$x.AppImage""#
    );
    assert_eq!(line("TryExec="), "TryExec=/home/u/My apps/100% $x.AppImage");
    assert!(
        data.path()
            .join("icons/hicolor/128x128/apps/a.b.png")
            .exists()
    );

    install_entry(data.path(), "a.b", Path::new("/opt/S.AppImage")).unwrap();
    assert_eq!(line("Exec="), r#"Exec="/opt/S.AppImage""#);
}
