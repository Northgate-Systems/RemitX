import { describe, it, expect, vi } from "vitest";
import { Asset, Keypair } from "@stellar/stellar-sdk";
import { checkRecipientAccount } from "../stellar";

const recipient = Keypair.random().publicKey();
const issuer = Keypair.random().publicKey();
const usdc = new Asset("USDC", issuer);

function horizon(balances: unknown[] | "missing" | "down") {
  return {
    loadAccount: vi.fn(async () => {
      if (balances === "missing") throw { response: { status: 404 } };
      if (balances === "down") throw new Error("horizon down");
      return { balances };
    }),
  } as never;
}

describe("recipient pre-flight", () => {
  it("passes an existing account for XLM", async () => {
    const r = await checkRecipientAccount(recipient, Asset.native(), horizon([{ asset_type: "native" }]));
    expect(r.ok).toBe(true);
  });
  it("rejects a missing account with a plain reason", async () => {
    const r = await checkRecipientAccount(recipient, Asset.native(), horizon("missing"));
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/does not exist/);
  });
  it("rejects a missing trustline for a non-XLM asset", async () => {
    const r = await checkRecipientAccount(recipient, usdc, horizon([{ asset_type: "native" }]));
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/no USDC trustline/);
  });
  it("passes when the trustline exists", async () => {
    const r = await checkRecipientAccount(recipient, usdc, horizon([
      { asset_type: "native" },
      { asset_type: "credit_alphanum4", asset_code: "USDC", asset_issuer: issuer },
    ]));
    expect(r.ok).toBe(true);
  });
  it("never passes when Horizon is unreachable", async () => {
    const r = await checkRecipientAccount(recipient, Asset.native(), horizon("down"));
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/Could not verify/);
  });
  it("rejects a malformed address without calling Horizon", async () => {
    const h = horizon([]);
    const r = await checkRecipientAccount("not-an-address", Asset.native(), h);
    expect(r.ok).toBe(false);
  });
});
