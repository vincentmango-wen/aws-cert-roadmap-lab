"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactElement } from "react";
import type { Locale } from "@/i18n/locales";
import { membershipCopy } from "./copy";
import { hidesMemberContent } from "./deletion-state";
import type { DeletionAction, DeletionState } from "./deletion-state";

const control = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-3 py-2 text-center text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900";
const normalControl = `${control} border border-slate-300 bg-white text-slate-900 hover:bg-slate-50`;
const primaryControl = `${control} bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-white`;
const destructiveControl = `${control} bg-red-700 text-white hover:bg-red-800 focus-visible:outline-white`;

type MembershipHeaderProps = { locale: Locale } & (
  | { state: "off" | "checking" | "deletion-pending" }
  | { state: "signed-out"; onSignIn: () => void }
  | { state: "signed-in"; onOpenMyPage: () => void; onSignOut: () => void }
);

/**
 * A dormant, presentational header row. The approved membership shell will
 * choose whether to mount it after #692 supplies its actual flag/session.
 * No production routes, requests, or artificial authenticated states here.
 */
export function MembershipHeader(props: MembershipHeaderProps): ReactElement | null {
  if (props.state === "off") return null;
  const copy = membershipCopy[props.locale];
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-[60px] w-full max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2 sm:px-6 lg:px-8">
        {props.state === "checking" ? (
          <p role="status" className="text-sm font-medium text-slate-700">{copy.checking}</p>
        ) : props.state === "deletion-pending" ? (
          <p role="status" className="text-sm font-semibold text-slate-900">{copy.pendingTitle}</p>
        ) : props.state === "signed-out" ? (
          <>
            <span className="text-sm font-semibold text-slate-600">{copy.member}</span>
            <button type="button" className={`${primaryControl} ml-auto`} onClick={props.onSignIn}>{copy.signIn}</button>
          </>
        ) : props.state === "signed-in" ? (
          <>
            <span className="text-sm font-semibold text-slate-600">{copy.signedIn}</span>
            <div className="ml-auto flex flex-wrap justify-end gap-2">
              <button type="button" className={primaryControl} onClick={props.onOpenMyPage}>{copy.myPage}</button>
              <button type="button" className={normalControl} onClick={props.onSignOut}>{copy.signOut}</button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

type ConfirmationProps = {
  locale: Locale;
  onCancel: () => void;
  onConfirm: () => void;
};

function DeletionConfirmation({ locale, onCancel, onConfirm }: ConfirmationProps): ReactElement {
  const copy = membershipCopy[locale];
  const titleId = useId();
  const bodyId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmedRef = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(event) => {
        event.preventDefault();
        if (!confirmedRef.current) onCancel();
      }}
      className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[520px] overflow-y-auto rounded-xl border border-slate-300 bg-white p-4 text-slate-950 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 id={titleId} className="text-xl font-bold">{copy.confirmTitle}</h2>
      <p id={bodyId} className="mt-3 text-sm leading-relaxed text-slate-700">{copy.confirmBody}</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button ref={cancelRef} type="button" className={normalControl} onClick={() => {
          if (!confirmedRef.current) onCancel();
        }}>{copy.cancel}</button>
        <button type="button" className={destructiveControl} onClick={() => {
          // Keep a rapid double click from dispatching another confirmation
          // while the controlling view transitions to submitting.
          if (confirmedRef.current) return;
          confirmedRef.current = true;
          onConfirm();
        }}>{copy.confirmDelete}</button>
      </div>
    </dialog>
  );
}

type MyPageFrameProps = {
  locale: Locale;
  deletionState: DeletionState;
  onSignOut: () => void;
  onDeletionAction: (action: Extract<DeletionAction, "open" | "cancel" | "confirm">) => void;
  onBackHome: () => void;
};

const exams = ["CLF-C02", "SAA-C03", "AIF-C01", "DVA-C03"] as const;

/**
 * Approved frame only: no real counts, Sittings, identity information or
 * account APIs. Later issues populate the placeholders through their contracts.
 * The controlling shell must handle the deletion reducer and verified outcomes.
 */
export function MyPageFrame({ locale, deletionState, onSignOut, onDeletionAction, onBackHome }: MyPageFrameProps): ReactElement {
  const copy = membershipCopy[locale];
  const deleteButton = useRef<HTMLButtonElement>(null);
  const previousState = useRef(deletionState);
  useEffect(() => {
    if (previousState.current === "confirming" && deletionState === "idle") {
      deleteButton.current?.focus();
    }
    previousState.current = deletionState;
  }, [deletionState]);

  if (hidesMemberContent(deletionState)) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div role="status">
          <h1 className="text-xl font-bold">{deletionState === "completed" ? copy.done : copy.pendingTitle}</h1>
          {deletionState === "accepted" && <p className="mt-3 text-sm leading-relaxed text-slate-700">{copy.pendingBody}</p>}
          {deletionState === "unknown" && <p className="mt-3 text-sm leading-relaxed text-slate-700">{copy.unknown}</p>}
        </div>
        <button type="button" onClick={onBackHome} className={`${normalControl} mt-4 w-full sm:w-auto`}>{copy.backHome}</button>
      </section>
    );
  }

  return (
    <div className="space-y-6 text-slate-950">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{copy.myPage}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{copy.intro}</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{copy.history}</h2>
        <p className="text-sm text-slate-600">{copy.historyPlaceholder}</p>
        <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
          {exams.map((exam) => (
            <div key={exam} className="min-w-0 rounded-lg border border-slate-200 bg-white p-3">
              <h3 className="font-bold">{exam}</h3>
              <dl className="mt-2 space-y-2 text-sm text-slate-600">
                {[copy.attempts, copy.correct, copy.wrong].map((label) => (
                  <div key={label} className="flex min-w-0 items-baseline justify-between gap-1">
                    <dt className="min-w-0 break-words">{label}</dt>
                    <dd className="shrink-0 font-semibold">—</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{copy.sittings}</h2>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-sm text-slate-600">{copy.sittingPlaceholder}</p>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
            {copy.sittingFields.map((field) => <li key={field}>{field}</li>)}
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{copy.account}</h2>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <button type="button" className={`${normalControl} w-full sm:w-auto`} onClick={onSignOut}>{copy.signOut}</button>
        </div>
        <div className="rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-sm leading-relaxed text-red-800">{copy.danger}</p>
          {deletionState === "rejected" && <p role="alert" className="mt-2 text-sm text-red-800">{copy.rejected}</p>}
          <button ref={deleteButton} type="button" data-action="delete-account" className={`${destructiveControl} mt-3 w-full sm:w-auto`} onClick={() => onDeletionAction("open")}>{copy.deleteAccount}</button>
        </div>
      </section>

      {deletionState === "confirming" && (
        <DeletionConfirmation locale={locale} onCancel={() => onDeletionAction("cancel")} onConfirm={() => onDeletionAction("confirm")} />
      )}
    </div>
  );
}
