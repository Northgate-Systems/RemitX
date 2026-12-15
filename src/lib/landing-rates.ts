/**
 * Pure helpers for the landing-page rate cards.
 *
 * A failed or malformed response for one currency must never wipe out the
 * rates that did load, or the last known value for that currency. When no
 * value has ever loaded, callers show an honest "unavailable" state instead
 * of a permanent loading indicator. No rate is ever invented here.
 */

export function parsePublicRate(json: unknown): number | null {
  if (!json || typeof json !== "object") return null;
  const data = (json as { data?: unknown }).data;
  if (!data || typeof data !== "object") return null;
  const raw = (data as { rate?: unknown }).rate;
  const rate = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

export function mergeCardRates(
  previous: Record<string, number>,
  results: ReadonlyArray<{ code: string; rate: number | null }>
): Record<string, number> {
  const next = { ...previous };
  for (const result of results) {
    if (result.rate !== null) next[result.code] = result.rate;
  }
  return next;
}
