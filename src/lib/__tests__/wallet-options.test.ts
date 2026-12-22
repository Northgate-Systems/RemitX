import { describe, expect, it } from "vitest";
import { presentWallets, type RawWallet } from "../wallet-options";

const raw: RawWallet[] = [
  { id: "albedo", name: "Albedo", icon: "", url: "https://albedo.link/", isAvailable: true },
  { id: "varial", name: "Varial", icon: "", url: "https://varialwallet.com", isAvailable: false },
  { id: "rabet", name: "Rabet", icon: "", url: "https://rabet.io", isAvailable: false },
  { id: "wallet_connect", name: "WalletConnect", icon: "", url: "https://walletconnect.com/", isAvailable: true },
];

describe("presentWallets on a phone", () => {
  it("routes Varial to WalletConnect instead of a Get it link", () => {
    const out = presentWallets(raw, { isMobile: true, inVarialApp: false, walletConnectReady: true });
    const varial = out.find((w) => w.id === "varial");
    expect(varial?.action).toBe("connect");
    expect(varial?.connectId).toBe("wallet_connect");
    expect(out.some((w) => w.action === "get")).toBe(false);
    // No duplicate WalletConnect row offering the same connection.
    expect(out.filter((w) => w.connectId === "wallet_connect")).toHaveLength(1);
  });

  it("puts Albedo first and explains Varial when WalletConnect is not configured", () => {
    const out = presentWallets(raw.filter((w) => w.id !== "wallet_connect"), {
      isMobile: true,
      inVarialApp: false,
      walletConnectReady: false,
    });
    expect(out[0].id).toBe("albedo");
    const varial = out.find((w) => w.id === "varial");
    expect(varial?.action).toBe("info");
    expect(varial?.hint).toMatch(/Albedo/);
  });

  it("recognises the Varial in-app browser", () => {
    const out = presentWallets(raw, { isMobile: true, inVarialApp: true, walletConnectReady: true });
    expect(out.find((w) => w.id === "varial")?.hint).toMatch(/in the Varial app/);
  });
});

describe("presentWallets on desktop", () => {
  it("keeps Get it for missing extensions and available wallets first", () => {
    const out = presentWallets(raw, { isMobile: false, inVarialApp: false, walletConnectReady: true });
    expect(out.find((w) => w.id === "varial")?.action).toBe("get");
    expect(out[0].isAvailable).toBe(true);
  });
});
