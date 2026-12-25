"""Synthetic regressions for trusted archive inspection; no cloud or release inputs."""
import contextlib
import hashlib
import importlib.util
import io
from pathlib import Path
import struct
import tarfile
import tempfile
import unittest
import zipfile
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "inspector", Path(__file__).resolve().parents[1] / "inspect-first-publication-artifact.py")
INS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(INS)
PAGE = b'<article id="announcement:sample" data-first-publication-id="sample"></article>'


def tar_bytes(pages=None):
    if pages is None:
        pages = [(route, PAGE) for route in INS.ROUTES]
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode="w") as tar:
        for route, content in pages:
            item = tarfile.TarInfo(route)
            item.size = len(content)
            tar.addfile(item, io.BytesIO(content))
    return stream.getvalue()


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.archive = Path(self.temp.name) / "artifact.zip"

    def write(self, payload=None, method=zipfile.ZIP_DEFLATED, extra=False):
        with zipfile.ZipFile(self.archive, "w", compression=method) as archive:
            archive.writestr("frontend.tar", tar_bytes() if payload is None else payload)
            if extra:
                archive.writestr("extra", b"x")

    def inspect(self, digest=None):
        if digest is None:
            digest = "sha256:" + hashlib.sha256(self.archive.read_bytes()).hexdigest()
        return INS.read_publication_ids(self.archive, digest)

    def rewrite_central(self, offset, value):
        content = bytearray(self.archive.read_bytes())
        idx = content.index(b"PK\x01\x02")
        struct.pack_into("<I", content, idx + offset, value)
        self.archive.write_bytes(content)

    def test_valid_stored_and_deflated(self):
        for method in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
            with self.subTest(method=method):
                self.write(method=method)
                self.assertEqual(self.inspect(), {"ja": ["sample"], "en": ["sample"], "zh": ["sample"]})

    def test_separate_declared_tar_limits_and_warning_at_80_percent(self):
        payload = tar_bytes()
        self.write(payload)
        n = len(payload)
        with patch.object(INS, "TAR_LIMIT", n, create=True):
            self.assertEqual(self.inspect()["ja"], ["sample"])
        with patch.object(INS, "TAR_LIMIT", n - 1, create=True):
            with self.assertRaises(ValueError):
                self.inspect()
        for limit, expected in ((n * 5 // 4, True), (n * 5 // 4 + 1, False)):
            err = io.StringIO()
            with patch.object(INS, "TAR_LIMIT", limit, create=True), contextlib.redirect_stderr(err):
                self.inspect()
            self.assertEqual("TAR" in err.getvalue(), expected)

    def test_zip_bound_and_digest(self):
        self.write()
        with patch.object(INS, "ZIP_LIMIT", self.archive.stat().st_size - 1, create=True):
            with self.assertRaises(ValueError):
                self.inspect()
        with self.assertRaises(ValueError):
            self.inspect("sha256:" + "0" * 64)

    def test_truncated_and_corrupt_crc(self):
        self.write()
        self.archive.write_bytes(self.archive.read_bytes()[:-10])
        with self.assertRaises((ValueError, zipfile.BadZipFile)):
            self.inspect()
        self.write()
        self.rewrite_central(16, 0)
        with self.assertRaises((ValueError, zipfile.BadZipFile)):
            self.inspect()

    def test_actual_size_must_match_declared_even_after_tar_end(self):
        payload = tar_bytes() + bytes(64 * 1024)
        for declared in (len(payload) - 1024, len(payload) + 1024):
            self.write(payload)
            # Keep both metadata declarations consistent; the raw DEFLATE output is still unchanged.
            data = bytearray(self.archive.read_bytes())
            struct.pack_into("<I", data, 22, declared)
            idx = data.index(b"PK\x01\x02")
            struct.pack_into("<I", data, idx + 24, declared)
            self.archive.write_bytes(data)
            with self.assertRaises((ValueError, zipfile.BadZipFile)):
                self.inspect()

    def test_full_crc_deflate_completion_and_logical_tar_end(self):
        self.write()
        data = bytearray(self.archive.read_bytes())
        idx = data.index(b"PK\x01\x02")
        # Matching but false local/central CRC must fail after actual stream decode.
        struct.pack_into("<I", data, 14, 0)
        struct.pack_into("<I", data, idx + 16, 0)
        self.archive.write_bytes(data)
        with self.assertRaises((ValueError, zipfile.BadZipFile)):
            self.inspect()
        self.write()
        data = bytearray(self.archive.read_bytes())
        idx = data.index(b"PK\x01\x02")
        size = struct.unpack_from("<I", data, 18)[0] - 1
        struct.pack_into("<I", data, 18, size)
        struct.pack_into("<I", data, idx + 20, size)
        self.archive.write_bytes(data)
        with self.assertRaises((ValueError, zipfile.BadZipFile)):
            self.inspect()
        for payload in (tar_bytes() + b"nonzero", tar_bytes()[:3072],
                        tar_bytes()[:3072] + bytes(512)):
            self.write(payload)
            with self.assertRaises((ValueError, tarfile.TarError)):
                self.inspect()

    def test_valid_long_names_and_bounded_metadata(self):
        for fmt in (tarfile.GNU_FORMAT, tarfile.PAX_FORMAT):
            stream = io.BytesIO()
            with tarfile.open(fileobj=stream, mode="w", format=fmt) as tar:
                for route in INS.ROUTES:
                    item = tarfile.TarInfo(route)
                    item.size = len(PAGE)
                    tar.addfile(item, io.BytesIO(PAGE))
                long = tarfile.TarInfo("x" * 150)
                tar.addfile(long)
            self.write(stream.getvalue())
            self.assertEqual(self.inspect()["ja"], ["sample"])
            with patch.object(INS, "METADATA_LIMIT", 32):
                with self.assertRaises(ValueError):
                    self.inspect()
            with patch.object(INS, "METADATA_TOTAL_LIMIT", 32):
                with self.assertRaises(ValueError):
                    self.inspect()

    def test_warning_thresholds(self):
        for name in ("ZIP", "TAR", "TAR-metadata", "TAR-metadata-total", "HTML-ja"):
            for size, expected in ((79, False), (80, True), (100, True)):
                err = io.StringIO()
                with contextlib.redirect_stderr(err):
                    INS.warn_capacity(name, size, 100)
                self.assertEqual("AWS437_CAPACITY_WARNING " + name in err.getvalue(), expected)

    def test_streamed_zip_descriptor_signed_unsigned_and_corrupt(self):
        class Unseekable(io.BytesIO):
            def seek(self, *args):
                raise io.UnsupportedOperation("seek")
        out = Unseekable()
        with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("frontend.tar", tar_bytes())
        signed = out.getvalue()
        marker = signed.index(b"PK\x07\x08")
        self.archive.write_bytes(signed)
        self.assertEqual(self.inspect()["ja"], ["sample"])
        corrupted = bytearray(signed)
        struct.pack_into("<I", corrupted, marker + 4, 0)
        self.archive.write_bytes(corrupted)
        with self.assertRaises(ValueError):
            self.inspect()
        unsigned = bytearray(signed[:marker] + signed[marker + 4:])
        end = unsigned.index(b"PK\x05\x06")
        central = struct.unpack_from("<I", unsigned, end + 16)[0]
        struct.pack_into("<I", unsigned, end + 16, central - 4)
        self.archive.write_bytes(unsigned)
        self.assertEqual(self.inspect()["ja"], ["sample"])

    def test_unique_tar_and_three_pages(self):
        self.write(extra=True)
        with self.assertRaises(ValueError):
            self.inspect()
        for pages in ([("updates.html", PAGE)],
                      [(r, PAGE) for r in INS.ROUTES] + [("updates.html", PAGE)],
                      [(r, PAGE + PAGE) for r in INS.ROUTES]):
            self.write(tar_bytes(pages))
            with self.assertRaises(ValueError):
                self.inspect()

    def test_page_limit_and_invalid_id(self):
        self.write()
        with patch.object(INS, "PAGE_LIMIT", len(PAGE)-1):
            with self.assertRaises(ValueError):
                self.inspect()
        self.write(tar_bytes([(r, PAGE.replace(b"sample", b"../bad")) for r in INS.ROUTES]))
        with self.assertRaises(ValueError):
            self.inspect()


if __name__ == "__main__":
    unittest.main()
