// Shared, dormant membership gate. No public routes or callers are enabled in Gate A.
export function isMembershipEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MEMBERSHIP_ENABLED === "true";
}

// Independent member-origin build is a separate target, never inferred from the URL.
export function isMemberBuild(): boolean {
  return isMembershipEnabled() && process.env.NEXT_PUBLIC_MEMBERSHIP_BUILD_TARGET === "member";
}
