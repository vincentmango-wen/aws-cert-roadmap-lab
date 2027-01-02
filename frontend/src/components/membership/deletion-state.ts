// Presentation states only. The future authenticated service owns deletion and
// supplies authoritative outcomes; this reducer never contacts or mutates it.
export type DeletionState =
  | "idle"
  | "confirming"
  | "submitting"
  | "accepted"
  | "unknown"
  | "rejected"
  | "completed";

export type DeletionAction =
  | "open"
  | "cancel"
  | "confirm"
  | "accepted"
  | "unknown"
  | "rejected"
  | "verified-complete";

export function transitionDeletion(state: DeletionState, action: DeletionAction): DeletionState {
  if ((state === "idle" || state === "rejected") && action === "open") return "confirming";
  if (state === "confirming") {
    if (action === "cancel") return "idle";
    if (action === "confirm") return "submitting";
  }
  if (state === "submitting" && (action === "accepted" || action === "unknown" || action === "rejected")) {
    return action;
  }
  if ((state === "accepted" || state === "unknown") && action === "verified-complete") return "completed";
  return state;
}

export function hidesMemberContent(state: DeletionState): boolean {
  return state === "submitting" || state === "accepted" || state === "unknown" || state === "completed";
}
