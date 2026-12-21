import type { ReactNode, Ref } from "react";
import { getPageGroup, type PageRange } from "../../lib/pagination";

type Direction = "previous" | "next";
type Navigation =
  | { onPageChange: (page: number, keyboard: boolean) => void }
  | { hrefForPage: (page: number) => string };

type Props = {
  currentPage: number;
  totalPages: number;
  labels: {
    nav: string;
    page: (page: number) => string;
    group: (direction: Direction, start: number, end: number) => { text: string; aria: string };
  };
  navigation: Navigation;
  currentPageButtonRef?: Ref<HTMLButtonElement>;
};

const controlClass = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border text-sm font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export function GroupedPagination({
  currentPage,
  totalPages,
  labels,
  navigation,
  currentPageButtonRef,
}: Props) {
  if (totalPages < 2) return null;

  const { pages, previous, next } = getPageGroup(currentPage, totalPages);

  const control = (page: number, aria: string, content: ReactNode, className: string, current = false) => {
    const props = {
      className,
      "aria-label": aria,
      "aria-current": current ? ("page" as const) : undefined,
    };
    return "hrefForPage" in navigation ? (
      <a href={navigation.hrefForPage(page)} {...props}>{content}</a>
    ) : (
      <button
        type="button"
        onClick={(event) => navigation.onPageChange(page, event.detail === 0)}
        ref={current ? currentPageButtonRef : undefined}
        {...props}
      >{content}</button>
    );
  };

  const group = (direction: Direction, range: PageRange) => {
    const copy = labels.group(direction, range.start, range.end);
    return control(
      range.start,
      copy.aria,
      <>
        {direction === "previous" && <span aria-hidden="true">‹</span>}
        {copy.text}
        {direction === "next" && <span aria-hidden="true">›</span>}
      </>,
      [
        controlClass,
        "min-w-0 border-blue-300 bg-blue-50 px-1 text-blue-800 hover:bg-blue-100",
        direction === "previous" ? "col-start-1" : "col-start-2",
      ].join(" "),
    );
  };

  return (
    <nav aria-label={labels.nav} className="mx-auto mt-6 grid w-full max-w-[660px] gap-2 rounded-2xl border border-slate-200 bg-white p-2 sm:p-3">
      {(previous || next) && (
        <div className="grid grid-cols-2 gap-2">
          {previous && group("previous", previous)}
          {next && group("next", next)}
        </div>
      )}
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-2">
        {pages.map((page) => (
          <div key={page} className="grid">
            {control(
              page,
              labels.page(page),
              page,
              [controlClass, page === currentPage
                ? "border-blue-700 bg-blue-700 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"].join(" "),
              page === currentPage,
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}
