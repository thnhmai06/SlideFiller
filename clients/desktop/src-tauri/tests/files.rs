use std::{
    fs,
    io::{Cursor, Write},
    path::{Path, PathBuf},
};

use slidefiller_desktop_lib::files::{self, LOG_CAP};
use zip::{ZipWriter, write::SimpleFileOptions};

/// A user folder with one log in it.
fn log(content: &[u8]) -> (tempfile::TempDir, PathBuf) {
    let folder = tempfile::tempdir().unwrap();
    let logs = folder.path().join("Logs/Runs");
    fs::create_dir_all(&logs).unwrap();
    fs::write(logs.join("run.log"), content).unwrap();
    let path = logs.join("run.log");
    (folder, path)
}

fn read(folder: &tempfile::TempDir, path: &Path, from: u64) -> (String, u64) {
    let part = files::read_log(folder.path(), path, from).unwrap();
    (part.text, part.end)
}

#[test]
fn modified_is_null_for_what_cannot_be_reached() {
    let (_folder, path) = log(b"");
    let missing = path.with_file_name("none");

    let times = files::modified(&[path, missing]);

    assert!(times[0].unwrap() > 1_700_000_000_000);
    assert_eq!(times[1], None);
}

#[test]
fn only_a_presentation_that_is_there_is_read_as_a_template() {
    let folder = tempfile::tempdir().unwrap();
    let at = |name: &str| folder.path().join(name);
    let deck = zipped(&[("a.xml", b"<a/>")]);
    for name in ["a.pptx", "b.POTX", "secret.txt", "data.xlsx"] {
        fs::write(at(name), &deck).unwrap();
    }
    fs::create_dir(at("folder.pptx")).unwrap();

    assert_eq!(files::template(&at("a.pptx")).unwrap(), deck);
    assert!(files::template(&at("b.POTX")).is_ok());
    for refused in ["secret.txt", "data.xlsx", "folder.pptx", "gone.pptx"] {
        assert!(files::template(&at(refused)).is_err(), "{refused}");
    }
    assert!(files::template(std::path::Path::new("a.pptx")).is_err());

    // A link with the name of a presentation.
    #[cfg(unix)]
    {
        std::os::unix::fs::symlink(at("secret.txt"), at("link.pptx")).unwrap();
        assert!(files::template(&at("link.pptx")).is_err());
    }
}

/// A zip archive of the entries, packed.
fn zipped(entries: &[(&str, &[u8])]) -> Vec<u8> {
    let mut zip = ZipWriter::new(Cursor::new(Vec::new()));
    for (name, content) in entries {
        zip.start_file(*name, SimpleFileOptions::default()).unwrap();
        zip.write_all(content).unwrap();
    }
    zip.finish().unwrap().into_inner()
}

/// Makes the entry `index` say that it unpacks to `size` bytes, in both of its headers.
fn declare(zip: &mut [u8], index: usize, size: u32) {
    for (signature, at) in [(*b"PK\x03\x04", 22), (*b"PK\x01\x02", 24)] {
        let header = (0..zip.len() - 4)
            .filter(|&start| zip[start..start + 4] == signature)
            .nth(index)
            .unwrap();
        zip[header + at..header + at + 4].copy_from_slice(&size.to_le_bytes());
    }
}

fn template_of(content: &[u8]) -> std::io::Result<Vec<u8>> {
    let folder = tempfile::tempdir().unwrap();
    let path = folder.path().join("a.pptx");
    fs::write(&path, content).unwrap();
    files::template(&path)
}

#[test]
fn a_template_that_unpacks_to_more_than_it_declares_is_refused() {
    let large = vec![b' '; 4 * 1024 * 1024];
    let mut bomb = zipped(&[("a.xml", b"<a/>"), ("slide1.xml", &large)]);
    assert!(template_of(&bomb).is_ok());

    declare(&mut bomb, 1, 10);

    assert!(template_of(&bomb).is_err());
}

#[test]
fn a_false_size_is_found_behind_an_entry_of_the_same_name() {
    let large = vec![b' '; 4 * 1024 * 1024];
    let mut bomb = zipped(&[("a.xml", &large), ("b.xml", b"<b/>")]);
    // Readers keep one of two entries with a name, and may not keep the same one.
    declare(&mut bomb, 0, 10);
    for start in 0..bomb.len() - 5 {
        if &bomb[start..start + 5] == b"b.xml" {
            bomb[start] = b'a';
        }
    }

    assert!(template_of(&bomb).is_err());
}

#[test]
fn an_end_record_that_sends_jszip_to_another_directory_is_refused() {
    // Disk numbers and the count on this disk, any of which at 0xFFFF makes JSZip read a ZIP64 directory instead.
    for at in [4, 6, 8] {
        let mut zip = zipped(&[("a.xml", b"<a/>")]);
        let end = zip.len() - 22;
        zip[end + at..end + at + 2].copy_from_slice(&u16::MAX.to_le_bytes());
        assert!(template_of(&zip).is_err(), "{at}");
    }
}

#[test]
fn what_is_no_archive_is_refused_as_a_template() {
    assert!(template_of(b"not a zip").is_err());
    let mut cut = zipped(&[("a.xml", b"<a/>")]);
    cut.truncate(cut.len() - 30);
    assert!(template_of(&cut).is_err());
}

