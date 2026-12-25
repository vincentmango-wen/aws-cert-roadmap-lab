"""Read publication IDs from the actual GitHub static artifact, never extract its contents."""
import hashlib
import json
import os
import re
import struct
import sys
import tarfile
import zipfile
import zlib
from html.parser import HTMLParser
from pathlib import Path

ROUTES = {"updates.html": "ja", "en/updates.html": "en", "zh/updates.html": "zh"}
ZIP_LIMIT = 256 * 1024 * 1024
TAR_LIMIT = 1024 * 1024 * 1024
PAGE_LIMIT = 16 * 1024 * 1024
METADATA_LIMIT = 64 * 1024
METADATA_TOTAL_LIMIT = 16 * 1024 * 1024


class Announcements(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        identity = attrs.get("data-first-publication-id")
        if "data-first-publication-id" not in attrs:
            return
        if (tag != "article" or not identity or len(identity) > 120
                or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", identity)
                or attrs.get("id") != "announcement:" + identity or identity in self.ids):
            raise ValueError("Invalid or duplicate first-publication markup")
        self.ids.add(identity)


def warn_capacity(label, size, limit):
    if size * 5 >= limit * 4:
        print(f"AWS437_CAPACITY_WARNING {label} bytes={size} limit={limit}", file=sys.stderr)


class StaticTarInfo(tarfile.TarInfo):
    # The standard TAR reader buffers extended headers in memory before parsing.
    # Bound them independently of the streaming TAR body (including globals).
    def _proc_member(self, archive):
        if self.type == tarfile.GNUTYPE_SPARSE:
            raise ValueError("Sparse TAR metadata is not expected in static export")
        if self.type in (tarfile.GNUTYPE_LONGNAME, tarfile.GNUTYPE_LONGLINK,
                         tarfile.XHDTYPE, tarfile.XGLTYPE, tarfile.SOLARIS_XHDTYPE):
            if not 0 <= self.size <= METADATA_LIMIT:
                raise ValueError("Extended TAR metadata exceeds byte limit")
            archive.metadata_total = getattr(archive, "metadata_total", 0) + self.size
            archive.metadata_max = max(getattr(archive, "metadata_max", 0), self.size)
            if archive.metadata_total > METADATA_TOTAL_LIMIT:
                raise ValueError("Aggregate extended TAR metadata exceeds byte limit")
        return super()._proc_member(archive)

    def _proc_gnusparse_00(self, *args):
        raise ValueError("Sparse TAR metadata is not expected in static export")

    _proc_gnusparse_01 = _proc_gnusparse_00
    _proc_gnusparse_10 = _proc_gnusparse_00


class BoundedTarStream:
    """Stream ZIP_STORED/DEFLATED entry independently of its declared output size.

    ZipExtFile truncates output to its declared uncompressed size. The raw
    decoder here detects both extra and missing bytes and verifies CRC through
    the entire entry, including bytes after tarfile's end-of-archive marker.
    """

    CHUNK = 64 * 1024

    def __init__(self, source, entry, central_offset):
        if (entry.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)
                or entry.flag_bits & ~0x80E
                or entry.compress_size <= 0
                or entry.file_size <= 0
                or not 0 <= entry.header_offset < ZIP_LIMIT):
            raise ValueError("Unsupported or invalid ZIP entry")
        source.seek(entry.header_offset)
        header = source.read(30)
        if len(header) != 30:
            raise ValueError("Truncated ZIP local header")
        signature, _, flags, method, _, _, crc, compressed, expanded, namesize, extrasize = struct.unpack(
            "<4s5H3L2H", header)
        if (signature != b"PK\x03\x04" or flags != entry.flag_bits or method != entry.compress_type
                or source.read(namesize) != b"frontend.tar"):
            raise ValueError("ZIP local header differs from expected entry")
        if not flags & 8 and (crc, compressed, expanded) != (entry.CRC, entry.compress_size, entry.file_size):
            raise ValueError("ZIP local entry size or CRC differs from central directory")
        source.seek(extrasize, 1)
        self.source = source
        self.entry = entry
        self.central_offset = central_offset
        self.remaining = entry.compress_size
        self.total = 0
        self.crc = 0
        self.pending = b""
        self.tail = b""
        self.done = False
        self.decoder = zlib.decompressobj(-zlib.MAX_WBITS) if method == zipfile.ZIP_DEFLATED else None

    def read(self, size):
        if not 0 <= size <= PAGE_LIMIT:
            raise ValueError("Unbounded TAR stream read")
        output = bytearray()
        while len(output) < size and not self.done:
            maximum = min(size - len(output), self.CHUNK)
            if self.decoder is None:
                chunk = self._compressed(min(maximum, self.remaining))
                self.done = self.remaining == 0
            else:
                if self.decoder.eof:
                    if self.remaining or self.pending or self.decoder.unused_data:
                        raise ValueError("Extra compressed bytes after DEFLATE end")
                    self.done = True
                    break
                if not self.pending and self.remaining:
                    self.pending = self._compressed(min(self.CHUNK, self.remaining))
                chunk = self.decoder.decompress(self.pending, maximum)
                self.pending = self.decoder.unconsumed_tail
                if self.decoder.unused_data:
                    raise ValueError("Extra compressed bytes after DEFLATE end")
                if not chunk and not self.pending and not self.remaining and not self.decoder.eof:
                    raise ValueError("Truncated DEFLATE stream")
            self.total += len(chunk)
            if self.total > TAR_LIMIT or self.total > self.entry.file_size:
                raise ValueError("Actual TAR exceeds byte limit or declared size")
            self.crc = zlib.crc32(chunk, self.crc)
            output.extend(chunk)
        result = bytes(output)
        self.tail = (self.tail + result)[-self.CHUNK:]
        return result

    def _compressed(self, size):
        chunk = self.source.read(size)
        if len(chunk) != size:
            raise ValueError("Truncated ZIP entry")
        self.remaining -= size
        return chunk

    def finish(self):
        while self.read(self.CHUNK):
            pass
        if (not self.done or self.remaining or self.total != self.entry.file_size
                or self.crc != self.entry.CRC):
            raise ValueError("Actual TAR size or CRC differs from declared entry")
        if self.entry.flag_bits & 8:
            # Streaming GitHub ZIPs use a descriptor instead of local sizes.
            # Accept its standard signed or unsigned ZIP32 representation;
            # neither may consume bytes from the central directory.
            available = self.central_offset - self.source.tell()
            if available < 12:
                raise ValueError("Truncated ZIP data descriptor")
            descriptor = self.source.read(min(16, available))
            expected = struct.pack("<3L", self.entry.CRC, self.entry.compress_size, self.entry.file_size)
            if descriptor[:12] != expected and descriptor != b"PK\x07\x08" + expected:
                raise ValueError("ZIP data descriptor differs from verified entry")


