"""Read publication IDs from the actual GitHub static artifact, never extract its contents."""
import hashlib
import json
import re
import sys
import tarfile
import zipfile
from html.parser import HTMLParser
from pathlib import Path

ROUTES = {"updates.html": "ja", "en/updates.html": "en", "zh/updates.html": "zh"}
LIMIT = 256 * 1024 * 1024
PAGE_LIMIT = 16 * 1024 * 1024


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


def read_publication_ids(archive_path, expected_digest):
    if not archive_path.is_file() or archive_path.stat().st_size > LIMIT:
        raise ValueError("Artifact is missing or too large")
    with archive_path.open("rb") as source:
        digest = hashlib.file_digest(source, "sha256").hexdigest()
        if "sha256:" + digest != expected_digest:
            raise ValueError("GitHub artifact digest does not match")
        source.seek(0)
        with zipfile.ZipFile(source) as archive:
            entries = archive.infolist()
            if (len(entries) != 1 or entries[0].filename != "frontend.tar"
                    or entries[0].file_size > LIMIT):
                raise ValueError("Expected the single sealed frontend.tar artifact")
            with archive.open(entries[0]) as payload, tarfile.open(fileobj=payload, mode="r|") as tar:
                pages = {}
                for member in tar:
                    name = member.name.removeprefix("./")
                    if name not in ROUTES:
                        continue
                    if not member.isfile() or member.size > PAGE_LIMIT or name in pages:
                        raise ValueError("Invalid or duplicate static updates page")
                    parser = Announcements()
                    parser.feed(tar.extractfile(member).read().decode("utf-8"))
                    parser.close()
                    pages[name] = sorted(parser.ids)
    if set(pages) != set(ROUTES):
        raise ValueError("The release artifact is missing a localized updates page")
    return {locale: pages[route] for route, locale in ROUTES.items()}


if __name__ == "__main__":
    try:
        print(json.dumps(read_publication_ids(Path(sys.argv[1]), sys.argv[2])))
    except (IndexError, OSError, ValueError, tarfile.TarError, zipfile.BadZipFile) as exc:
        sys.exit(str(exc))
