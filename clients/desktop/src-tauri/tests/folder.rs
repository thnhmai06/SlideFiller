/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: folder.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

use std::{fs, path::Path};

use slidefiller_desktop_lib::folder::{beside, user_folder};

#[test]
fn user_folder_with_an_override_is_the_override() {
    let place = tempfile::tempdir().unwrap();
    let package = place.path().join("SlideFiller");

    let folder = user_folder(
        Some("/elsewhere".into()),
        Some(package.clone()),
        Some("/data".into()),
    );

    assert_eq!(folder, Ok("/elsewhere".into()));
    assert!(!beside(&package).exists());
}

#[test]
fn user_folder_of_a_build_without_a_package_is_inside_the_local_data_folder() {
    for unset in [None, Some("".into())] {
        let folder = user_folder(unset, None, Some("/data".into()));

        assert_eq!(folder, Ok(Path::new("/data").join("SlideFiller")));
    }
}

#[test]
fn user_folder_of_a_package_is_made_outside_what_an_update_replaces() {
    let place = tempfile::tempdir().unwrap();
    let package = place.path().join("SlideFiller.package");

    let folder = user_folder(None, Some(package.clone()), Some("/data".into())).unwrap();

    let expected = if cfg!(windows) {
        package.join("Data")
    } else {
        place.path().join("SlideFiller-Data")
    };
    assert_eq!(folder, expected);
    assert_eq!(fs::read_dir(&folder).unwrap().count(), 0);
    #[cfg(unix)]
    {
        let mode =
            std::os::unix::fs::PermissionsExt::mode(&fs::metadata(&folder).unwrap().permissions());
        assert_eq!(mode & 0o777, 0o700);
    }
}

#[test]
fn user_folder_of_a_package_that_cannot_be_written_beside_is_refused() {
    let place = tempfile::tempdir().unwrap();
    let package = place.path().join("SlideFiller.package");
    // A file where the folder goes.
    let expected = beside(&package);
    fs::create_dir_all(expected.parent().unwrap()).unwrap();
    fs::write(&expected, []).unwrap();

    let folder = user_folder(None, Some(package), Some("/data".into()));

    assert_eq!(folder, Err(expected));
}

#[cfg(unix)]
#[test]
fn user_folder_of_a_package_that_others_can_open_is_closed() {
    use std::os::unix::fs::PermissionsExt;

    let place = tempfile::tempdir().unwrap();
    let package = place.path().join("SlideFiller.package");
    fs::create_dir(beside(&package)).unwrap();
    fs::set_permissions(beside(&package), fs::Permissions::from_mode(0o777)).unwrap();

    let folder = user_folder(None, Some(package.clone()), Some("/data".into())).unwrap();

    assert_eq!(folder, beside(&package));
    assert_eq!(
        fs::metadata(folder).unwrap().permissions().mode() & 0o777,
        0o700
    );
}

#[cfg(unix)]
#[test]
fn user_folder_of_a_package_that_belongs_to_another_user_is_refused() {
    let place = tempfile::tempdir().unwrap();
    let package = place.path().join("SlideFiller.package");
    // Anyone can write in `/tmp`, but it belongs to root.
    if rustix::process::geteuid().is_root() {
        return;
    }
    std::os::unix::fs::symlink("/tmp", beside(&package)).unwrap();

    let folder = user_folder(None, Some(package.clone()), Some("/data".into()));

    assert_eq!(folder, Err(beside(&package)));
}
