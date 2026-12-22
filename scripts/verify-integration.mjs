// Integration verification against a running RemitX server in DATA_MODE=prisma.
// Usage: BASE_URL=http://localhost:3100 node scripts/verify-integration.mjs
// Expects Turnstile test keys (always-pass) or development mode, and a
// migrated Postgres database. Exits non-zero on the first failed check.
import { Keypair, TransactionBuilder, Networks } from "@stellar/stellar-sdk";

const base = process.env.BASE_URL || "http://localhost:3100";
let cookie = "";
let failures = 0;

function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures++;
}

async function req(path, body) {
  const r = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      origin: base,
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = r.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const json = await r.json().catch(() => ({}));
  return { status: r.status, json };
}

const health = await req("/api/health");
check("health ok", health.status === 200 && health.json.data?.status === "ok");
check("health dataMode prisma", health.json.data?.dataMode === "prisma", health.json.data?.dataMode);
check("health database", health.json.data?.checks?.database === true);
check("health stellar horizon", health.json.data?.checks?.stellar === true);

const email = `verify-${Date.now()}@remitx.test`;
const password = "Str0ng!Passw0rd";
const reg = await req("/api/auth/register", {
  firstName: "Verify",
  lastName: "User",
  email,
  password,
  confirmPassword: password,
  turnstileToken: "test",
});
check("register", reg.status >= 200 && reg.status < 300 && reg.json.success === true, reg.json.error || "");
check("register does not leak passwordHash", !JSON.stringify(reg.json).includes("passwordHash"));

const me = await req("/api/auth/me");
check("me after register", me.json.data?.user?.email === email);

const txs = await req("/api/transactions");
check("transactions list", txs.status === 200 && Array.isArray(txs.json.data?.transactions));

// Wallet link via SEP-10 (needs SEP10_SERVER_SECRET set on the server).
const wallet = Keypair.random();
const challenge = await req("/api/auth/wallet/challenge", { account: wallet.publicKey() });
check("sep10 challenge", challenge.status === 200 && Boolean(challenge.json.data?.transaction), challenge.json.error || "");
if (challenge.json.data?.transaction) {
  const tx = TransactionBuilder.fromXDR(challenge.json.data.transaction, Networks.TESTNET);
  tx.sign(wallet);
  const verify = await req("/api/auth/wallet/verify", { transaction: tx.toXDR() });
  check(
    "sep10 verify links wallet",
    verify.json.data?.user?.stellarPublicKey === wallet.publicKey(),
    verify.json.error || ""
  );
}

// Send pre-flight must reject a recipient account that does not exist on
// testnet, before any signing happens.
const ghost = Keypair.random().publicKey();
const send = await req("/api/stellar/send", {
  fromAsset: "XLM",
  toAsset: "XLM",
  amount: "5",
  recipientAddress: ghost,
});
check("send rejects unfunded recipient", send.status === 422, `${send.status} ${send.json.error || ""}`);

const logout = await req("/api/auth/logout", {});
check("logout", logout.status === 200);
cookie = "";
const login = await req("/api/auth/login", { email, password, turnstileToken: "test" });
check("login after logout (persisted user)", login.json.data?.user?.email === email, login.json.error || "");

console.log(failures === 0 ? "ALL INTEGRATION CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
