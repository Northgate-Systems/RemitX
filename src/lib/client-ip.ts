import { isIP } from "node:net";

export function getClientIp(request: Request): string {
  const isProduction = process.env.NODE_ENV === "production";

  const headerName = isProduction
    ? "x-real-ip"
    : "x-forwarded-for";

  const headerValue = request.headers.get(headerName);

  if (!headerValue) {
    return "unknown";
  }
  const ip = isProduction
    ? headerValue.trim()
    : headerValue.split(",")[0].trim();

  if (!ip || isIP(ip) === 0) {
    return "unknown";
  }

  return ip;
}