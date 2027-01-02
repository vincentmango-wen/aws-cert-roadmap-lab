import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Header } from "@/components/layout/Header";
import type { Locale } from "@/i18n/locales";
import { MembershipHeader, MyPageFrame } from "../MembershipUi";
import { transitionDeletion } from "../deletion-state";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
const noAction = () => undefined;
type CopyCase = [
  locale: Locale,
  member: string,
  signIn: string,
  myPage: string,
  signOut: string,
  history: string,
  sitting: string,
  deleteAccount: string,
  cancel: string,
  confirm: string,
  googleAccount: string,
  pending: string,
  accepted: string,
  unknown: string,
  done: string,
];

const cases: CopyCase[] = [
  ["zh", "免費會員", "使用 Google 帳號登入", "我的頁面", "登出", "公開題庫作答紀錄", "模擬試驗應試紀錄", "刪除帳號", "取消", "永久刪除帳號", "你的 Google 帳號不會被刪除。", "正在處理帳號刪除", "已收到刪除要求。", "無法確認帳號刪除是否已開始。", "本站會員帳號及所有紀錄已刪除。"],
  ["ja", "無料会員", "Google アカウントでログイン", "マイページ", "ログアウト", "公開問題集の解答履歴", "模擬試験の受験履歴", "アカウント削除", "キャンセル", "完全に削除する", "Google アカウントは削除されません。", "アカウントを削除しています", "削除リクエストを受け付けました。", "削除処理が開始されたか確認できません。", "本サイトの会員アカウントとすべての履歴を削除しました。"],
  ["en", "Free membership", "Sign in with Google", "My page", "Sign out", "Public Question Bank Answer History", "Mock Exam Sittings", "Delete account", "Cancel", "Permanently delete account", "Your Google Account will not be deleted.", "Account deletion in progress", "Your deletion request has been accepted.", "We could not confirm whether account deletion started.", "Your membership account and all records on this site have been deleted."],
];

function renderPage(locale: Locale, deletionState: import("../deletion-state").DeletionState) {
  return renderToStaticMarkup(<MyPageFrame locale={locale} deletionState={deletionState} onSignOut={noAction} onDeletionAction={noAction} onBackHome={noAction} />);
}

