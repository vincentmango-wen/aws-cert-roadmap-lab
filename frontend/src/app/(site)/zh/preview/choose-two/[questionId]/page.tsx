import { previewMetadata, previewParams, renderChooseTwoPreview } from "@/preview/choose-two/page";

const LOCALE = "zh" as const;
export const dynamicParams = false;
export const metadata = previewMetadata(LOCALE);

export function generateStaticParams() {
  return previewParams(LOCALE);
}

export default function ChooseTwoPreview({ params }: { params: Promise<{ questionId: string }> }) {
  return renderChooseTwoPreview(LOCALE, params);
}
