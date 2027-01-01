/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: files.rs
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

//! The files of the user: what the page cannot reach itself.

use std::{
    fs,
    io::{self, BufRead, BufReader, Read, Seek, SeekFrom},
    path::{Path, PathBuf},
    time::UNIX_EPOCH,
};

use crate::shell;
use serde::Serialize;
use tauri::{AppHandle, WebviewWindow, async_runtime::spawn_blocking};
use tauri_plugin_dialog::{DialogExt, FilePath};
use tauri_plugin_opener::OpenerExt;
use zip::{ZipWriter, write::SimpleFileOptions};

use crate::folder;

/// How much of a log one call reads, unless a single line is longer.
pub const LOG_CAP: u64 = 4 * 1024 * 1024;

/// The presentations that can be a template.
const TEMPLATES: [&str; 3] = ["pptx", "potx", "ppsx"];
const WORKBOOKS: [&str; 6] = ["xls", "xlsx", "xltx", "xlsb", "csv", "tsv"];

/// What the page needs to know of the machine.
#[derive(Serialize)]
pub struct Machine {
    os: &'static str,
    tray: bool,
}

/// A part of a log, and the byte to go on from.
#[derive(Serialize)]
pub struct LogPart {
    pub text: String,
    pub end: u64,
}

/// When each file was last written, in milliseconds since the epoch.
pub fn modified(paths: &[PathBuf]) -> Vec<Option<u64>> {
    let time = |path: &PathBuf| {
        let written = fs::metadata(path).ok()?.modified().ok()?;
        u64::try_from(written.duration_since(UNIX_EPOCH).ok()?.as_millis()).ok()
    };
    paths.iter().map(time).collect()
}

/// The real path of `path`, refused unless it is inside `folder`.
fn inside(folder: &Path, path: &Path) -> io::Result<PathBuf> {
    let path = path.canonicalize()?;
    if path.starts_with(folder.canonicalize()?) {
        Ok(path)
    } else {
        Err(io::ErrorKind::PermissionDenied.into())
    }
}

/// Whether the file may be opened in its program. A relative path could be an address, so it may not.
pub fn openable(path: &Path) -> bool {
    path.is_absolute() && (is_one_of(path, &WORKBOOKS) || is_one_of(path, &TEMPLATES))
}

fn is_one_of(path: &Path, extensions: &[&str]) -> bool {
    path.extension().is_some_and(|extension| {
        extensions
            .iter()
            .any(|known| extension.eq_ignore_ascii_case(known))
    })
}

/// Refuses a template the app may not open: it has to be a presentation that is there. The page asks with any path it
/// likes, so the real path is judged too: a link with the name of a presentation may lead anywhere.
pub fn template(path: &Path) -> io::Result<()> {
    let refused = || io::Error::from(io::ErrorKind::PermissionDenied);
    if !path.is_absolute() || !is_one_of(path, &TEMPLATES) {
        return Err(refused());
    }
    let real = path.canonicalize()?;
    if !is_one_of(&real, &TEMPLATES) || !fs::metadata(&real)?.is_file() {
        return Err(refused());
    }
    Ok(())
}

/// The whole lines of a log from the byte `from` on, or from the start when the log is shorter than that.
pub fn read_log(user: &Path, path: &Path, from: u64) -> io::Result<LogPart> {
    let mut file = fs::File::open(inside(&user.join("Logs"), path)?)?;
    let from = if file.metadata()?.len() < from {
        0
    } else {
        from
    };
    file.seek(SeekFrom::Start(from))?;
    let mut reader = BufReader::new(file);
    let mut bytes = Vec::new();
    reader.by_ref().take(LOG_CAP).read_to_end(&mut bytes)?;
    match bytes.iter().rposition(|&byte| byte == b'\n') {
        Some(last) => bytes.truncate(last + 1),
        // A line longer than the cap comes whole, or the next call would find the same again.
        None if bytes.len() as u64 == LOG_CAP => {
            reader.read_until(b'\n', &mut bytes)?;
            if bytes.last() != Some(&b'\n') {
                bytes.clear();
            }
        }
        None => bytes.clear(),
    }
    Ok(LogPart {
        end: from + bytes.len() as u64,
        text: String::from_utf8_lossy(&bytes).into_owned(),
    })
}