describe("membership presentation contract (no authentication or network)", () => {
  it.each(cases)("keeps the OFF header empty and original navigation untouched (%s)", (locale) => {
    expect(renderToStaticMarkup(<MembershipHeader locale={locale} state="off" />)).toBe("");
    const original = <Header blogLocales={{}} />;
    expect(renderToStaticMarkup(<>{original}<MembershipHeader locale={locale} state="off" /></>))
      .toBe(renderToStaticMarkup(original));
  });

  it.each(cases)("shows Google-only entry, then My page and sign out (%s)", (locale, member, signin, mypage, out) => {
    const signedOut = renderToStaticMarkup(<MembershipHeader locale={locale} state="signed-out" onSignIn={noAction} />);
    expect(signedOut).toContain(member);
    expect(signedOut).toContain(signin);
    expect(signedOut).not.toContain(mypage);
    expect(signedOut).not.toContain(out);
    const signedIn = renderToStaticMarkup(<MembershipHeader locale={locale} state="signed-in" onOpenMyPage={noAction} onSignOut={noAction} />);
    expect(signedIn).toContain(mypage);
    expect(signedIn).toContain(out);
    expect(signedIn).not.toContain(signin);
    expect(signedIn).toContain("min-h-11");
    expect(signedIn).not.toMatch(/type="email"|@example|https?:\/\//);
  });

  it.each(cases)("does not show sign-in, sign-out, or My page controls while session/deletion status is unresolved (%s)", (locale, _member, signin, mypage, out) => {
    for (const state of ["checking", "deletion-pending"] as const) {
      const html = renderToStaticMarkup(<MembershipHeader locale={locale} state={state} />);
      expect(html).toContain('role="status"');
      expect(html).not.toContain(signin);
      expect(html).not.toContain(mypage);
      expect(html).not.toContain(out);
      expect(html).not.toContain("<button");
    }
  });

  it.each(cases)("renders four exam placeholders and separates Sitting records (%s)", (locale, _member, _signin, mypage, out, history, sitting, del) => {
    const html = renderPage(locale, "idle");
    expect(html).toContain(mypage);
    expect(html).toContain(history);
    expect(html).toContain(sitting);
    for (const exam of ["CLF-C02", "SAA-C03", "AIF-C01", "DVA-C03"]) {
      expect(html.match(new RegExp(exam, "g"))).toHaveLength(1);
    }
    expect(html.match(/>—</g)).toHaveLength(12);
    expect(html).toContain(out);
    expect(html).toContain(del);
    expect(html).not.toContain("<dialog");
    expect(html).not.toMatch(/href=|>0<|>0%<|https?:\/\//);
  });

  it.each(cases)("requires an explicit confirmation with Cancel before irreversible deletion (%s)", (locale, _member, _signin, _mypage, _out, _history, _sitting, _del, cancel, confirm, google) => {
    const html = renderPage(locale, "confirming");
    expect(html).toContain("<dialog");
    expect(html).toContain("aria-labelledby=");
    expect(html).toContain("aria-describedby=");
    expect(html).toContain(google);
    const dialog = html.slice(html.indexOf("<dialog"));
    expect(dialog.indexOf(cancel)).toBeLessThan(dialog.indexOf(confirm));
    expect(dialog).toContain("min-h-11");
    expect(dialog).not.toContain("<form");
  });

  it.each(cases)("permits opening a new confirmation only from the definitive rejected view (%s)", (locale, _member, _signin, _mypage, _out, history) => {
    const html = renderPage(locale, "rejected");
    expect(html).toContain('role="alert"');
    expect(html).toContain(history);
    expect(html).toContain('data-action="delete-account"');
    expect(html).not.toContain("<dialog");
  });

  it.each(cases)("never shows data or completed deletion on submitting, accepted or unknown status (%s)", (locale, _member, _signin, _mypage, _out, history, sitting, del, _cancel, _confirm, _google, pending, accepted, unknown, done) => {
    for (const state of ["submitting", "accepted", "unknown"] as const) {
      const html = renderPage(locale, state);
      expect(html).toContain('role="status"');
      expect(html).toContain(pending);
      expect(html).not.toContain(history);
      expect(html).not.toContain(sitting);
      expect(html).not.toContain(done);
      expect(html).not.toContain('data-action="delete-account"');
      expect(html).not.toContain("<dialog");
      if (state === "accepted") expect(html).toContain(accepted);
      else expect(html).not.toContain(accepted);
      if (state === "unknown") expect(html).toContain(unknown);
      expect(html).not.toContain(`>${del}</button>`);
    }
    expect(renderPage(locale, "completed")).toContain(done);
    expect(renderPage(locale, "completed")).not.toContain(history);
  });
});

describe("account deletion state boundaries", () => {
  it("does not start deletion without confirmation or allow duplicate confirmation", () => {
    expect(transitionDeletion("idle", "confirm")).toBe("idle");
    expect(transitionDeletion("idle", "open")).toBe("confirming");
    expect(transitionDeletion("confirming", "cancel")).toBe("idle");
    expect(transitionDeletion("confirming", "confirm")).toBe("submitting");
    expect(transitionDeletion("submitting", "confirm")).toBe("submitting");
    expect(transitionDeletion("submitting", "cancel")).toBe("submitting");
  });

  it("distinguishes accepted, definitively rejected, and unknown results; only verified completion changes status", () => {
    expect(transitionDeletion("submitting", "accepted")).toBe("accepted");
    expect(transitionDeletion("submitting", "rejected")).toBe("rejected");
    expect(transitionDeletion("submitting", "unknown")).toBe("unknown");
    expect(transitionDeletion("accepted", "open")).toBe("accepted");
    expect(transitionDeletion("unknown", "open")).toBe("unknown");
    expect(transitionDeletion("unknown", "confirm")).toBe("unknown");
    expect(transitionDeletion("rejected", "open")).toBe("confirming");
    expect(transitionDeletion("idle", "verified-complete")).toBe("idle");
    expect(transitionDeletion("accepted", "verified-complete")).toBe("completed");
    expect(transitionDeletion("unknown", "verified-complete")).toBe("completed");
    expect(transitionDeletion("completed", "open")).toBe("completed");
  });
});
