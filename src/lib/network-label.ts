/** Testnet only prototype. The label cannot be switched to mainnet by env. */
export const NETWORK = "testnet" as const;
export const NETWORK_LABEL = "Testnet";
export function explorerTxUrl(hash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${encodeURIComponent(hash)}`;
}
