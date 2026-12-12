import type { QuestionCategorySummary } from "@/types/question";

const labelColor = {
  saa: "text-emerald-200",
  clf: "text-blue-200",
  aif: "text-violet-800",
} as const;

type QuestionDomainCountTilesProps = {
  summaries: readonly Pick<QuestionCategorySummary, "category" | "label" | "count">[];
  variant: keyof typeof labelColor;
  unit: string;
};

export function QuestionDomainCountTiles({
  summaries,
  variant,
  unit,
}: QuestionDomainCountTilesProps) {
  const isAif = variant === "aif";

  return (
    <div className={`mt-8 grid gap-4 sm:grid-cols-2 ${isAif ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
      {summaries.map(({ category, label, count }) => (
        <div
          key={category}
          className={isAif
            ? "flex flex-col justify-between rounded-2xl border border-violet-200 bg-white p-4"
            : "rounded-2xl border border-white/10 bg-white/5 p-4"}
        >
          <p className={`text-sm font-semibold ${labelColor[variant]}`}>{label}</p>
          <p className={isAif ? "mt-2 text-3xl font-bold text-violet-950" : "mt-2 text-3xl font-bold"}>
            {count}
            {unit && (
              <span className={`ml-1 text-base font-semibold ${isAif ? "text-violet-700" : "text-slate-300"}`}>
                {unit}
              </span>
            )}
          </p>
        </div>
      ))}
    </div>
  );
}
