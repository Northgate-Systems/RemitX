import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getRate, RateUnavailableError } from "@/lib/rates";
import { rateQuerySchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/api-response";

// See note in src/app/api/health/route.ts; API routes must not pre-render.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // Real rate sources only; unavailable is reported, never invented.
    const user = await getCurrentUser();
    if (user) {
      const { from, to } = rateQuerySchema.parse({
        from: request.nextUrl.searchParams.get("from"),
        to: request.nextUrl.searchParams.get("to"),
      });

      const result = await getRate(from.toUpperCase(), to.toUpperCase());

      return successResponse({
        rate: result.rate,
        fromAsset: result.fromAsset,
        toAsset: result.toAsset,
        fetchedAt: result.fetchedAt,
        source: result.source,
      });
    }

    return errorResponse("Unauthorized", 401);
  } catch (err) {
    if (err instanceof RateUnavailableError) return errorResponse(err.message, 503);
    console.error("Rate fetch error:", err);
    return errorResponse("Failed to fetch exchange rate", 500);
  }
}
