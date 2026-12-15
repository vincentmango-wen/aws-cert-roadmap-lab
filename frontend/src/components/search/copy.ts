export const searchCopy = {
  en: {
    title: "Search", hint: "Find AWS lessons, glossary entries, architecture guides, and practice questions.",
    label: "Keyword", example: "e.g. Amazon S3", submit: "Search", loading: "Loading search…",
    empty: "Enter at least two characters to search.", error: "Search couldn’t load. Please try again.",
    none: "No results. Try a different keyword or AWS service name.",
    results: (shown: number, total: number) => `Showing ${shown} of ${total} results`,
    types: { blog: "Blog", comparison: "Comparison", architecture: "Architecture", term: "Glossary", question: "Practice question" },
  },
  ja: {
    title: "検索", hint: "AWS の記事、用語、構成例、練習問題を検索できます。",
    label: "キーワード", example: "例：Amazon S3", submit: "検索", loading: "検索データを読み込み中…",
    empty: "キーワードを2文字以上入力してください。", error: "検索データを読み込めません。もう一度お試しください。",
    none: "該当する項目がありません。別のキーワードや AWS サービス名を試してください。",
    results: (shown: number, total: number) => `${total}件中 ${shown}件を表示`,
    types: { blog: "ブログ", comparison: "サービス比較", architecture: "構成例", term: "用語", question: "練習問題" },
  },
  zh: {
    title: "搜尋", hint: "搜尋 AWS 教學文章、術語、架構範例與模擬題。",
    label: "關鍵字", example: "例如：Amazon S3", submit: "搜尋", loading: "正在載入搜尋資料…",
    empty: "輸入至少兩個字元即可搜尋。", error: "目前無法載入搜尋資料，請再試一次。",
    none: "沒有符合的結果。試試其他關鍵字或 AWS 服務名稱。",
    results: (shown: number, total: number) => `共 ${total} 筆，顯示 ${shown} 筆`,
    types: { blog: "部落格", comparison: "服務比較", architecture: "架構", term: "術語", question: "模擬題" },
  },
};
