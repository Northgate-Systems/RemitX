import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

/**
 * Demo session marker only. Earlier builds generated 100,000 fabricated
 * transfers, corridors, rates and hashes here and served them as platform
 * activity. That is deleted: demo users see their own seeded local records
 * and real testnet lookups, or an honest empty or unavailable state.
 */
const DEMO_COOKIE = "remitx_demo";
export async function isDemoRequest(): Promise<boolean> {
  try { return (await cookies()).get(DEMO_COOKIE)?.value === "1"; } catch { return false; }
}
export function isDemoRequestFromReq(request: NextRequest): boolean {
  return request.cookies.get(DEMO_COOKIE)?.value === "1";
}
export function setDemoCookie(response: NextResponse): NextResponse {
  response.cookies.set(DEMO_COOKIE, "1", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return response;
}
export function clearDemoCookie(response: NextResponse): NextResponse {
  response.cookies.set(DEMO_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
export { DEMO_COOKIE };
