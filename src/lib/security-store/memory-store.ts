import type { SecurityStore } from "./types";

interface StoreEntry {
  value: string;
  expiresAt: number;
}

export class MemorySecurityStore implements SecurityStore {
  private store = new Map<string, StoreEntry>();

  private validateTtl(ttlMs: number): void {
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
      throw new Error("TTL must be a positive safe integer.");
    }
  }

  async incr(key: string, ttlMs: number): Promise<number> {
    this.validateTtl(ttlMs);

    const now = Date.now();
    const existing = this.store.get(key);

    if (!existing || existing.expiresAt <= now) {
      this.store.set(key, {
        value: "1",
        expiresAt: now + ttlMs,
      });

      return 1;
    }

    const nextValue = Number(existing.value) + 1;

    this.store.set(key, {
      ...existing,
      value: String(nextValue),
    });

    return nextValue;
  }

  async setIfAbsent(
    key: string,
    value: string,
    ttlMs: number
  ): Promise<boolean> {
    this.validateTtl(ttlMs);

    const existing = this.store.get(key);

    if (existing && existing.expiresAt > Date.now()) {
      return false;
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });

    return true;
  }

  async set(
    key: string,
    value: string,
    ttlMs: number
  ): Promise<void> {
    this.validateTtl(ttlMs);

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  async get(key: string): Promise<string | null> {
    const existing = this.store.get(key);

    if (!existing || existing.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }

    return existing.value;
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }
}