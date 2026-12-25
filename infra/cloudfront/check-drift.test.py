import copy
import importlib.util
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("drift", Path(__file__).with_name("check-drift.py"))
drift = importlib.util.module_from_spec(spec)
spec.loader.exec_module(drift)


class DriftTest(unittest.TestCase):
    def setUp(self):
        def assoc(name):
            return {"FunctionAssociations": {"Items": [{"FunctionARN": "private/" + name, "EventType": "viewer-request"}]}}
        main, receipt = drift.FUNCTIONS
        self.dist = {"Id": "PRIVATE-ID", "Status": "Deployed", "Aliases": {"Items": [drift.WWW, drift.APEX]},
                     "DefaultCacheBehavior": assoc(main), "CacheBehaviors": {"Items": [dict(assoc(receipt), PathPattern=drift.PREFIX)]}}
        self.config = {"ETag": "test", "DistributionConfig": {k: v for k, v in self.dist.items() if k not in ("Id", "Status")}}
        self.operations = []
        self.source_drift = self.etag_drift = False

    def fake(self, operation, *args):
        self.operations.append(operation)
        if operation == "list-distributions":
            return {"DistributionList": {"IsTruncated": False, "Items": [copy.deepcopy(self.dist)]}}
        if operation == "get-distribution-config":
            return copy.deepcopy(self.config)
        if operation == "describe-function":
            return {"ETag": "test"}
        if operation == "get-function":
            data = (drift.ROOT / drift.FUNCTIONS[args[1]]).read_bytes()
            Path(args[-1]).write_bytes(data + (b"\n" if self.source_drift else b""))
            return {"ETag": "other" if self.etag_drift else "test"}
        self.fail("unexpected AWS operation")

    def test_exact(self):
        with patch.object(drift, "read", self.fake):
            self.assertEqual(drift.main(), 0)
        self.assertEqual(self.operations.count("get-function"), 4)

    def test_changed_bytes(self):
        self.source_drift = True
        with patch.object(drift, "read", self.fake):
            self.assertEqual(drift.main(), 1)

    def test_association_drift(self):
        self.dist["CacheBehaviors"]["Items"][0]["PathPattern"] = "/wrong"
        with patch.object(drift, "read", self.fake):
            self.assertEqual(drift.main(), 1)
        self.assertNotIn("get-function", self.operations)

    def test_inconsistent_etag(self):
        self.etag_drift = True
        with patch.object(drift, "read", self.fake), self.assertRaises(ValueError):
            drift.main()

    def test_never_executes_write(self):
        with patch.object(subprocess, "run") as run, self.assertRaises(ValueError):
            drift.read("publish-function", "--name", "forbidden")
        run.assert_not_called()


if __name__ == "__main__":
    unittest.main()
