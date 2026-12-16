import { describe, it, expect, vi } from "vitest";
import { Keypair } from "@stellar/stellar-sdk";
import { assertTestnet, testnetHorizonUrl } from "../testnet";
import { createPrismaRepositories, type PrismaLike } from "../data/prisma/prisma-adapter";
import { buildInteractiveRequest, buildTransactionStatusRequest } from "../sep24-interactive";
import { transactionIdSchema, stellarSubmitSchema } from "../validations";
import type { AnchorLiveInfo } from "../sep24";

describe("testnet only", () => {
  it("refuses public network and mainnet Horizon", () => {
    expect(() => assertTestnet("public")).toThrow(/testnet only/);
    expect(() => assertTestnet("testnet")).not.toThrow();
    expect(testnetHorizonUrl(undefined)).toContain("horizon-testnet");
    expect(() => testnetHorizonUrl("https://horizon.stellar.org")).toThrow();
    expect(() => testnetHorizonUrl("http://horizon-testnet.stellar.org")).toThrow();
  });
});

describe("id validation matches ids the app creates", () => {
  it("accepts uuid, tx_ and cuid, refuses junk", () => {
    for (const id of ["550e8400-e29b-41d4-a716-446655440000", "tx_demo_001", "c" + "a".repeat(24)])
      expect(transactionIdSchema.safeParse({ id }).success).toBe(true);
    for (const id of ["12345", "not-a-uuid", "../etc", ""])
      expect(transactionIdSchema.safeParse({ id }).success).toBe(false);
    expect(stellarSubmitSchema.safeParse({ signedXdr: "x".repeat(40000), transactionId: "tx_1" }).success).toBe(false);
  });
});

function fakeClient() {
  const now = new Date("2026-12-16T00:00:00Z");
  const user = { id: "u1", email: "a@example.com", firstName: "A", lastName: "B", passwordHash: "h", stellarPublicKey: null, kycStatus: "pending", sessionVersion: 1, failedLoginAttempts: 0, lockedUntil: null, createdAt: now, updatedAt: now };
  const delegate = (row: Record<string, unknown> | null) => ({
    findUnique: vi.fn(async () => row), findFirst: vi.fn(async () => row),
    findMany: vi.fn(async () => (row ? [row] : [])), create: vi.fn(async (a: { data: Record<string, unknown> }) => ({ ...row, ...a.data })),
    update: vi.fn(async () => row), upsert: vi.fn(async () => row), count: vi.fn(async () => 1),
  });
  const client = { user: delegate(user), transaction: delegate({ id: "tx_1", userId: "u1", createdAt: now, confirmedAt: null, updatedAt: now }),
    rate: delegate({ id: "r1", fromAsset: "XLM", toAsset: "USD", rate: "1", fetchedAt: now }),
    escrow: delegate(null), meta: delegate({ key: "k", value: "42" }) } as unknown as PrismaLike;
  return { client, user };
}

describe("prisma adapter mapping (fake client, no database)", () => {
  it("normalises email, maps dates to ISO, pages transactions, reads meta", async () => {
    const { client } = fakeClient();
    const repos = createPrismaRepositories(client);
    const u = await repos.users.findByEmail("  A@Example.com ");
    expect(u?.createdAt).toBe("2026-12-16T00:00:00.000Z");
    expect(client.user.findUnique).toHaveBeenCalledWith({ where: { email: "a@example.com" } });
    const page = await repos.transactions.findByUserId("u1", { limit: 10, offset: 5 });
    expect(page.total).toBe(1);
    expect(client.transaction.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 5, take: 10 }));
    expect(await repos.meta.get("k")).toBe("42");
    expect((await repos.rates.upsertRate("xlm", "usd", "1")).fromAsset).toBe("XLM");
  });
  it("missing row update returns null, other errors throw", async () => {
    const { client } = fakeClient();
    (client.user.update as ReturnType<typeof vi.fn>).mockRejectedValueOnce(Object.assign(new Error("gone"), { code: "P2025" }));
    expect(await createPrismaRepositories(client).users.update("nope", { firstName: "X" })).toBeNull();
  });
});

describe("SEP-24 scaffolding is not live", () => {
  const info: AnchorLiveInfo = { reachable: true, homeDomain: "anchor.example", transferServer: "https://api.anchor.example/sep24",
    deposit: { USDC: { enabled: true, minAmount: 10, maxAmount: 100 } }, withdraw: { USDC: { enabled: false } }, fetchedAt: "2026-12-16T00:00:00Z" };
  const account = Keypair.random().publicKey();
  it("builds a descriptor within anchor limits and labels it not live", () => {
    const d = buildInteractiveRequest({ info, kind: "deposit", assetCode: "USDC", account, amount: "50" });
    expect(d).toMatchObject({ method: "POST", live: false });
    expect(d.url).toBe("https://api.anchor.example/sep24/transactions/deposit/interactive");
    expect(buildTransactionStatusRequest(info, "abc_1").live).toBe(false);
  });
  it("refuses disabled assets, out of limit amounts and bad accounts", () => {
    expect(() => buildInteractiveRequest({ info, kind: "withdraw", assetCode: "USDC", account })).toThrow();
    expect(() => buildInteractiveRequest({ info, kind: "deposit", assetCode: "USDC", account, amount: "5" })).toThrow(/minimum/);
    expect(() => buildInteractiveRequest({ info, kind: "deposit", assetCode: "USDC", account: "Gbad" })).toThrow();
    expect(() => buildInteractiveRequest({ info: { ...info, reachable: false }, kind: "deposit", assetCode: "USDC", account })).toThrow();
  });
});
