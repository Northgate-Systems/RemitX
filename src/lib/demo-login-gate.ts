/**
 * Demo-login gate.
 *
 * RemitX is a Stellar testnet-only prototype (src/lib/testnet.ts fails
 * closed on any non-testnet network) and the login page advertises
 * "Try the demo account" with no credentials. The demo account is a
 * shared, seeded account holding no real funds, so demo login is on by
 * default in every environment, including the production deployment of
 * this prototype. Previously production required
 * REMITX_ENABLE_DEMO_LOGIN=true, which was never set on the host, so the
 * advertised button always returned "Not found".
 *
 * Kill switch: set REMITX_ENABLE_DEMO_LOGIN=false to disable demo login.
 * That must be set before any build that handles real accounts or real
 * funds; a one-click shared login has no place there.
 */
export function isDemoLoginEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return env.REMITX_ENABLE_DEMO_LOGIN?.trim().toLowerCase() !== "false";
}
