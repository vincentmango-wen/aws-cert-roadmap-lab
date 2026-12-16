import { getExamTagPalette } from "./exam-codes";

type ExamTagProps = {
  code: string;
  size?: "regular" | "compact";
};

export function ExamTag({ code, size = "regular" }: ExamTagProps) {
  const palette = getExamTagPalette(code);
  if (!palette) return null;

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border border-transparent font-semibold ${size === "compact" ? "px-[7px] py-px text-[12px] leading-[16px]" : "px-[9px] py-[2px] text-[13px] leading-[18px]"}`}
      style={{ backgroundColor: palette.background, color: palette.foreground }}
    >
      {code}
    </span>
  );
}