#[test]
fn only_workbooks_and_presentations_are_opened() {
    let folder = tempfile::tempdir().unwrap();
    for name in [
        "a.xls", "a.XLSX", "a.xltx", "a.xlsb", "a.csv", "a.Tsv", "a.pptx", "a.potx", "a.ppsx",
    ] {
        assert!(files::openable(&folder.path().join(name)), "{name}");
    }
    for name in ["a.exe", "a.pptm", "a.xlsm", "xlsx", "a.pptx.sh"] {
        assert!(!files::openable(&folder.path().join(name)), "{name}");
    }
    // Would be taken for an address.
    assert!(!files::openable(Path::new("https://example.com/a.pptx")));
    assert!(!files::openable(Path::new("a.pptx")));
}

#[test]
fn a_log_is_read_to_the_last_whole_line() {
    let (folder, path) = log(b"one\ntwo\nthr");

    assert_eq!(read(&folder, &path, 0), ("one\ntwo\n".into(), 8));
    assert_eq!(read(&folder, &path, 4), ("two\n".into(), 8));
    assert_eq!(read(&folder, &path, 8), (String::new(), 8));
}

#[test]
fn a_log_shorter_than_the_position_is_read_from_the_start() {
    let (folder, path) = log(b"new\n");

    assert_eq!(read(&folder, &path, 900), ("new\n".into(), 4));
}

#[test]
fn a_long_log_is_read_in_parts_cut_at_line_ends() {
    let line = format!("{}\n", "x".repeat(999_999));
    let (folder, path) = log(line.repeat(6).as_bytes());

    let (text, end) = read(&folder, &path, 0);

    assert!(text.len() as u64 <= LOG_CAP);
    assert_eq!((text.len(), end), (4_000_000, 4_000_000));
    assert_eq!(read(&folder, &path, end).1, 6_000_000);
}

#[test]
fn a_line_longer_than_the_cap_comes_whole() {
    let line = format!("{}\n", "x".repeat(LOG_CAP as usize + 10));
    let (folder, path) = log(format!("{line}next\n").as_bytes());

    assert_eq!(read(&folder, &path, 0), (line.clone(), line.len() as u64));
}

#[test]
fn an_unfinished_line_longer_than_the_cap_is_left_for_then() {
    let (folder, path) = log(&vec![b'x'; LOG_CAP as usize + 10]);

    assert_eq!(read(&folder, &path, 0), (String::new(), 0));
}

#[test]
fn a_log_is_only_read_from_the_logs_folder() {
    let (folder, _) = log(b"");
    let outside = folder.path().join("secret.log");
    fs::write(&outside, "s\n").unwrap();

    assert!(files::read_log(folder.path(), &outside, 0).is_err());
    let climbed = folder.path().join("Logs/../secret.log");
    assert!(files::read_log(folder.path(), &climbed, 0).is_err());
}

#[test]
fn browsable_judges_the_real_folder() {
    let folder = tempfile::tempdir().unwrap();
    let program = folder.path().join("Tool.app");
    fs::create_dir_all(program.join("Contents")).unwrap();
    let hidden = program.join("Contents/..");

    assert!(files::browsable(folder.path().parent().unwrap(), true).is_some());
    assert_eq!(files::browsable(&program, true), None);
    assert_eq!(files::browsable(&hidden, true), None);
    assert!(files::browsable(&hidden, false).is_some());
    assert_eq!(files::browsable(&program.join("none"), false), None);
}

#[test]
fn packed_logs_are_those_of_the_daemon_and_the_runs() {
    let (folder, _) = log(b"of a run\n");
    let logs = folder.path().join("Logs");
    fs::write(logs.join("Runs/Lương.log"), b"of another\n").unwrap();
    fs::write(logs.join("Runs/other.txt"), b"no log").unwrap();
    fs::create_dir(logs.join("System")).unwrap();
    fs::write(logs.join("System/now.log"), b"of the daemon\n").unwrap();
    let target = folder.path().join("logs.zip");

    files::pack_logs(folder.path(), &target).unwrap();

    let mut zip = zip::ZipArchive::new(fs::File::open(target).unwrap()).unwrap();
    let mut names: Vec<_> = zip.file_names().map(str::to_owned).collect();
    names.sort();
    assert_eq!(names, ["Runs/Lương.log", "Runs/run.log", "System/now.log"]);
    let text = std::io::read_to_string(zip.by_name("System/now.log").unwrap()).unwrap();
    assert_eq!(text, "of the daemon\n");
}

#[test]
fn packing_works_without_any_log() {
    let folder = tempfile::tempdir().unwrap();
    let target = folder.path().join("logs.zip");

    files::pack_logs(folder.path(), &target).unwrap();

    assert!(
        zip::ZipArchive::new(fs::File::open(target).unwrap())
            .unwrap()
            .is_empty()
    );
}

#[test]
fn a_failed_export_leaves_the_earlier_one() {
    let folder = tempfile::tempdir().unwrap();
    // A folder in place of a log cannot be read.
    fs::create_dir_all(folder.path().join("Logs/Runs/run.log")).unwrap();
    let target = folder.path().join("logs.zip");
    fs::write(&target, b"earlier").unwrap();

    assert!(files::pack_logs(folder.path(), &target).is_err());

    assert_eq!(fs::read(&target).unwrap(), b"earlier");
    assert!(!folder.path().join("logs.zip.part").exists());
}

#[test]
fn a_chosen_name_ends_in_zip_and_replaces_nothing_unasked() {
    let folder = tempfile::tempdir().unwrap();
    let path = |name: &str| folder.path().join(name);
    fs::write(path("logs.zip"), b"earlier").unwrap();

    assert_eq!(files::zip_path(path("logs.zip")).unwrap(), path("logs.zip"));
    assert_eq!(files::zip_path(path("LOGS.ZIP")).unwrap(), path("LOGS.ZIP"));
    assert_eq!(files::zip_path(path("v2.0")).unwrap(), path("v2.0.zip"));
    assert!(files::zip_path(path("logs")).is_err());
}
