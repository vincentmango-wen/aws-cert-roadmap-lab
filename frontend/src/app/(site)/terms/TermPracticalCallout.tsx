import { filterValidOfficialDocs } from "@/lib/official-doc";
import type { OfficialDoc } from "@/types/official-doc";
import type { PracticalCallout } from "./term-detail-data";

export function TermPracticalCallout({
  callout,
  officialDocs,
}: {
  callout: PracticalCallout;
  officialDocs?: OfficialDoc[];
}) {
  const headingId = "term-practical-callout-heading";
  const approvedUrls = new Set(filterValidOfficialDocs(officialDocs).map((doc) => doc.url));
  const references = callout.references?.filter((doc) => approvedUrls.has(doc.url)) ?? [];

  return (
    <aside
      aria-labelledby={headingId}
      data-term-practical-callout=""
      className="rounded-xl border border-amber-300 border-l-4 border-l-amber-700 bg-amber-50 px-3 py-3.5 sm:px-6 sm:py-5"
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="grid size-6 shrink-0 place-items-center rounded-full border border-amber-700 font-bold leading-none text-amber-900"
        >
          !
        </span>
        <h3 id={headingId} className="text-[17px] leading-[1.42] font-bold text-slate-900 sm:text-[19px]">
          {callout.title}
        </h3>
      </div>
      <ul role="list" className="mt-2 divide-y divide-amber-200 border-b border-amber-200 sm:mt-3.5">
        {callout.milestones.map(({ date, text }) => (
          <li key={date} className="grid gap-0.5 py-2 text-sm leading-relaxed text-slate-700 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3 sm:text-[15px]">
            <time dateTime={date} className="font-bold whitespace-nowrap text-amber-900 tabular-nums">
              {date}
            </time>
            <span>{text}</span>
          </li>
        ))}
      </ul>
      {callout.note ? (
        <p className="mt-2.5 text-[13px] leading-relaxed text-amber-900 sm:text-sm">{callout.note}</p>
      ) : null}
      <div className="mt-2.5 sm:mt-3">
        <h4 className="mb-1 text-[15px] font-bold text-slate-900">{callout.actionTitle}</h4>
        <p className="text-[13px] leading-relaxed text-slate-700 sm:text-[15px]">{callout.actionText}</p>
      </div>
      {references.length ? (
        <div className="mt-1 flex flex-wrap gap-x-4 sm:gap-x-5">
          {references.map((doc) => (
            <a
              key={doc.url}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-[13px] font-bold text-blue-700 underline underline-offset-3 hover:text-blue-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:text-sm"
            >
              {doc.label}
            </a>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
