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

use std::{
    env,
    ffi::OsString,
    fs, io,
    path::{Path, PathBuf},
    sync::LazyLock,
};

use velopack::locator::{LocationContext, auto_locate_app_manifest};

/// Moves the data elsewhere. The app gives it to the daemon it starts, so that both use the same folder.
pub const VARIABLE: &str = "SLIDEFILLER_USER_PATH";

static CHOSEN: LazyLock<Result<PathBuf, PathBuf>> =
    LazyLock::new(|| user_folder(env::var_os(VARIABLE), package(), dirs::data_local_dir()));

/// The SlideFiller folder of the user, the same one the daemon uses. It stays the same for as long as the app runs.
pub fn current() -> &'static Path {
    let (Ok(folder) | Err(folder)) = &*CHOSEN;
    folder
}

/// The folder beside the package when it cannot be used, for the page: it then says so and starts nothing.
#[tauri::command]
pub fn folder_refused() -> Option<&'static Path> {
    CHOSEN.as_ref().err().map(PathBuf::as_path)
}

/// `overridden` when it has a value, else the folder beside `package`, as an error when it cannot be used. A build without a
/// package uses `SlideFiller` in the local data folder.
pub fn user_folder(
    overridden: Option<OsString>,
    package: Option<PathBuf>,
    local_data: Option<PathBuf>,
) -> Result<PathBuf, PathBuf> {
    if let Some(path) = overridden.filter(|path| !path.is_empty()) {
        return Ok(path.into());
    }
    let Some(folder) = package.as_deref().map(beside) else {
        return Ok(local_data.unwrap_or_default().join("SlideFiller"));
    };
    match prepare(&folder) {
        Ok(()) => Ok(folder),
        Err(error) => {
            eprintln!("cannot keep the data in {}: {error}", folder.display());
            Err(folder)
        }
    }
}

/// Where the data of a package is: an update replaces `current` in the folder of the package on Windows, and the whole
/// `.app` or `.AppImage` elsewhere.
pub fn beside(package: &Path) -> PathBuf {
    if cfg!(windows) {
        package.join("Data")
    } else {
        package.with_file_name("SlideFiller-Data")
    }
}

/// What Velopack updates as a whole, or `None` for a build it did not package.
fn package() -> Option<PathBuf> {
    let locator = auto_locate_app_manifest(LocationContext::FromCurrentExe).ok()?;
    #[cfg(target_os = "linux")]
    let root = locator.get_appimage_path();
    #[cfg(not(target_os = "linux"))]
    let root = locator.get_root_dir();
    locator.get_is_portable().then_some(root)
}

/// Makes the folder and tries to write in it.
fn prepare(folder: &Path) -> io::Result<()> {
    let mut builder = fs::DirBuilder::new();
    // The app can be in a folder that others read, such as /Applications, and the data holds passwords.
    #[cfg(unix)]
    std::os::unix::fs::DirBuilderExt::mode(&mut builder, 0o700);
    builder.recursive(true).create(folder)?;
    #[cfg(unix)]
    keep_private(folder)?;
    let probe = folder.join(format!(".probe-{}", std::process::id()));
    fs::write(&probe, [])?;
    fs::remove_file(probe)
}

/// Refuses a folder that another user put there, and closes one that others can open.
#[cfg(unix)]
fn keep_private(folder: &Path) -> io::Result<()> {
    use std::os::unix::fs::{MetadataExt, PermissionsExt};

    let user = rustix::process::geteuid().as_raw();
    let target = fs::metadata(folder)?;
    if fs::symlink_metadata(folder)?.uid() != user || target.uid() != user {
        return Err(io::Error::new(
            io::ErrorKind::PermissionDenied,
            "the folder belongs to another user",
        ));
    }
    if target.mode() & 0o077 != 0 {
        // Drives without permissions, such as most USB drives, refuse or ignore this.
        let _ = fs::set_permissions(folder, fs::Permissions::from_mode(0o700));
    }
    Ok(())
}
