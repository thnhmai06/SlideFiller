//! A template is a zip archive of anyone, and the page unpacks it. The page limits what it unpacks by the sizes the
//! archive declares, which may be false, so they are proven here first.

use std::io::{self, Read};

use flate2::read::DeflateDecoder;

/// What all entries may declare together, the same as `pptx-deck.ts` of the page.
const TOTAL_CAP: u64 = 512 * 1024 * 1024;

const END: [u8; 4] = *b"PK\x05\x06";
const ENTRY: [u8; 4] = *b"PK\x01\x02";
const LOCAL: [u8; 4] = *b"PK\x03\x04";

/// Refuses an archive with an entry that unpacks to more than it declares. The entries are found as JSZip, which the
/// page reads with, finds them: from the last end record, header after header, so that none it reads is left out.
pub fn check(bytes: &[u8]) -> io::Result<()> {
    proven(bytes).ok_or_else(|| io::Error::new(io::ErrorKind::InvalidData, "not a sound archive"))
}

fn proven(bytes: &[u8]) -> Option<()> {
    let end = bytes.windows(4).rposition(|window| window == END)?;
    let entries = number(bytes, end + 10, 2)?;
    // One disk, with all entries on it. A field at its highest value sends JSZip to a ZIP64 directory instead.
    let disks = (number(bytes, end + 4, 2)?, number(bytes, end + 6, 2)?);
    if disks != (0, 0) || number(bytes, end + 8, 2)? != entries || entries == 0xFFFF {
        return None;
    }
    let size = number(bytes, end + 12, 4)?;
    let offset = number(bytes, end + 16, 4)?;
    // What stands before the archive moves every offset. ZIP64, which no template needs, ends up past the end.
    let before = (end as u64).checked_sub(offset + size)?;
    let mut at = usize::try_from(before + offset).ok()?;
    let (mut found, mut packed, mut declared) = (0, 0, 0);
    while bytes.get(at..at + 4) == Some(&ENTRY[..]) {
        let method = number(bytes, at + 10, 2)?;
        let compressed = number(bytes, at + 20, 4)?;
        let unpacked = number(bytes, at + 24, 4)?;
        let local = usize::try_from(before + number(bytes, at + 42, 4)?).ok()?;
        found += 1;
        // Together, so that entries which share their bytes cannot make the work endless.
        packed += compressed;
        declared += unpacked;
        if packed > bytes.len() as u64 || declared > TOTAL_CAP {
            return None;
        }
        if bytes.get(local..local + 4) != Some(&LOCAL[..]) {
            return None;
        }
        let data =
            local + 30 + (number(bytes, local + 26, 2)? + number(bytes, local + 28, 2)?) as usize;
        let data = bytes.get(data..data.checked_add(compressed as usize)?)?;
        let real = match method {
            0 => compressed,
            8 => io::copy(
                &mut DeflateDecoder::new(data).take(unpacked + 1),
                &mut io::sink(),
            )
            .ok()?,
            _ => return None,
        };
        if real > unpacked {
            return None;
        }
        at += 46
            + (number(bytes, at + 28, 2)? + number(bytes, at + 30, 2)? + number(bytes, at + 32, 2)?)
                as usize;
    }
    (found == entries).then_some(())
}

/// The little-endian number of `length` bytes at `at`.
fn number(bytes: &[u8], at: usize, length: usize) -> Option<u64> {
    let field = bytes.get(at..at.checked_add(length)?)?;
    Some(
        field
            .iter()
            .rev()
            .fold(0, |all, &byte| all << 8 | u64::from(byte)),
    )
}
