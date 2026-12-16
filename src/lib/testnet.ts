/**
 * RemitX is a Stellar testnet prototype. There is no mainnet mode: a public
 * network setting or a non testnet Horizon URL fails closed instead of
 * quietly pointing prototype code at real funds.
 */
export function assertTestnet(network: string | undefined): void {
  if (network !== undefined && network !== "" && network !== "testnet") {
    throw new Error("RemitX is testnet only. STELLAR_NETWORK must be testnet.");
  }
}
export function testnetHorizonUrl(raw: string | undefined): string {
  const url = raw || "https://horizon-testnet.stellar.org";
  let parsed: URL;
  try { parsed = new URL(url); } catch { throw new Error("STELLAR_HORIZON_URL is not a URL."); }
  const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (!local && (parsed.protocol !== "https:" || parsed.hostname !== "horizon-testnet.stellar.org")) {
    throw new Error("STELLAR_HORIZON_URL must be the Stellar testnet Horizon or localhost.");
  }
  return url.replace(/\/+$/, "");
}
