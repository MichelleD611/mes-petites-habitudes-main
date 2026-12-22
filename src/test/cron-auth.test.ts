import { describe, expect, it } from "vitest";

import { isAuthorizedVercelCron } from "@/lib/cron-auth";

describe("isAuthorizedVercelCron", () => {
  it("accepts only the configured bearer token", () => {
    expect(isAuthorizedVercelCron("Bearer secret-value", "secret-value")).toBe(true);
    expect(isAuthorizedVercelCron("secret-value", "secret-value")).toBe(false);
    expect(isAuthorizedVercelCron("Bearer wrong-value", "secret-value")).toBe(false);
  });

  it("rejects requests when no secret is configured", () => {
    expect(isAuthorizedVercelCron("Bearer secret-value", undefined)).toBe(false);
    expect(isAuthorizedVercelCron("Bearer ", "")).toBe(false);
  });
});
