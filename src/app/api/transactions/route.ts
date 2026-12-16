import { NextRequest } from "next/server";
import { data } from "@/lib/data";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";

// API routes must not pre-render
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const rawLimit = Number(searchParams.get("limit") ?? "50");
    const rawOffset = Number(searchParams.get("offset") ?? "0");
    if (!Number.isInteger(rawLimit) || !Number.isInteger(rawOffset) || rawLimit < 1 || rawOffset < 0) {
      return errorResponse("limit and offset must be non negative integers", 400);
    }
    const limit = Math.min(rawLimit, 100);
    const offset = Math.min(rawOffset, 100000);

    const { transactions, total } = await data.transactions.findByUserId(user.id, {
      limit,
      offset,
    });

    return successResponse({
      transactions,
      total,
      limit,
      offset,
    });
  } catch (err) {
    console.error("Transactions fetch error:", err);
    return errorResponse("Failed to fetch transactions", 500);
  }
}