/// The chosen path with `extension` at its end: the dialogs of Linux do not add it. The user was not asked about replacing a
/// file with the longer name, so one that is there is refused.
pub fn with_ending(target: PathBuf, extension: &str) -> io::Result<PathBuf> {
    if target
        .extension()
        .is_some_and(|its| its.eq_ignore_ascii_case(extension))
    {
        return Ok(target);
    }
    let target = target.with_added_extension(extension);
    if target.exists() {
        return Err(io::ErrorKind::AlreadyExists.into());
    }
    Ok(target)
}

/// The most a failure of the page takes on the disk, in bytes.
const FAILURE_CAP: usize = 64 * 1024;

/// Keeps the last failure of the page in `Logs/App/App.log`, in place of the one before. It has a folder of its own: the
/// daemon keeps only the newest logs of `Logs/System`.
pub fn write_failure(user: &Path, text: &str) -> io::Result<()> {
    let folder = user.join("Logs").join("App");
    fs::create_dir_all(&folder)?;
    let kept = &text[..text.floor_char_boundary(FAILURE_CAP)];
    fs::write(folder.join("App.log"), kept)
}

/// Packs the logs of the app, of the daemon and of every run into a ZIP file. When it fails, a file that was there stays as it was.
pub fn pack_logs(user: &Path, target: &Path) -> io::Result<()> {
    let part = target.with_extension("zip.part");
    let packed =
        write_logs(user, fs::File::create(&part)?).and_then(|()| fs::rename(&part, target));
    if packed.is_err() {
        let _ = fs::remove_file(&part);
    }
    packed
}

fn write_logs(user: &Path, target: fs::File) -> io::Result<()> {
    let mut zip = ZipWriter::new(target);
    for kind in ["App", "System", "Runs"] {
        let entries = match fs::read_dir(user.join("Logs").join(kind)) {
            Err(error) if error.kind() == io::ErrorKind::NotFound => continue,
            entries => entries?,
        };
        for entry in entries {
            let path = entry?.path();
            if path.extension().is_none_or(|extension| extension != "log") {
                continue;
            }
            let mut log = match fs::File::open(&path) {
                // Its run was deleted meanwhile.
                Err(error) if error.kind() == io::ErrorKind::NotFound => continue,
                log => log?,
            };
            let name = path.file_name().unwrap_or_default().to_string_lossy();
            zip.start_file(format!("{kind}/{name}"), SimpleFileOptions::default())?;
            io::copy(&mut log, &mut zip)?;
        }
    }
    zip.finish()?;
    Ok(())
}

/// Runs what may hang, such as a file on a network drive, off the main thread and the async workers.
pub(crate) async fn blocking<T: Send + 'static>(
    work: impl FnOnce() -> T + Send + 'static,
) -> Result<T, String> {
    spawn_blocking(work)
        .await
        .map_err(|error| error.to_string())
}

fn text(path: Option<FilePath>) -> Option<String> {
    path?.into_path().ok()?.into_os_string().into_string().ok()
}

/// What the page needs to know of the machine.
#[tauri::command]
pub fn machine() -> Machine {
    Machine {
        os: std::env::consts::OS,
        tray: shell::has_tray(),
    }
}

// The dialogs are opened from here: those of the plugin's own commands widen the asset scope with what is picked.

/// Asks for files that are there already.
#[tauri::command]
pub async fn pick_files(
    window: WebviewWindow,
    title: String,
    kind: String,
    extensions: Vec<String>,
    many: bool,
) -> Result<Vec<String>, String> {
    blocking(move || {
        let extensions: Vec<&str> = extensions.iter().map(String::as_str).collect();
        let dialog = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_title(title)
            .add_filter(kind, &extensions);
        let picked = if many {
            dialog.blocking_pick_files().unwrap_or_default()
        } else {
            dialog.blocking_pick_file().into_iter().collect()
        };
        picked
            .into_iter()
            .filter_map(|path| text(Some(path)))
            .collect()
    })
    .await
}

