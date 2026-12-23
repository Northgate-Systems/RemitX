# RemitX vision

RemitX is a non-custodial cross-border remittance experience on Stellar:
compare routes, see the full cost and guaranteed minimum before signing,
verify the recipient account and trustline before a transaction is built,
and fail clearly instead of failing silently. Optional on-chain escrow
adds expiry and refund where a transfer needs conditional release.

## Principles

- **Non-custodial.** The server never sees a secret key. Wallets sign;
  the server builds unsigned transactions, checks signed XDR against the
  quote, then submits.
- **Honest scope.** Testnet prototype today. No real-money, cheapest, or
  instant claims until licensed partners, KYC/AML, liquidity, payout SLA,
  and an external audit exist.
- **Phone first.** Wallet apps connect on the device over WalletConnect;
  browser extensions are a desktop path only. Albedo and xBull connect in
  the phone browser with nothing to install.
- **Recipient safety.** Pre-flight account existence and trustline checks,
  quote expiry, guaranteed minimum enforced in the transaction.
- **Clean code, honest UX.** No dead code, no invented metrics, plain
  language failures, verified delivery.

## Stellar alignment

Following Stellar developer documentation and the SEP stack:

| Standard | Role in RemitX | Status |
| --- | --- | --- |
| SEP-1 stellar.toml | App discovery at `/.well-known/stellar.toml`; anchor discovery for partners | Done |
| SEP-10 Web Auth | Wallet sign-in challenge; anchor authentication later | Done |
| SEP-24 Hosted deposit/withdraw | Anchor-hosted fiat on/off ramp | Discovery/info done; interactive flow next |
| SEP-38 Anchor RFQ | Firm quotes with expiry before committing | Planned with anchor partner |
| SEP-12 KYC API | Customer data for regulated partners | Partner-gated |
| SEP-6 Programmatic deposit/withdraw | Embedded UX alternative to SEP-24 | Evaluate after SEP-24 |
| SEP-31 Cross-border payments | Anchor-to-anchor remittance, no user wallet | Partner-gated |
| Horizon path finding | Strict-send route discovery, ranked by received amount | Done, live testnet send verified 2026-12-22 |
| Soroban escrow | Conditional release, expiry, refund | Contracts tested; not deployed or audited |

## Roadmap order

1. WalletConnect project ID in production so Varial/LOBSTR/Hana phone apps pair directly.
2. Production Postgres persistence verified live.
3. SEP-24 interactive deposit/withdraw with a testnet anchor, popup flow, exact memo handling, status polling.
4. SEP-38 firm quotes where an anchor supports them.
5. Deploy escrow to testnet, run indexer against the live contract.
6. Licensed sender and payout partners, KYC/AML, liquidity, support and refund SLA.
7. External security audit. Mainnet only after the audit.
