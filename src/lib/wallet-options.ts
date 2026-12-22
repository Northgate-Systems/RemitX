/**
 * How each wallet should be presented, especially on phones.
 *
 * The Varial (formerly Freighter) module talks to the browser extension.
 * On a phone there is no extension, and inside the Varial app's own
 * browser the module deliberately reports itself unavailable: the mobile
 * app connects over WalletConnect instead. Showing "Get it" on a phone
 * that already has the app is a dead end, so mobile rows route to
 * WalletConnect when it is configured, and to Albedo (which runs in any
 * browser) when it is not.
 */

export interface RawWallet {
  id: string;
  name: string;
  icon: string;
  url: string;
  isAvailable: boolean;
}

export type WalletAction = "connect" | "info" | "get";

export interface WalletOption extends RawWallet {
  /** Wallet id to actually connect with (Varial on mobile -> WalletConnect). */
  connectId: string;
  action: WalletAction;
  hint: string | null;
  /** Sort bucket: usable here first, then explanations, then installs. */
  rank: number;
}

export interface WalletEnv {
  isMobile: boolean;
  /** Page is open inside the Varial/Freighter mobile app browser. */
  inVarialApp: boolean;
  /** A WalletConnect project id is configured, so mobile apps can pair. */
  walletConnectReady: boolean;
}

export const WALLET_CONNECT_ID = "wallet_connect";
export const ALBEDO_ID = "albedo";

function displayName(w: RawWallet): string {
  if (w.id === WALLET_CONNECT_ID) return "WalletConnect";
  if (/varial|freighter/i.test(w.name) || w.id === "varial") return "Freighter (Varial)";
  return w.name;
}

export function presentWallets(raw: RawWallet[], env: WalletEnv): WalletOption[] {
  const options = raw.map((w): WalletOption => {
    const name = displayName(w);
    const base = { ...w, name, connectId: w.id, hint: null as string | null };

    if (w.id === ALBEDO_ID) {
      return {
        ...base,
        action: "connect",
        hint: env.isMobile ? "Works in this browser. Nothing to install." : "Runs in your browser. Nothing to install.",
        rank: env.isMobile ? 0 : 1,
      };
    }

    if (w.id === WALLET_CONNECT_ID) {
      return {
        ...base,
        action: "connect",
        hint: env.isMobile
          ? "Opens your wallet app on this phone, including Varial."
          : "Scan with a mobile wallet app, including Varial.",
        rank: env.isMobile ? 1 : 2,
      };
    }

    const isVarial = w.id === "varial" || /varial|freighter/i.test(w.name);
    if (isVarial && !w.isAvailable && (env.isMobile || env.inVarialApp)) {
      if (env.walletConnectReady) {
        return {
          ...base,
          connectId: WALLET_CONNECT_ID,
          action: "connect",
          hint: env.inVarialApp
            ? "You are in the Varial app. Tap to approve the connection."
            : "Opens the Varial app on this phone.",
          rank: 1,
        };
      }
      return {
        ...base,
        action: "info",
        hint: "The extension cannot run in a phone browser. Use Albedo above, or open RemitX inside the Varial app browser.",
        rank: 3,
      };
    }

    if (w.isAvailable) {
      return { ...base, action: "connect", rank: env.isMobile ? 2 : 0 };
    }

    if (env.isMobile) {
      return { ...base, action: "info", hint: "Desktop browser extension.", rank: 4 };
    }

    return { ...base, action: "get", rank: 5 };
  });

  // The Varial row already routes to WalletConnect on mobile, so a second
  // WalletConnect row would offer the same connection twice.
  const varialRoutesToWc = options.some((o) => o.id !== WALLET_CONNECT_ID && o.connectId === WALLET_CONNECT_ID);
  const deduped = varialRoutesToWc ? options.filter((o) => o.id !== WALLET_CONNECT_ID) : options;

  return deduped.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
}

export function detectWalletEnv(win: Window): WalletEnv {
  const nav = win.navigator;
  const coarse = typeof win.matchMedia === "function" && win.matchMedia("(pointer: coarse)").matches;
  const uaMobile = /Android|iPhone|iPad|iPod/i.test(nav.userAgent);
  const stellar = (win as unknown as { stellar?: { provider?: string; platform?: string } }).stellar;
  return {
    isMobile: coarse || uaMobile,
    inVarialApp:
      (stellar?.provider === "varial" || stellar?.provider === "freighter") && stellar?.platform === "mobile",
    walletConnectReady: Boolean(process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID),
  };
}
