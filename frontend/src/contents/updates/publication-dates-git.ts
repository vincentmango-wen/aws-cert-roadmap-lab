import { execFileSync } from "node:child_process";
import { isCalendarDate } from "./dates";
import { perAnnouncementDirectory, readPerAnnouncement } from "./per-announcement";
import { checkReleaseDates, readPublicationDates } from "./publication-dates";

const datePath = "frontend/src/contents/updates/publication-dates.json";
const legacyPath = "frontend/src/contents/updates/announcements.ts";
const shaPattern = /^[a-f0-9]{40}$/;

/** Read the immutable trees only: no checkout, network, source execution or writes. */
export function checkGitReleaseDates(root: string, live: string, candidate: string, releaseDate: string) {
  const git = (...args: string[]) => execFileSync("git", ["--no-replace-objects", ...args], {
    cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
  if (![live, candidate].every(sha => shaPattern.test(sha)) || live === candidate || !isCalendarDate(releaseDate)) {
    throw new Error("Distinct full commit SHAs and a valid release date are required");
  }
  for (const sha of [live, candidate]) {
    if (git("rev-parse", "--verify", "--end-of-options", `${sha}^{commit}`).trim() !== sha) throw new Error("Expected an exact commit");
  }
  try { git("merge-base", "--is-ancestor", live, candidate); }
  catch { throw new Error("Proven live tree must be an ancestor of the exact synthetic release candidate"); }

  function readRevision(ref: string, requireDateMap: boolean) {
    const files = new Map<string, string>();
    const entries = git("ls-tree", "-r", "-z", ref, "--", perAnnouncementDirectory, datePath, legacyPath).split("\0").filter(Boolean);
    let rawDates: unknown = [];
    let foundDateMap = false;
    let legacyBlob: string | undefined;
    for (const entry of entries) {
      const match = /^100644 blob ([a-f0-9]{40})\t([^\n]+)$/.exec(entry);
      if (!match) throw new Error("Publication files must be regular, non-executable Git blobs");
      const [, sha, filePath] = match;
      if (filePath === legacyPath) {
        legacyBlob = sha;
        continue;
      }
      const content = git("cat-file", "blob", sha);
      if (filePath === datePath) {
        if (foundDateMap) throw new Error("Duplicate publication dates file");
        rawDates = JSON.parse(content);
        foundDateMap = true;
      } else if (filePath.startsWith(perAnnouncementDirectory)) files.set(filePath, content);
      else throw new Error("Unexpected publication source path");
    }
    if (!legacyBlob) throw new Error("Missing legacy announcement source");
    if (requireDateMap && !foundDateMap) throw new Error("Candidate is missing publication dates file");
    const notices = [...readPerAnnouncement(files).values()].flatMap(entry => entry.announcement ? [entry.announcement] : []);
    return { notices, dates: readPublicationDates(rawDates, notices, releaseDate), legacyBlob };
  }

  const before = readRevision(live, false);
  const after = readRevision(candidate, true);
  if (before.legacyBlob !== after.legacyBlob) throw new Error("Legacy announcement source changed; separate review is required");
  const newNoticeIds = checkReleaseDates(before.notices, after.notices, before.dates, after.dates, releaseDate);
  return { live, candidate, releaseDate, newNoticeIds };
}
