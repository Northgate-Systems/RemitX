/**
 * Wallet authentication using SEP-10 (Stellar Web Authentication).
 *
 * Flow (same shape as a challenge/sign/verify login, built on the Stellar standard):
 *   1. POST /api/auth/wallet/challenge  { account }      -> challenge transaction (XDR)
 *   2. The wallet signs the challenge. It is NEVER submitted to the network.
 *   3. POST /api/auth/wallet/verify     { transaction }  -> session cookie
 *
 * Why SEP-10 instead of a custom "sign this nonce" message: every Stellar wallet
 * can sign a transaction, while message signing (SEP-43) is not universal. The
 * challenge is bound to the account, the app's home domain and a short time window,
 * and each challenge is single-use.
 */
import { Keypair, Networks, WebAuth } from "@stellar/stellar-sdk";
import { assertTestnet } from "./testnet";
import { getSecurityStore } from "./security-store";

const CHALLENGE_TTL_SECONDS = 300;

assertTestnet(process.env.STELLAR_NETWORK);
const NETWORK_PASSPHRASE = Networks.TESTNET;

const globalState = globalThis as unknown as {
  __remitxSep10Key?: Keypair;
};

/** Domain the challenge is bound to (host only, no scheme). */
export function getHomeDomain(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  try {
    return new URL(url).host;
  } catch {
    return "localhost:3000";
  }
}

/**
 * The server key only signs challenges; it holds no funds. Production must supply
 * SEP10_SERVER_SECRET so challenges survive restarts and multiple instances. In
 * development a throwaway key is generated per process (nothing is persisted).
 */
export function getServerKeypair(): Keypair {
  const configured = process.env.SEP10_SERVER_SECRET;
  if (configured) return Keypair.fromSecret(configured);
  if (process.env.NODE_ENV === "production") {
    throw new Error("SEP10_SERVER_SECRET must be set in production.");
  }
  if (!globalState.__remitxSep10Key) globalState.__remitxSep10Key = Keypair.random();
  return globalState.__remitxSep10Key;
}

export function createChallenge(clientAccount: string): { transaction: string; networkPassphrase: string } {
  const domain = getHomeDomain();
  const transaction = WebAuth.buildChallengeTx(
    getServerKeypair(),
    clientAccount,
    domain,
    CHALLENGE_TTL_SECONDS,
    NETWORK_PASSPHRASE,
    domain
  );
  return { transaction, networkPassphrase: NETWORK_PASSPHRASE };
}


export class WalletAuthError extends Error {}

/**
 * Verifies a signed challenge and returns the authenticated account.
 * Throws WalletAuthError for anything invalid (bad signature, wrong domain,
 * expired, tampered, or already used).
 */
export async function verifyChallenge(
  signedTransaction: string
): Promise<{ account: string }> {
  const domain = getHomeDomain();
  const server = getServerKeypair().publicKey();

    let challenge: {
    tx: ReturnType<typeof WebAuth.readChallengeTx>["tx"];
    clientAccountID: string;
  };

  try {
    const result = WebAuth.readChallengeTx(
      signedTransaction,
      server,
      NETWORK_PASSPHRASE,
      domain,
      domain
    );

    WebAuth.verifyChallengeTxSigners(
      signedTransaction,
      server,
      NETWORK_PASSPHRASE,
      [result.clientAccountID],
      domain,
      domain
    );

    challenge = result;
  } catch {
    throw new WalletAuthError("Invalid or expired challenge");
  }

  const { tx, clientAccountID } = challenge;

  const hash = tx.hash().toString("hex");
  const maxTime = Number(tx.timeBounds?.maxTime ?? 0);

  const expiresAt =
    maxTime > 0
      ? maxTime * 1000 + 60_000
      : Date.now() + CHALLENGE_TTL_SECONDS * 1000;

  const ttlMs = expiresAt - Date.now();

  if (ttlMs <= 0) {
    throw new WalletAuthError("Challenge already expired");
  }

  // Infrastructure errors must propagate rather than become authentication errors.
  const store = getSecurityStore();

  const isNewChallenge = await store.setIfAbsent(
    `sep10-used:${hash}`,
    "1",
    ttlMs
  );

  if (!isNewChallenge) {
    throw new WalletAuthError("Challenge already used");
  }

  return { account: clientAccountID };
}

/** Placeholder identity for accounts created by wallet sign-in (reserved .invalid TLD). */
export function walletPlaceholderEmail(account: string): string {
  return `${account.toLowerCase()}@wallet.remitx.invalid`;
}
