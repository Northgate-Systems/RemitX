"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Notice from "@/components/ui/Notice";
import { useWallet } from "@/lib/wallet-context";
import { ALBEDO_ID, type WalletOption } from "@/lib/wallet-options";

function WalletIcon({ src, name, muted }: { src: string; name: string; muted?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <span className="rx-walleticon grid place-items-center bg-line text-[13px] font-medium text-muted" aria-hidden="true">
        {name.charAt(0)}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={28} height={28} className={`rx-walleticon ${muted ? "grayscale" : ""}`} onError={() => setFailed(true)} />;
}

function WalletRow({ w, busy, onConnect }: { w: WalletOption; busy: boolean; onConnect: (id: string) => void }) {
  const body = (
    <>
      <WalletIcon src={w.icon} name={w.name} muted={w.action !== "connect"} />
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] ${w.action === "connect" ? "font-medium" : "text-muted"}`}>{w.name}</span>
        {w.hint && <span className="rx-small block leading-[18px]">{w.hint}</span>}
      </span>
    </>
  );

  if (w.action === "connect") {
    return (
      <li className="border-t border-line">
        <button type="button" className="rx-walletrow min-h-[56px]" disabled={busy} onClick={() => onConnect(w.connectId)}>
          {body}
          <span className="rx-small shrink-0">Connect</span>
        </button>
      </li>
    );
  }
  if (w.action === "get") {
    return (
      <li className="rx-walletrow min-h-[56px] border-t border-line" data-missing="true">
        {body}
        <a className="rx-link shrink-0 px-2 py-3 text-[14px]" href={w.url} target="_blank" rel="noreferrer">
          Get it
        </a>
      </li>
    );
  }
  return (
    <li className="rx-walletrow min-h-[56px] border-t border-line" data-missing="true">
      {body}
    </li>
  );
}

/** Choose a Stellar wallet. Every transfer is approved in the wallet; RemitX never sees a secret key. */
export default function ConnectDialog() {
  const { modalOpen, closeModal, wallets, connect, cancelConnect, phase, error, isMobile } = useWallet();
  const busy = phase === "connecting" || phase === "signing-in";

  if (!modalOpen) return null;

  const albedo = wallets.find((w) => w.id === ALBEDO_ID);

  return (
    <Modal title="Connect a wallet" onClose={closeModal}>
      <p className="text-[14.5px] leading-[22px] text-ink-2">
        You approve every transfer in your wallet. RemitX never sees your secret key.
      </p>

      <div className="mt-4 space-y-3" aria-live="polite">
        {busy && (
          <Notice tone="neutral" role="status">
            {phase === "connecting"
              ? isMobile
                ? "Waiting for your wallet app. Approve the connection there, then come back to this tab."
                : "Waiting for your wallet. Approve the connection in its window."
              : "Sign the sign-in request in your wallet. It proves the account is yours and is never sent to the network."}
          </Notice>
        )}
        {error && !busy && (
          <Notice tone="danger">
            <span className="block">{error}</span>
            {albedo && (
              <button
                type="button"
                className="rx-btn rx-btn-secondary rx-btn-sm mt-3"
                onClick={() => void connect(ALBEDO_ID)}
              >
                Use Albedo instead
              </button>
            )}
          </Notice>
        )}
      </div>

      <ul className="mt-4 border-b border-line">
        {wallets.length === 0 && <li className="rx-small border-t border-line py-4">Looking for wallets…</li>}
        {wallets.map((w) => (
          <WalletRow key={w.id} w={w} busy={busy} onConnect={(id) => void connect(id)} />
        ))}
      </ul>

      <p className="rx-small mt-4">
        {isMobile
          ? "Albedo runs in this browser with nothing to install. Wallet apps like Varial connect over WalletConnect. RemitX runs on the Stellar test network only, so set your wallet to Testnet."
          : "New to Stellar wallets? Albedo runs in your browser with nothing to install. RemitX runs on the Stellar test network only, so set your wallet to Testnet."}
      </p>
      {busy ? (
        <button type="button" className="rx-btn rx-btn-quiet rx-btn-block mt-4" onClick={cancelConnect}>
          Stop waiting
        </button>
      ) : (
        <button type="button" className="rx-btn rx-btn-quiet rx-btn-block mt-4" onClick={closeModal}>
          Cancel
        </button>
      )}
    </Modal>
  );
}
