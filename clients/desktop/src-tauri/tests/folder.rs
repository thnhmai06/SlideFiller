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

    assert_eq!(folder, Path::new("/elsewhere"));
    assert!(!beside(&package).exists());
}

#[test]
fn user_folder_of_a_build_without_a_package_is_inside_the_local_data_folder() {
    for unset in [None, Some("".into())] {
        let folder = user_folder(unset, None, Some("/data".into()));

        assert_eq!(folder, Path::new("/data").join("SlideFiller"));
    }
}

#[test]
fn user_folder_of_a_package_is_made_outside_what_an_update_replaces() {
    let place = tempfile::tempdir().unwrap();
    let package = place.path().join("SlideFiller.package");

    let folder = user_folder(None, Some(package.clone()), Some("/data".into()));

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
fn user_folder_of_a_package_that_cannot_be_written_beside_is_inside_the_local_data_folder() {
    let place = tempfile::tempdir().unwrap();
    let package = place.path().join("SlideFiller.package");
    // A file where the folder goes.
    let folder = beside(&package);
    fs::create_dir_all(folder.parent().unwrap()).unwrap();
    fs::write(folder, []).unwrap();

    let folder = user_folder(None, Some(package), Some("/data".into()));

    assert_eq!(folder, Path::new("/data").join("SlideFiller"));
}
