"""Pack a deterministic local Lambda ZIP using the checked-out frontend's public blog catalog."""
import argparse
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]
LOCALES = {"en", "ja", "zh"}
POST_ID = re.compile(r"blog-[0-9]{3,6}")


def published_catalog(catalog_path):
    data = json.loads(catalog_path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or set(data) != LOCALES:
        raise ValueError("Expected the frontend's exact three-locale public blog catalog")
    for ids in data.values():
        if (not isinstance(ids, list) or any(not isinstance(i, str) or not POST_ID.fullmatch(i) for i in ids)
                or ids != sorted(set(ids))):
            raise ValueError("Invalid or duplicate public blog ID")
    return data


def package(output, catalog_path):
    payloads = {name: Path(__file__).with_name(name).read_bytes()
                for name in ("comments.py", "dynamo_store.py")}
    payloads["catalog.json"] = (json.dumps(published_catalog(catalog_path), separators=(",", ":"), sort_keys=True)
                                + "\n").encode()
    with ZipFile(output, "x") as archive:
        for name, data in sorted(payloads.items()):
            archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New local ZIP path; must not exist")
    parser.add_argument("--catalog", type=Path, required=True, help="Catalog exported by this checkout's frontend")
    args = parser.parse_args()
    package(args.output, args.catalog)
