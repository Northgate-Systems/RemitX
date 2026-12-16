import type { DataRepositories } from "../repositories";
import type { Escrow, Rate, Transaction, User } from "../types";

/**
 * Real Postgres persistence through Prisma, selected with DATA_MODE=prisma.
 *
 * This is code complete but NOT live verified: no database was connected,
 * no migration was applied and no credentials were read when this was
 * written. Before use, the owner must provision Postgres, set DATABASE_URL
 * in the host secret store, run `prisma generate` and
 * `prisma migrate deploy`, then run an integration test against a throwaway
 * database. Amounts stay strings. Updates return null for a missing row
 * instead of leaking a Prisma P2025 to API callers.
 *
 * The client is typed structurally and injectable, so unit tests prove the
 * mapping and queries without a database, and the generated client can be
 * regenerated in CI from prisma/schema.prisma.
 */
type Row = Record<string, unknown>;
interface Delegate {
  findUnique(args: Row): Promise<Row | null>;
  findFirst(args: Row): Promise<Row | null>;
  findMany(args?: Row): Promise<Row[]>;
  create(args: Row): Promise<Row>;
  update(args: Row): Promise<Row>;
  upsert(args: Row): Promise<Row>;
  count(args?: Row): Promise<number>;
}
export interface PrismaLike {
  user: Delegate; transaction: Delegate; rate: Delegate; escrow: Delegate; meta: Delegate;
}

const iso = (v: unknown): string => (v instanceof Date ? v.toISOString() : String(v));
const isoOrNull = (v: unknown): string | null => (v == null ? null : iso(v));
const date = (v: string | undefined) => (v === undefined ? undefined : new Date(v));
const dateOrNull = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : new Date(v));
const clean = (o: Row): Row => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

const toUser = (x: Row): User => ({ ...(x as unknown as User), lockedUntil: isoOrNull(x.lockedUntil), createdAt: iso(x.createdAt), updatedAt: iso(x.updatedAt) });
const toTx = (x: Row): Transaction => ({ ...(x as unknown as Transaction), createdAt: iso(x.createdAt), confirmedAt: isoOrNull(x.confirmedAt), updatedAt: iso(x.updatedAt) });
const toRate = (x: Row): Rate => ({ ...(x as unknown as Rate), fetchedAt: iso(x.fetchedAt) });
const toEscrow = (x: Row): Escrow => ({ ...(x as unknown as Escrow), createdAt: iso(x.createdAt), expiresAt: iso(x.expiresAt), updatedAt: iso(x.updatedAt) });

async function updateOrNull(d: Delegate, id: string, data: Row): Promise<Row | null> {
  try { return await d.update({ where: { id }, data }); }
  catch (e) { if ((e as { code?: string }).code === "P2025") return null; throw e; }
}

export function createPrismaRepositories(client?: PrismaLike): DataRepositories {
  // Lazy default: importing this module must not require DATABASE_URL.
  const db = (): PrismaLike => client ?? (requireDb() as PrismaLike);
  return {
    meta: {
      get: async (key) => ((await db().meta.findUnique({ where: { key } }))?.value as string) ?? null,
      set: async (key, value) => { await db().meta.upsert({ where: { key }, create: { key, value }, update: { value } }); },
    },
    users: {
      findById: async (id) => { const x = await db().user.findUnique({ where: { id } }); return x ? toUser(x) : null; },
      findByEmail: async (email) => { const x = await db().user.findUnique({ where: { email: email.trim().toLowerCase() } }); return x ? toUser(x) : null; },
      findByStellarPublicKey: async (k) => { const x = await db().user.findUnique({ where: { stellarPublicKey: k.trim() } }); return x ? toUser(x) : null; },
      create: async (d) => toUser(await db().user.create({ data: clean({ ...d, email: d.email.trim().toLowerCase(), lockedUntil: dateOrNull(d.lockedUntil), createdAt: date(d.createdAt), updatedAt: date(d.updatedAt) }) })),
      update: async (id, d) => { const x = await updateOrNull(db().user, id, clean({ ...d, email: d.email?.trim().toLowerCase(), lockedUntil: dateOrNull(d.lockedUntil), updatedAt: undefined })); return x ? toUser(x) : null; },
      list: async () => (await db().user.findMany({ orderBy: { createdAt: "asc" } })).map(toUser),
    },
    transactions: {
      findById: async (id) => { const x = await db().transaction.findUnique({ where: { id } }); return x ? toTx(x) : null; },
      findByUserId: async (userId, o) => {
        const where = { userId };
        const [rows, total] = await Promise.all([
          db().transaction.findMany({ where, orderBy: { createdAt: "desc" }, skip: Math.max(0, o?.offset ?? 0), take: Math.min(Math.max(1, o?.limit ?? 50), 10000) }),
          db().transaction.count({ where }),
        ]);
        return { transactions: rows.map(toTx), total };
      },
      create: async (d) => toTx(await db().transaction.create({ data: clean({ ...d, fromAsset: d.fromAsset.toUpperCase(), toAsset: d.toAsset.toUpperCase(), fromAmount: String(d.fromAmount), confirmedAt: dateOrNull(d.confirmedAt), createdAt: date(d.createdAt), updatedAt: date(d.updatedAt) }) })),
      update: async (id, d) => { const x = await updateOrNull(db().transaction, id, clean({ ...d, confirmedAt: dateOrNull(d.confirmedAt), updatedAt: undefined })); return x ? toTx(x) : null; },
      list: async () => (await db().transaction.findMany({ orderBy: { createdAt: "desc" } })).map(toTx),
    },
    rates: {
      findRate: async (f, t) => { const x = await db().rate.findUnique({ where: { fromAsset_toAsset: { fromAsset: f.trim().toUpperCase(), toAsset: t.trim().toUpperCase() } } }); return x ? toRate(x) : null; },
      upsertRate: async (f, t, rate) => {
        const fromAsset = f.trim().toUpperCase(), toAsset = t.trim().toUpperCase();
        return toRate(await db().rate.upsert({ where: { fromAsset_toAsset: { fromAsset, toAsset } }, create: { fromAsset, toAsset, rate: String(rate) }, update: { rate: String(rate), fetchedAt: new Date() } }));
      },
      list: async () => (await db().rate.findMany()).map(toRate),
    },
    escrows: {
      findById: async (id) => { const x = await db().escrow.findUnique({ where: { id } }); return x ? toEscrow(x) : null; },
      findByTransactionId: async (transactionId) => { const x = await db().escrow.findUnique({ where: { transactionId } }); return x ? toEscrow(x) : null; },
      findByUserId: async (userId) => (await db().escrow.findMany({ where: { userId } })).map(toEscrow),
      findBySenderAddress: async (senderAddress) => (await db().escrow.findMany({ where: { senderAddress } })).map(toEscrow),
      findByRecipientAddress: async (recipientAddress) => (await db().escrow.findMany({ where: { recipientAddress } })).map(toEscrow),
      create: async (d) => toEscrow(await db().escrow.create({ data: clean({ ...d, asset: d.asset.toUpperCase(), amount: String(d.amount), expiresAt: new Date(d.expiresAt), createdAt: date(d.createdAt), updatedAt: date(d.updatedAt) }) })),
      update: async (id, d) => { const x = await updateOrNull(db().escrow, id, clean({ ...d, expiresAt: date(d.expiresAt), updatedAt: undefined })); return x ? toEscrow(x) : null; },
      list: async () => (await db().escrow.findMany()).map(toEscrow),
    },
  };
}

import { db as prismaDb } from "../../db";
function requireDb(): unknown { return prismaDb; }
