
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  checkAccountLockout,
  recordFailedLogin,
  resetLoginAttempts,
} from "../security";

describe("shared login lockout", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not lock an IP before five failed attempts", async () => {
    const ip = "192.0.2.1";

    for (let i = 0; i < 4; i++) {
      const result = await recordFailedLogin(ip);
      expect(result.locked).toBe(false);
    }

    expect(await checkAccountLockout(ip)).toEqual({
      locked: false,
      retryAfterMs: 0,
    });
  });

  it("starts a cooldown after five failed attempts", async () => {
    const ip = "192.0.2.2";

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    const result = await checkAccountLockout(ip);

    expect(result.locked).toBe(true);
    expect(result.retryAfterMs).toBeGreaterThan(0);
    expect(result.retryAfterMs).toBeLessThanOrEqual(60_000);
  });

  it("increases cooldown to five minutes after ten failed attempts", async () => {
    vi.useFakeTimers();

    const ip = "192.0.2.6";

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    vi.advanceTimersByTime(60_001);
    expect((await checkAccountLockout(ip)).locked).toBe(false);

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    const result = await checkAccountLockout(ip);

    expect(result.locked).toBe(true);
    expect(result.retryAfterMs).toBeGreaterThan(4 * 60_000);
    expect(result.retryAfterMs).toBeLessThanOrEqual(5 * 60_000);
  });

  it("increases cooldown to fifteen minutes after fifteen failed attempts", async () => {
    vi.useFakeTimers();

    const ip = "192.0.2.7";

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    vi.advanceTimersByTime(60_001);
    await checkAccountLockout(ip);

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    vi.advanceTimersByTime(5 * 60_000 + 1);
    await checkAccountLockout(ip);

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    const result = await checkAccountLockout(ip);

    expect(result.locked).toBe(true);
    expect(result.retryAfterMs).toBeGreaterThan(14 * 60_000);
    expect(result.retryAfterMs).toBeLessThanOrEqual(15 * 60_000);
  });

  it("applies a one-hour cooldown after twenty failed attempts", async () => {
    vi.useFakeTimers();

    const ip = "192.0.2.8";

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    vi.advanceTimersByTime(60_001);
    await checkAccountLockout(ip);

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    vi.advanceTimersByTime(5 * 60_000 + 1);
    await checkAccountLockout(ip);

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    vi.advanceTimersByTime(15 * 60_000 + 1);
    await checkAccountLockout(ip);

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    const result = await checkAccountLockout(ip);

    expect(result.locked).toBe(true);
    expect(result.retryAfterMs).toBeGreaterThan(59 * 60_000);
    expect(result.retryAfterMs).toBeLessThanOrEqual(60 * 60_000);
  });

  it("keeps different IP addresses independent", async () => {
    const firstIp = "192.0.2.3";
    const secondIp = "192.0.2.4";

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(firstIp);
    }

    expect((await checkAccountLockout(firstIp)).locked).toBe(true);
    expect((await checkAccountLockout(secondIp)).locked).toBe(false);
  });

  it("resets failed attempts after successful login", async () => {
    const ip = "192.0.2.5";

    for (let i = 0; i < 5; i++) {
      await recordFailedLogin(ip);
    }

    await resetLoginAttempts(ip);

    expect(await checkAccountLockout(ip)).toEqual({
      locked: false,
      retryAfterMs: 0,
    });
  });
});
