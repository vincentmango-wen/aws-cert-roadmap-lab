import type { BlogPostMeta } from "@/types/blog";

const EXAM_ALIASES: ReadonlyMap<string, string> = new Map([
  ["clf-c02", "CLF-C02"],
  ["saa-c03", "SAA-C03"],
  ["aif-c01", "AIF-C01"],
]);

export function canonicalBlogExamCode(tag: string): string | undefined {
  return EXAM_ALIASES.get(tag.trim().toLowerCase());
}

export function getBlogDisplayTags(post: Pick<BlogPostMeta, "tags" | "examCodes">) {
  const displayedCodes = new Set(post.examCodes ?? []);
  return [
    ...Array.from(displayedCodes, (code) => ({ label: code, code })),
    ...post.tags.flatMap((tag) =>
      displayedCodes.has(canonicalBlogExamCode(tag) ?? "")
        ? []
        : [{ label: tag, code: undefined }],
    ),
  ];
}
