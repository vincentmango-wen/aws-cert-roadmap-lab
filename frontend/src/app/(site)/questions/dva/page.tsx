import { DvaQuestionsPage, dvaListMetadata } from "../dva-page-data";

const locale = "ja" as const;

export const metadata = dvaListMetadata(locale);

export default function DvaPracticeQuestions() {
  return <DvaQuestionsPage locale={locale} />;
}
