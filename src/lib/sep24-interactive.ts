import { isSafePublicHttpsUrl, type AnchorLiveInfo } from "./sep24";
import { isValidStellarPublicKey } from "./stellar-address";

/**
 * SEP-24 interactive deposit and withdrawal request builders.
 *
 * NOT LIVE. Nothing here calls an anchor, no route exposes it, and RemitX
 * has no anchor agreement, no SEP-10 client session with an anchor, and no
 * KYC flow. This is the honest, testable half that can be built now: given
 * a real anchor /info response, validate the asset and amount against the
 * anchor's own limits and describe the exact request a future, owner
 * approved integration would send. The anchor JWT is never accepted or
 * stored here; a future caller adds its own Authorization header.
 */
export interface Sep24RequestDescriptor {
  method: "POST" | "GET";
  url: string;
  body?: Record<string, string>;
  live: false;
}
export class Sep24NotReadyError extends Error {}

export function buildInteractiveRequest(input: {
  info: AnchorLiveInfo;
  kind: "deposit" | "withdraw";
  assetCode: string;
  account: string;
  amount?: string;
}): Sep24RequestDescriptor {
  const { info, kind } = input;
  if (!info.reachable || !info.transferServer || !isSafePublicHttpsUrl(info.transferServer)) {
    throw new Sep24NotReadyError("Anchor SEP-24 server is not reachable or not safe.");
  }
  if (!isValidStellarPublicKey(input.account)) throw new Sep24NotReadyError("Invalid Stellar account.");
  const asset = info[kind]?.[input.assetCode];
  if (!asset?.enabled) throw new Sep24NotReadyError(`Anchor does not enable ${kind} for ${input.assetCode}.`);
  if (input.amount !== undefined) {
    if (!/^\d{1,18}(\.\d{1,7})?$/.test(input.amount) || Number(input.amount) <= 0) {
      throw new Sep24NotReadyError("Amount must be positive with at most 7 decimals.");
    }
    const n = Number(input.amount);
    if (asset.minAmount !== undefined && n < asset.minAmount) throw new Sep24NotReadyError("Amount is below the anchor minimum.");
    if (asset.maxAmount !== undefined && n > asset.maxAmount) throw new Sep24NotReadyError("Amount is above the anchor maximum.");
  }
  return {
    method: "POST",
    url: `${info.transferServer.replace(/\/+$/, "")}/transactions/${kind}/interactive`,
    body: { asset_code: input.assetCode, account: input.account, ...(input.amount ? { amount: input.amount } : {}) },
    live: false,
  };
}

export function buildTransactionStatusRequest(info: AnchorLiveInfo, id: string): Sep24RequestDescriptor {
  if (!info.reachable || !info.transferServer || !isSafePublicHttpsUrl(info.transferServer)) {
    throw new Sep24NotReadyError("Anchor SEP-24 server is not reachable or not safe.");
  }
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new Sep24NotReadyError("Invalid anchor transaction id.");
  return { method: "GET", url: `${info.transferServer.replace(/\/+$/, "")}/transaction?id=${encodeURIComponent(id)}`, live: false };
}