def read_publication_ids(archive_path, expected_digest):
    if not archive_path.is_file() or archive_path.stat().st_size > ZIP_LIMIT:
        raise ValueError("Artifact is missing or exceeds ZIP byte limit")
    with archive_path.open("rb") as source:
        expected_zip = os.fstat(source.fileno()).st_size
        digest = hashlib.sha256()
        actual_zip = 0
        while chunk := source.read(64 * 1024):
            actual_zip += len(chunk)
            if actual_zip > ZIP_LIMIT:
                raise ValueError("Actual ZIP exceeds byte limit")
            digest.update(chunk)
        if "sha256:" + digest.hexdigest() != expected_digest:
            raise ValueError("GitHub artifact digest does not match")
        if actual_zip != expected_zip or actual_zip != os.fstat(source.fileno()).st_size:
            raise ValueError("Artifact size changed during verification")
        source.seek(0)
        with zipfile.ZipFile(source) as archive:
            entries = archive.infolist()
            if (len(entries) != 1 or entries[0].filename != "frontend.tar"
                    or not 0 < entries[0].file_size <= TAR_LIMIT):
                raise ValueError("Expected the single sealed frontend.tar artifact within TAR byte limit")
            # Standard reader verifies the ZIP entry's local layout and overlap
            # before the independent raw decoder validates the entire payload.
            with archive.open(entries[0]):
                pass
            payload = BoundedTarStream(source, entries[0], archive.start_dir)
            with tarfile.open(fileobj=payload, mode="r|", tarinfo=StaticTarInfo) as tar:
                pages = {}
                sizes = {}
                while (member := tar.next()) is not None:
                    # This static reader never resolves links; discard parsed
                    # members so older Python versions do not cache the archive.
                    tar.members.clear()
                    name = member.name.removeprefix("./")
                    if name not in ROUTES:
                        continue
                    if not member.isfile() or member.size > PAGE_LIMIT or name in pages:
                        raise ValueError("Invalid or duplicate static updates page")
                    parser = Announcements()
                    parser.feed(tar.extractfile(member).read().decode("utf-8"))
                    parser.close()
                    pages[name] = sorted(parser.ids)
                    sizes[name] = member.size
                # Verify the logical end marker independently from ZIP EOF.
                # tarfile may have read ahead into the bounded stream.
                marker = tar.offset - (payload.total - len(payload.tail))
                if (tar.fileobj.tell() != tar.offset + tarfile.BLOCKSIZE
                        or not 0 <= marker <= len(payload.tail) - tarfile.BLOCKSIZE
                        or payload.tail[marker:marker + tarfile.BLOCKSIZE] != bytes(tarfile.BLOCKSIZE)):
                    raise ValueError("Missing or invalid TAR end marker")
                tail_bytes = 0
                while tail := tar.fileobj.read(payload.CHUNK):
                    if tail.strip(b"\0"):
                        raise ValueError("Nonzero data after TAR end marker")
                    tail_bytes += len(tail)
                if tail_bytes < tarfile.BLOCKSIZE:
                    raise ValueError("Truncated TAR end marker")
                metadata_max = getattr(tar, "metadata_max", 0)
                metadata_total = getattr(tar, "metadata_total", 0)
            payload.finish()
    if set(pages) != set(ROUTES):
        raise ValueError("The release artifact is missing a localized updates page")
    warn_capacity("ZIP", actual_zip, ZIP_LIMIT)
    warn_capacity("TAR", payload.total, TAR_LIMIT)
    warn_capacity("TAR-metadata", metadata_max, METADATA_LIMIT)
    warn_capacity("TAR-metadata-total", metadata_total, METADATA_TOTAL_LIMIT)
    for route, size in sizes.items():
        warn_capacity(f"HTML-{ROUTES[route]}", size, PAGE_LIMIT)
    return {locale: pages[route] for route, locale in ROUTES.items()}


if __name__ == "__main__":
    try:
        print(json.dumps(read_publication_ids(Path(sys.argv[1]), sys.argv[2])))
    except (IndexError, OSError, ValueError, tarfile.TarError, zipfile.BadZipFile, zlib.error) as exc:
        sys.exit(str(exc))
