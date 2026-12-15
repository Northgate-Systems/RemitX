import { describe, expect, it } from "vitest";
import { mergeCardRates, parsePublicRate } from "../landing-rates";

describe("parsePublicRate", () => {
  it("accepts a positive numeric string rate", () => {
    expect(parsePublicRate({ data: { rate: "1500.25" } })).toBe(1500.25);
  });

  it("rejects missing, malformed, and non-positive rates instead of inventing one", () => {
    expect(parsePublicRate(null)).toBeNull();
    expect(parsePublicRate({})).toBeNull();
    expect(parsePublicRate({ data: {} })).toBeNull();
    expect(parsePublicRate({ data: { rate: "not-a-rate" } })).toBeNull();
    expect(parsePublicRate({ data: { rate: "0" } })).toBeNull();
    expect(parsePublicRate({ data: { rate: -1 } })).toBeNull();
  });
});

describe("mergeCardRates", () => {
  it("keeps loaded and last-known rates when one currency fails", () => {
    expect(
      mergeCardRates({ NGN: 1500, GBP: 0.79 }, [
        { code: "NGN", rate: null },
        { code: "GBP", rate: 0.8 },
        { code: "PHP", rate: 56.5 },
      ])
    ).toEqual({ NGN: 1500, GBP: 0.8, PHP: 56.5 });
  });
});
