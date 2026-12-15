import { errorResponse } from "@/lib/api-response";

// API routes must not pre-render.
export const dynamic = "force-dynamic";

/**
 * Intentionally gone. RemitX is non-custodial: the server must never
 * receive, create, or sign with a user's secret key.
 */
export async function POST() {
  return errorResponse(
    "Server-side wallet creation is disabled. Connect your own Stellar testnet wallet instead.",
    410
  );
}
