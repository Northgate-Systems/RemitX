# RemitX

Cross-border remittances on Stellar testnet: compare routes, see the full cost and guaranteed minimum before you sign, with recipient account and trustline verified before a transaction is built. Optional on-chain escrow with expiry and refund.

> **Status: testnet prototype, built by Kelvin Tony Bidi ([Codex723](https://github.com/Codex723)).** The Soroban contracts are **not externally audited** and **not deployed** (see [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md)). Do not use real funds. Default data mode is in-memory and resets on restart.

## What works today

- **Wallet sign-in** with Freighter (Varial), LOBSTR, Albedo, xBull or Hana via Stellar Wallets Kit. Login is a SEP-10 challenge your wallet signs; the server never sees a secret key.
- **Route discovery** against Horizon strict-send path finding, ranked by amount received, with network fee and a guaranteed minimum (1% slippage) enforced in the transaction itself.
- **Non-custodial sending:** the server builds an unsigned path payment, your wallet signs it, the server checks the signed XDR matches what was quoted, then submits it.
- **SEP-24 anchor lookup** from each anchor's `stellar.toml` and `/info`, failing gracefully when an anchor is down.
- **Public receipt verification** at `/verify` by transaction hash, plus CSV/JSON export of your history.
- **Escrow event indexer** ready for a deployed escrow contract (Soroban RPC `getEvents`, ledger cursor); not run against a live contract yet.
- Rust workspace in `contracts/` (escrow, exchange, staking, governance) and `core/` with tests, `cargo fmt` and clippy clean.

Verified 2026-12-22: backend against real Postgres, and a 5 XLM testnet send end to end (prepared, signed, submitted, confirmed on Horizon, persisted). Live at https://remitxx.vercel.app in memory data mode until production Postgres is provisioned. Contracts are not deployed or audited.

## Development mode (no database)

```bash
npm install
npm run dev
```

No `.env`, no database, no credentials. The app starts with `DATA_MODE=memory`: a deterministic, seeded in-memory store behind the repository layer in `src/lib/data/`. Everything resets when the server restarts. `GET /api/health` reports `dataMode`, and the server logs the active mode at startup.

`DATA_MODE=prisma` selects the real Prisma/Postgres adapter in `src/lib/data/prisma/`. Verified 2026-12-22 against real Postgres: `prisma migrate deploy` applies cleanly, register/login/logout, SEP-10 wallet linking, transaction listing and send pre-flight all pass, and users persist across server restarts. CI runs this on every push (`.github/workflows/ci.yml` integration job, `scripts/verify-integration.mjs`). To use it: provision Postgres, set `DATABASE_URL`, run `prisma generate` and `prisma migrate deploy`, set `DATA_MODE=prisma`.

To use testnet features (balances, Friendbot funding, routes) you only need network access to Horizon. Non-XLM assets need an issuer, e.g. `STELLAR_USDC_ISSUER`; see `.env.example`.

## Shared security storage

RemitX uses a security store for distributed rate limiting, progressive login lockouts, and SEP-10 challenge replay protection.

- **Development:** If Upstash credentials are not configured, the application uses an in-memory security store. Security state is local to the process and resets when the server restarts.
- **Production:** Both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are required. The application fails closed if the shared store is not configured, rather than silently falling back to process-local storage.

To configure Upstash:

1. Create a Redis database at https://console.upstash.com/.
2. Open the database details and copy its REST URL and REST token.
3. Set these environment variables in your local environment or production deployment:

```env
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

Never commit real credentials to Git. Add them through your deployment platform's environment-variable settings.

The shared store ensures that security decisions are consistent across application instances. Login lockouts are IP-based, and SEP-10 challenge transactions can only be consumed once.

## Checks

```bash
npm run lint && npx tsc --noEmit && npm run test:coverage && npm run build
cd contracts && cargo fmt --all -- --check && cargo clippy --workspace --all-targets -- -D warnings && cargo test --workspace
cd ../core && cargo test
```

CI runs the same checks plus `cargo audit` and `npm audit` (the latter two report known, documented findings; see [docs/SECURITY-NOTES.md](docs/SECURITY-NOTES.md)). Current JS statement coverage is about 49%; the data layer, auth, routing, tx guard and indexer are covered, UI components are not.

## Layout

| Path | What |
| --- | --- |
| `src/app` | Next.js 16 pages and API routes |
| `src/lib/data` | Repository interfaces, memory adapter, Prisma adapter |
| `src/lib` | Routing, Stellar helpers, SEP-10, SEP-24, indexer, tx guard |
| `contracts/` | Soroban contracts (Rust) |
| `core/` | Shared Rust security helpers |
| `docs/` | Architecture, threat model, Stellar integration, contracts, security notes |

## Docs

[Vision](docs/VISION.md) · [Architecture](docs/ARCHITECTURE.md) · [Threat model](docs/THREAT-MODEL.md) · [Stellar integration](docs/STELLAR-INTEGRATION.md) · [Contracts](docs/CONTRACTS.md) · [Deployments](docs/DEPLOYMENTS.md) · [Security notes](docs/SECURITY-NOTES.md) · [Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md)

## Roadmap

- [x] Wallet sign-in (SEP-10) and non-custodial send flow
- [x] Horizon path-finding route discovery (unit-tested with mocks)
- [x] SEP-24 anchor info lookup
- [x] Repository layer with in-memory adapter (no DB needed to develop)
- [x] Escrow event indexer (not run against a live contract)
- [x] Escrow, Exchange, Staking, Governance contracts with tests
- [x] Verify routing and sending end to end on live testnet
- [ ] Deploy contracts to testnet (see docs/DEPLOYMENTS.md)
- [ ] Live-verify production persistence (Postgres via Prisma adapter)
- [ ] Real SEP-24 interactive deposit/withdraw flow
- [ ] Email delivery for password reset
- [ ] External security audit
- [ ] Mainnet (not before the audit)

## License

See [LICENSE](LICENSE).

---

## About this build

This is the **refined UI** (Inter, `rx-*` design system, Overview/Send/Review/Routes/Rates/Anchors/Activity/Support) running on the **v3 backend**: non-custodial wallet sign-in and signing, real Stellar path-finding with a full cost breakdown, a guaranteed minimum on every transfer, the indexer, SEP-24 anchor info, receipts verification at `/verify`, and CSV/JSON export.

Removed because v3 replaces them: server-side wallet creation and secret-key signing (those routes now return 410), and the dead Supabase client code.

Supported wallets: Freighter (Varial), LOBSTR, Albedo, xBull and Hana, the popular Stellar wallets. On phones, Varial, LOBSTR and Hana connect to their apps over WalletConnect (set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`, free at cloud.reown.com); extensions are desktop only. Albedo and xBull connect in the phone browser with nothing to install. Desktop wallets that aren't installed show a "Get it" link.

Stellar best-practice alignment: [docs/STELLAR-SKILLS-ALIGNMENT.md](docs/STELLAR-SKILLS-ALIGNMENT.md). Open contributor tasks: [docs/WAVE-ISSUES.md](docs/WAVE-ISSUES.md). Historical build notes that no longer describe the code live in [docs/archive/](docs/archive/).

Production needs `JWT_SECRET` (32+ characters); the server refuses to start without it.