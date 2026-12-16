import { describe, expect, it } from "vitest";
import { isExamCode } from "../../certifications/exam-codes";
import { blogPosts } from "@/contents/blog/blogPosts";
import { getBlogDisplayTags } from "../blog-tag-display";

describe("blog exam tag presentation", () => {
  it("normalizes only explicit version aliases without touching filter values", () => {
    const post = { tags: ["clf-c02", " CLF-C02 ", "cloud-practitioner", "S3"], examCodes: ["CLF-C02"] };
    expect(getBlogDisplayTags(post)).toEqual([
      { label: "CLF-C02", code: "CLF-C02" },
      { label: "cloud-practitioner", code: undefined },
      { label: "S3", code: undefined },
    ]);
    expect(post.tags).toEqual(["clf-c02", " CLF-C02 ", "cloud-practitioner", "S3"]);
  });

  it("keeps explicit mappings known and unique across the shared post registry", () => {
    expect(blogPosts.find(({postId}) => postId === "blog-016")?.examCodes).toEqual(["CLF-C02", "SAA-C03"]);
    for (const { examCodes = [] } of blogPosts) {
      expect(examCodes.every(isExamCode)).toBe(true);
      expect(new Set(examCodes).size).toBe(examCodes.length);
    }
  });
});
