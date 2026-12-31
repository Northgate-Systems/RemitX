import { Redis } from "@upstash/redis";
import type { SecurityStore } from "./types";

export class UpstashSecurityStore implements SecurityStore {
  private redis: Redis;

  constructor(redis?: Redis) {
    if (redis) {
      this.redis = redis;
      return;
    }

    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) {
      throw new Error(
        "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required."
      );
    }

    this.redis = new Redis({ url, token });
  }

  async incr(key: string, ttlMs: number): Promise<number> {
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
      throw new Error("TTL must be a positive safe integer.");
    }

    const script = `
      local count = redis.call("INCR", KEYS[1])

      if count == 1 then
        redis.call("PEXPIRE", KEYS[1], ARGV[1])
      end

      return count
    `;

    const result = await this.redis.eval(
      script,
      [key],
      [ttlMs]
    );

    return Number(result);
  }

  async setIfAbsent(
    key: string,
    value: string,
    ttlMs: number
  ): Promise<boolean> {
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
      throw new Error("TTL must be a positive safe integer.");
    }

    const result = await this.redis.set(key, value, {
      nx: true,
      px: ttlMs,
    });

    return result === "OK";
  }

  async set(
    key: string,
    value: string,
    ttlMs: number
  ): Promise<void> {
    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
      throw new Error("TTL must be a positive safe integer.");
    }

    await this.redis.set(key, value, { px: ttlMs });
  }

  async get(key: string): Promise<string | null> {
    return this.redis.get<string>(key);
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }
}