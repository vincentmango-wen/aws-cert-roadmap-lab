type Entry = { postId: string; slug: string; published: boolean };
type Localized = {
  confirmedForComments: boolean;
  frontmatter: Entry & { noIndex: boolean };
  content: string;
};

export function isBlogPostId(id: string): boolean {
  return /^blog-[0-9]{3,6}$/.test(id);
}

export function isCommentableBlogTranslation(
  localePublished: boolean,
  entry: Entry,
  localized: Localized | null,
): boolean {
  return Boolean(localePublished && entry.published && isBlogPostId(entry.postId)
    && localized?.confirmedForComments && localized.frontmatter.published && !localized.frontmatter.noIndex
    && localized.frontmatter.postId === entry.postId && localized.frontmatter.slug === entry.slug
    && localized.content.trim());
}
