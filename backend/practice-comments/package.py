"""Build a deterministic, ID-only Lambda archive from the checked-out question bank."""
import argparse
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


EXAMS = ("aif-c01", "clf-c02", "saa-c03")
LOCALES = ("en", "ja", "zh")
QUESTION_ID = re.compile(r"(?:aif-c01|clf|saa)-[0-9]{3,6}")
ROOT = Path(__file__).resolve().parents[2]
FOLDER = ROOT / "frontend" / "contents" / "questions"
GATE = ROOT / "frontend" / "src" / "i18n" / "release-gate.ts"
PUBLIC_GATE = re.compile(r"^export const LOCALIZED_ROUTES_PUBLISHED\s*:\s*boolean\s*=\s*(true|false);", re.M)


def published_catalog(folder=FOLDER, release_gate=GATE):
    matches = PUBLIC_GATE.findall(release_gate.read_text(encoding="utf-8"))
    if len(matches) != 1:
        raise ValueError("Could not resolve the frontend locale publication policy")
    catalog = {}
    for locale in LOCALES:
        if matches[0] == "false" and locale != "ja":
            catalog[locale] = []
            continue
        identifiers = set()
        for exam in EXAMS:
            raw = json.loads((folder / f"{exam}.{locale}.json").read_text(encoding="utf-8"))
            for question in raw:
                if question.get("published") is not True:
                    continue
                key = question["questionId"]
                if not QUESTION_ID.fullmatch(key) or key in identifiers:
                    raise ValueError("Invalid or duplicate public question ID")
                identifiers.add(key)
        catalog[locale] = sorted(identifiers)
    return catalog


def package(output):
    payloads = {name: Path(__file__).with_name(name).read_bytes()
                for name in ("comments.py", "dynamo_store.py")}
    payloads["catalog.json"] = (json.dumps(published_catalog(), separators=(",", ":"), sort_keys=True) + "\n").encode()
    with ZipFile(output, "x") as archive:
        for name, data in sorted(payloads.items()):
            archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New local ZIP path; must not exist")
    package(parser.parse_args().output)
