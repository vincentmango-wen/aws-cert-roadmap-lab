import { describe, expect, it, vi } from "vitest";
import { parseCorrectionNotes } from "../corrections";

const { parseCalls } = vi.hoisted(() => ({ parseCalls: vi.fn() }));
vi.mock("unified", async (importOriginal) => {
  const actual = await importOriginal<typeof import("unified")>();
  return {
    ...actual,
    unified: () => {
      const parser = actual.unified();
      const parse = parser.parse.bind(parser);
      vi.spyOn(parser, "parse").mockImplementation((file) => {
        parseCalls(file);
        return parse(file);
      });
      return parser;
    },
  };
});

describe("correction parser fast path", () => {
  it("skips Markdown parsing only when no locale heading or entity can occur", () => {
    const before = parseCalls.mock.calls.length;
    for (const locale of ["ja", "en", "zh"] as const) {
      expect(parseCorrectionNotes("## Example section\n\nBody unique to fast-path test.", locale))
        .toEqual({ entries: [], errors: [] });
    }
    expect(parseCalls.mock.calls.length - before).toBe(0);
  });
  it.each([
    ["en", "## Corrections"],
    ["en", "Corrections\n-----------"],
    ["en", "## C&#111;rrections"],
    ["ja", "## &#x8a02;正内容"],
    ["zh", "## &#26356;正說明"],
  ] as const)("uses full Markdown semantics for %s: %s", (locale, heading) => {
    const before = parseCalls.mock.calls.length;
    const result = parseCorrectionNotes(heading + "\n\n### 2026-12-20\n\n- Complete note with [source](https://docs.aws.amazon.com/).", locale);
    expect(result.errors).toEqual([]);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0].date).toBe("2026-12-20");
    expect(parseCalls.mock.calls.length - before).toBe(1);
  });
  it("preserves complete diagnostics in an entity-encoded section", () => {
    expect(parseCorrectionNotes("## C&#111;rrections\n\n### 2026-02-30\n\n- Bad date.", "en").errors)
      .toContain("invalid-entry-date:2026-02-30");
  });
  it("does not interpret a literal heading in a fenced example as a correction", () => {
    expect(parseCorrectionNotes("~~~md\n## Corrections\n\n### 2026-12-20\n\n- Example only.\n~~~", "en"))
      .toEqual({ entries: [], errors: [] });
  });
  it("still delegates ambiguous ampersand input even with no heading", () => {
    const before = parseCalls.mock.calls.length;
    expect(parseCorrectionNotes("## Another heading\n\nR&amp;D", "en")).toEqual({ entries: [], errors: [] });
    expect(parseCalls.mock.calls.length - before).toBe(1);
  });
  it("keeps skipped results independent of caller mutation", () => {
    const body = "## No matching heading\n\nDistinct cache mutation fixture.";
    const first = parseCorrectionNotes(body, "zh");
    first.errors.push("corrupted");
    expect(parseCorrectionNotes(body, "zh")).toEqual({ entries: [], errors: [] });
  });
});
