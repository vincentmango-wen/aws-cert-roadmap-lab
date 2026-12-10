import hashlib
import io
import sys
import tarfile
import tempfile
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from publish_existing_396 import inventory_digest, make_plan, sealed_archive, upload


def zip_tar(entries):
    tar = io.BytesIO()
    with tarfile.open(fileobj=tar, mode="w") as t:
        for key, body in entries:
            m = tarfile.TarInfo(key)
            m.size = len(body)
            t.addfile(m, io.BytesIO(body))
    z = io.BytesIO()
    with zipfile.ZipFile(z, "w") as archive:
        archive.writestr("frontend.tar", tar.getvalue())
    return z.getvalue(), hashlib.sha256(tar.getvalue()).hexdigest()


class TestPublish(unittest.TestCase):
    def test_two_hard_digest_gates_and_safe_paths(self):
        for key in ("../x", "/index.html", "site/../x", "site\\index.html"):
            z, tar = zip_tar([(key, b"body")])
            with tempfile.TemporaryDirectory() as tmp:
                source = Path(tmp, "artifact.zip")
                source.write_bytes(z)
                with self.assertRaises(ValueError):
                    sealed_archive(source, Path(tmp, "out"), hashlib.sha256(z).hexdigest(), tar)
        z, tar = zip_tar([("./index.html", b"body")])
        for outer, inner in [("0" * 64, tar), (hashlib.sha256(z).hexdigest(), "0" * 64)]:
            with tempfile.TemporaryDirectory() as tmp:
                source = Path(tmp, "artifact.zip")
                source.write_bytes(z)
                with self.assertRaises(ValueError):
                    sealed_archive(source, Path(tmp, "out"), outer, inner)
                self.assertFalse(Path(tmp, "out").exists())
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp, "artifact.zip")
            source.write_bytes(z)
            self.assertEqual(sealed_archive(source, Path(tmp, "out"),
                                           hashlib.sha256(z).hexdigest(), tar), {"index.html": 4})

    def test_plan_refuses_baseline_drift_and_preserves_old_keys(self):
        current = {"sitemap.xml": (2, '"abcdabcdabcdabcdabcdabcdabcdabcd"'), "_next/static/old.js": (8, '"ef01"')}
        files = {"sitemap.xml": 2, "new.html": 1}
        plan = make_plan(files, current, inventory_digest(current), {"sitemap.xml"},
                         {"_next/static/old.js"}, 1)
        self.assertEqual(plan, {"sitemap.xml": '"abcdabcdabcdabcdabcdabcdabcdabcd"', "new.html": "*"})
        with self.assertRaises(ValueError):
            make_plan(files, current, "0" * 64, {"sitemap.xml"}, {"_next/static/old.js"}, 1)
        with self.assertRaises(ValueError):
            make_plan(files, current, inventory_digest(current), {"sitemap.xml"}, set(), 1)

    def test_upload_uses_single_conditional_put_and_logs_attempt(self):
        class Fake:
            def __init__(self):
                self.calls = []

            def put_object(self, **request):
                self.calls.append(request)
                self.assert_logged = request["Key"] in ledger.read_text()
                return {"ChecksumSHA256": request["ChecksumSHA256"]}

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "index.html").write_bytes(b"hello")
            (root / "new.txt").write_bytes(b"new")
            ledger = root / "ledger.jsonl"
            s3 = Fake()
            upload(s3, "example-bucket", root, {"index.html": '"abcdabcdabcdabcdabcdabcdabcdabcd"', "new.txt": "*"},
                   ledger, lambda: None, workers=1)
            self.assertEqual([c["Key"] for c in s3.calls], ["new.txt", "index.html"])
            self.assertEqual(s3.calls[1]["IfMatch"], '"abcdabcdabcdabcdabcdabcdabcdabcd"')
            self.assertEqual(s3.calls[0]["IfNoneMatch"], "*")
            self.assertEqual(s3.calls[1]["ContentType"], "text/html")
            self.assertIn("ChecksumSHA256", s3.calls[0])
            self.assertNotIn("ACL", s3.calls[0])
            self.assertTrue(s3.assert_logged)
            self.assertEqual(ledger.read_text().count('"confirmed"'), 2)

    def test_put_failure_is_not_retried_and_never_starts_next_key(self):
        class Failing:
            def __init__(self):
                self.keys = []

            def put_object(self, **request):
                self.keys.append(request["Key"])
                raise OSError("simulated failed write")

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "a.html").write_bytes(b"a")
            (root / "b.html").write_bytes(b"b")
            ledger = root / "ledger.jsonl"
            s3 = Failing()
            with self.assertRaises(RuntimeError):
                upload(s3, "example-bucket", root, {"a.html": None, "b.html": None},
                       ledger, lambda: None, workers=1)
            self.assertEqual(s3.keys, ["a.html"])
            self.assertIn('"attempted"', ledger.read_text())
            self.assertNotIn('"confirmed"', ledger.read_text())
