/** Public base URL for metadata, robots and sitemap.
 * Set NEXT_PUBLIC_APP_URL to the real deployment origin. The fallback is the
 * Vercel deployment named in the proxy allowlist, not an unverified domain. */
export const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://remitx.vercel.app"
).replace(/\/$/, "");
