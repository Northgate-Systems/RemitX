import { describe, it, expect } from "vitest";
import { isDemoLoginEnabled } from "../demo-login-gate";

describe("demo login gate", () => {
  it("is enabled in production when the env var is unset (regression: advertised demo button returned Not found)", () => {
    expect(isDemoLoginEnabled({ NODE_ENV: "production" })).toBe(true);
  });

  it("is enabled when explicitly set to true", () => {
    expect(
      isDemoLoginEnabled({ NODE_ENV: "production", REMITX_ENABLE_DEMO_LOGIN: "true" })
    ).toBe(true);
  });

  it("is disabled only by the explicit false kill switch", () => {
    expect(
      isDemoLoginEnabled({ NODE_ENV: "production", REMITX_ENABLE_DEMO_LOGIN: "false" })
    ).toBe(false);
    expect(isDemoLoginEnabled({ REMITX_ENABLE_DEMO_LOGIN: " False " })).toBe(false);
  });

  it("is enabled in development when unset", () => {
    expect(isDemoLoginEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(isDemoLoginEnabled({})).toBe(true);
  });
});