/// Asks for a folder, showing `from` first.
#[tauri::command]
pub async fn pick_folder(
    window: WebviewWindow,
    title: String,
    from: Option<String>,
) -> Result<Option<String>, String> {
    blocking(move || {
        let mut dialog = window.dialog().file().set_parent(&window).set_title(title);
        if let Some(from) = from {
            dialog = dialog.set_directory(from);
        }
        text(dialog.blocking_pick_folder())
    })
    .await
}

/// Asks where to put the packed logs and makes the file. Nothing: the user chose no place.
#[tauri::command]
pub async fn export_logs(window: WebviewWindow, name: String) -> Result<Option<PathBuf>, String> {
    blocking(move || {
        let dialog = window.dialog().file().set_parent(&window);
        let dialog = dialog.set_file_name(name).add_filter("ZIP", &["zip"]);
        let Some(target) = dialog.blocking_save_file() else {
            return Ok(None);
        };
        let target = with_ending(target.into_path().map_err(io::Error::other)?, "zip")?;
        pack_logs(folder::current(), &target).map(|()| Some(target))
    })
    .await?
    .map_err(|error: io::Error| error.to_string())
}

/// Asks where to put a copy of a picture of a slide and makes it. `false`: the user chose no place.
#[tauri::command]
pub async fn save_preview(
    window: WebviewWindow,
    preview: PathBuf,
    name: String,
) -> Result<bool, String> {
    blocking(move || {
        let source = inside(&folder::current().join("Previews"), &preview)?;
        let dialog = window.dialog().file().set_parent(&window);
        let dialog = dialog.set_file_name(name).add_filter("PNG", &["png"]);
        let Some(target) = dialog.blocking_save_file() else {
            return Ok(false);
        };
        let target = with_ending(target.into_path().map_err(io::Error::other)?, "png")?;
        fs::copy(source, target).map(|_| true)
    })
    .await?
    .map_err(|error: io::Error| error.to_string())
}

/// [`modified`] for the page.
#[tauri::command]
pub async fn files_modified(paths: Vec<PathBuf>) -> Result<Vec<Option<u64>>, String> {
    blocking(move || modified(&paths)).await
}

/// Opens a workbook or a presentation in its program.
#[tauri::command]
pub async fn open_file(app: AppHandle, path: String) -> Result<(), String> {
    if !openable(Path::new(&path)) {
        return Err("not a workbook or a presentation".into());
    }
    blocking(move || app.opener().open_path(path, None::<&str>))
        .await?
        .map_err(|error| error.to_string())
}

/// The folder to open in the file manager, or nothing when the item may only be shown in the folder around it.
///
/// On macOS a folder with an extension can be a program or another package, which opening would run. The real path is
/// judged and opened, so a link or a `..` cannot hide what it is.
pub fn browsable(path: &Path, mac: bool) -> Option<PathBuf> {
    let real = path.canonicalize().ok()?;
    if !path.is_absolute() || !real.is_dir() || (mac && real.extension().is_some()) {
        return None;
    }
    // The real path of Windows has a form its file manager does not take.
    Some(if cfg!(windows) { path.into() } else { real })
}

/// Shows a file in the file manager, or opens the folder when the path is one.
#[tauri::command]
pub async fn reveal(app: AppHandle, path: PathBuf) -> Result<(), String> {
    blocking(move || {
        let folder = browsable(&path, cfg!(target_os = "macos"));
        match folder.as_deref().and_then(Path::to_str) {
            Some(folder) => app.opener().open_path(folder, None::<&str>),
            None => app.opener().reveal_item_in_dir(&path),
        }
    })
    .await?
    .map_err(|error| error.to_string())
}

/// [`write_failure`] for the page, with the version of the app in front.
#[tauri::command]
pub async fn log_failure(app: AppHandle, text: String) -> Result<(), String> {
    let text = format!("SlideFiller {}\n{text}", app.package_info().version);
    blocking(move || write_failure(folder::current(), &text))
        .await?
        .map_err(|error| error.to_string())
}

/// [`read_log`] for the page.
#[tauri::command]
pub async fn log_read(path: PathBuf, from: u64) -> Result<LogPart, String> {
    blocking(move || read_log(folder::current(), &path, from))
        .await?
        .map_err(|error| error.to_string())
}
