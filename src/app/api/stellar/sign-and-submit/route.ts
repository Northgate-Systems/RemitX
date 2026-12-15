import { errorResponse } from "@/lib/api-response";

// API routes must not pre-render.
export const dynamic = "force-dynamic";

/**
 * Intentionally gone. RemitX is non-custodial: the server must never
 * receive, create, or sign with a user's secret key.
 */
export async function POST() {
  return errorResponse(
    "Server-side secret-key signing is disabled. Sign in your own wallet; never send a secret key to RemitX.",
    410
  );
}
