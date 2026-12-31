import { MemorySecurityStore } from "./memory-store";
import { UpstashSecurityStore } from "./upstash-store";
import type { SecurityStore } from "./types";

let securityStore: SecurityStore | null = null;

export function getSecurityStore(): SecurityStore {
  if (securityStore) {
    return securityStore;
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    securityStore = new UpstashSecurityStore();
    return securityStore;
  }

  if (url || token) {
    throw new Error(
      "Both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be configured."
    );
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Production requires a shared security store. Configure Upstash Redis."
    );
  }

  securityStore = new MemorySecurityStore();
  return securityStore;
}