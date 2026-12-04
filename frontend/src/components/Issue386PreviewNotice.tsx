import { isIssue386Preview, issue386PreviewDate } from "@/contents/issue-386-preview";

export function Issue386PreviewNotice() {
  if (!isIssue386Preview()) return null;
  return (
    <aside data-issue-386-preview className="mx-auto my-4 max-w-6xl rounded border border-amber-400 bg-amber-50 p-4 text-sm text-slate-900">
          <p lang="zh-Hant">未發布內容預覽：SQS 比較與 WAF 公告僅供審閱；其顯示日期 {issue386PreviewDate} 為測試日期，不是正式發布日期。</p>
          <p lang="en">Unpublished content preview: the SQS comparison and WAF announcement are for review only. Their displayed date {issue386PreviewDate} is a fixture, not an approved publication date.</p>
          <p lang="ja">未公開コンテンツのプレビュー：SQS 比較と WAF 告知はレビュー用です。表示日 {issue386PreviewDate} はテスト用であり、正式な公開日ではありません。</p>
        </aside>
  );
}
