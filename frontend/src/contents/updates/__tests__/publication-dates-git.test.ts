import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkGitReleaseDates } from "../publication-dates-git";

const dirs: string[] = [];
const datePath = "frontend/src/contents/updates/publication-dates.json";
const legacyPath = "frontend/src/contents/updates/announcements.ts";
const noticeDir = "frontend/src/contents/updates/by-id";
const day = "2027-01-08";
function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "publication-dates-"));
  dirs.push(root);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("init", "-q");
  git("config", "user.email", "fixture@example.invalid");
  git("config", "user.name", "fixture");
  const save = (name: string, value: unknown) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value));
  };
  save(legacyPath, "export const announcements = [];");
  const commit = () => {
    git("add", ".");
    git("commit", "-qm", "fixture");
    return git("rev-parse", "HEAD");
  };
  const notice = (id: string) => save(`${noticeDir}/${id}.json`, { announcement: {
    id, date: "", dateSource: "first-deployment", published: true,
    category: "feature", eventKind: "new", links: [],
    translations: { zh: { title: "標題", summary: "內容" }, ja: { title: "題名", summary: "内容" }, en: { title: "Title", summary: "Details" } },
  } });
  return { root, git, save, commit, notice };
}
afterEach(() => { for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true }); });

describe("read-only weekly release date check", () => {
  it("checks only committed snapshots; requires a date for the new notice and leaves older blank receipt history", () => {
    const { root, git, save, commit, notice } = setup();
    notice("legacy");
    const live = commit();
    notice("new-notice");
    save(datePath, [{ id: "new-notice", date: day }]);
    const candidate = commit();
    save(datePath, []); // not the committed candidate
    const prior = git("status", "--porcelain");
    expect(checkGitReleaseDates(root, live, candidate, day)).toEqual({ live, candidate, releaseDate: day, newNoticeIds: ["new-notice"] });
    expect(git("status", "--porcelain")).toEqual(prior);
    expect(() => checkGitReleaseDates(root, live, candidate, "2027-01-09")).toThrow(/release day/);
    expect(() => checkGitReleaseDates(root, live, candidate, "2027-01-07")).toThrow();
    expect(() => checkGitReleaseDates(root, "HEAD", candidate, day)).toThrow();
  });
  it("fails closed on a legacy announcement source change outside per-ID authoring", () => {
    const { root, save, commit, notice } = setup();
    notice("historic");
    const live = commit();
    notice("new-notice");
    save(datePath, [{ id: "new-notice", date: day }]);
    save(legacyPath, "export const announcements = [{ id: 'bypass', date: '2027-01-08' }];");
    const candidate = commit();
    expect(() => checkGitReleaseDates(root, live, candidate, day)).toThrow(/legacy announcement source/i);
  });
  it("rejects missing candidate dates, an unrelated candidate commit, and overwritten dated history", () => {
    const { root, git, save, commit, notice } = setup();
    notice("historic");
    save(datePath, [{ id: "historic", date: "2027-01-01" }]);
    const live = commit();
    notice("new-notice");
    save(datePath, [{ id: "new-notice", date: day }]);
    const candidate = commit();
    expect(() => checkGitReleaseDates(root, live, candidate, day)).toThrow(/changed or removed/);
    git("rm", datePath);
    const noMap = commit();
    expect(() => checkGitReleaseDates(root, live, noMap, day)).toThrow(/missing/);
    git("checkout", "--detach", live);
    save("unrelated", []);
    const unrelated = commit();
    expect(() => checkGitReleaseDates(root, candidate, unrelated, day)).toThrow(/ancestor/);
  });
});
