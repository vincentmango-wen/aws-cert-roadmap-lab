import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GroupedPagination } from "../../shared/GroupedPagination";

const labels = {
  nav: "Pagination",
  page: (page: number) => `Page ${page}`,
  group: (direction: "previous" | "next", start: number, end: number) => ({
    text: `Pages ${start}–${end}`,
    aria: `Go to ${direction} group starting at ${start}`,
  }),
};

describe("grouped pagination markup", () => {
  it("renders nothing for zero or one page", () => {
    for (const totalPages of [0, 1]) {
      expect(renderToStaticMarkup(<GroupedPagination currentPage={1} totalPages={totalPages}
        labels={labels} navigation={{ onPageChange: () => {} }} />)).toBe("");
    }
  });

  it("keeps group buttons first in DOM order and only renders existing numbers", () => {
    const html = renderToStaticMarkup(<GroupedPagination currentPage={21} totalPages={21}
      labels={labels} navigation={{ onPageChange: () => {} }} />);
    expect(html.match(/<button /g)).toHaveLength(2);
    expect(html).toContain('aria-current="page"');
    expect(html.indexOf("previous group starting at 11")).toBeLessThan(html.indexOf('aria-label="Page 21"'));
    expect(html).not.toContain("next group");
    expect(html).not.toContain("disabled");
    expect(html).not.toContain('rel="');
  });

  it("can render real links without inventing URLs or rel metadata", () => {
    const html = renderToStaticMarkup(<GroupedPagination currentPage={1} totalPages={11}
      labels={labels} navigation={{ hrefForPage: (page) => page === 1 ? "/list" : `/list/page/${page}` }} />);
    expect(html).toContain('href="/list/page/11"');
    expect(html).toContain('href="/list"');
    expect(html).not.toContain("previous group");
    expect(html).not.toContain("<button");
    expect(html).not.toContain('rel="');
  });
});
