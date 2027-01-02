import { afterEach, describe, expect, it, vi } from "vitest";
import { isMembershipEnabled, isMemberBuild } from "./membership-feature";

afterEach(() => vi.unstubAllEnvs());

describe("dormant membership feature contract", () => {
  it.each([undefined, "", "false", "1", "TRUE", " true ", "on"])("fails closed for %s", (flag) => {
    vi.stubEnv("NEXT_PUBLIC_MEMBERSHIP_ENABLED", flag);
    vi.stubEnv("NEXT_PUBLIC_MEMBERSHIP_BUILD_TARGET", "member");
    expect(isMembershipEnabled()).toBe(false);
    expect(isMemberBuild()).toBe(false);
  });

  it("requires exact true and an explicit member target for the independent build", () => {
    vi.stubEnv("NEXT_PUBLIC_MEMBERSHIP_ENABLED", "true");
    vi.stubEnv("NEXT_PUBLIC_MEMBERSHIP_BUILD_TARGET", undefined);
    expect(isMembershipEnabled()).toBe(true);
    expect(isMemberBuild()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_MEMBERSHIP_BUILD_TARGET", "member");
    expect(isMemberBuild()).toBe(true);
  });
});
