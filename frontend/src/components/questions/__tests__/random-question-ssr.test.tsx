import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { QuestionPlayer } from "../QuestionPlayer";
import { questionPlayerLabelsByLocale, type QuestionPlayerLocale } from "../question-player-labels";
import { getPublishedQuestionByIdLocale } from "@/app/(site)/questions/question-detail-data";

function renderQuestion(
  locale: QuestionPlayerLocale,
  randomQuestionCandidateIds: readonly string[],
) {
  const question = getPublishedQuestionByIdLocale(locale, "saa-002");
  if (!question) throw new Error(`Missing fixture question for ${locale}`);

  return renderToStaticMarkup(
    <QuestionPlayer
      locale={locale}
      question={question}
      previousQuestionId="saa-001"
      nextQuestionId="saa-003"
      randomQuestionCandidateIds={randomQuestionCandidateIds}
      resolvedServices={[]}
      resolvedTerms={[]}
      resolvedComparisons={[]}
    />,
  );
}

const labels = [
  ["ja", "ランダムに出題"],
  ["en", "Random question"],
  ["zh", "隨機出題"],
] as const;

describe("random question action in initial HTML", () => {
  it.each(labels)("renders a native %s button between Back and Next", (locale, label) => {
    const nav = renderQuestion(locale, ["saa-004"]).match(
      new RegExp(`<nav[^>]*aria-label="${questionPlayerLabelsByLocale[locale].navAriaLabel}"[^>]*>(.*?)</nav>`),
    )?.[1];
    const localized = questionPlayerLabelsByLocale[locale];

    expect(nav).toMatch(new RegExp(`<button[^>]*type="button"[^>]*>${label}</button>`));
    expect(nav?.indexOf(label)).toBeGreaterThan(nav?.indexOf(localized.backToListLabel) ?? -1);
    expect(nav?.indexOf(label)).toBeLessThan(nav?.indexOf(localized.nextQuestionLabel) ?? -1);
    expect(nav).not.toContain("saa-004");
  });

  it("does not consume randomness on initial render", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    try {
      const first = renderQuestion("en", ["saa-004", "saa-005"]);
      random.mockReturnValue(0.9999);
      expect(renderQuestion("en", ["saa-004", "saa-005"])).toBe(first);
      expect(random).not.toHaveBeenCalled();
    } finally {
      random.mockRestore();
    }
  });

  it("omits the action with no alternate while keeping other navigation", () => {
    const html = renderQuestion("en", []);
    expect(html).not.toContain("Random question");
    expect(html).toContain('href="/en/questions/saa-001"');
    expect(html).toContain('href="/en/questions/saa"');
    expect(html).toContain('href="/en/questions/saa-003"');
  });
});
