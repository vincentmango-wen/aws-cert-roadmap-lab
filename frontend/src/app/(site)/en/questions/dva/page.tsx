import { DvaQuestionsPage, dvaListMetadata } from "../../../questions/dva-page-data";

const locale = "en" as const;

export const metadata = dvaListMetadata(locale);

export default function DvaPracticeQuestions() {
  return <DvaQuestionsPage locale={locale} />;
}
