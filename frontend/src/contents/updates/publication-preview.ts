/** The production export never emits an editorial pending label. */
export function isPublicationPreview(): boolean {
  return process.env.VERCEL_ENV === "preview" || process.env.NODE_ENV === "development";
}
