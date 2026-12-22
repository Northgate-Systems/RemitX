import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DemoModeProvider } from "@/lib/demo-client";
import { DemoBanner } from "@/components/demo/DemoBanner";
import { WalletProvider } from "@/lib/wallet-context";
import ConnectDialog from "@/components/wallet/ConnectDialog";
import CookieBanner from "@/components/CookieBanner";
import Analytics from "@/components/Analytics";
import { APP_URL } from "@/lib/app-url";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f7f5",
};

export const metadata: Metadata = {
  title: {
    default: "RemitX | Stellar Testnet Remittance Prototype",
    template: "%s | RemitX",
  },
  description: "RemitX is a Stellar testnet prototype for cross-border remittances: compare routes, see the full cost and guaranteed minimum before signing. No real funds.",
  keywords: ["remitx", "stellar", "cross-border payments", "remittance", "send money", "blockchain payments", "stablecoin"],
  authors: [{ name: "RemitX" }],
  creator: "RemitX",
  publisher: "RemitX",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: APP_URL,
    siteName: "RemitX",
    title: "RemitX | Stellar Testnet Remittance Prototype",
    description: "RemitX is a Stellar testnet prototype for cross-border remittances: compare routes, see the full cost and guaranteed minimum before signing. No real funds.",
    images: [
      {
        url: "/image/Remitx.png",
        width: 1200,
        height: 630,
        alt: "RemitX - Stellar testnet remittance prototype",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RemitX | Stellar Testnet Remittance Prototype",
    description: "RemitX is a Stellar testnet prototype for cross-border remittances: compare routes, see the full cost and guaranteed minimum before signing. No real funds.",
    images: ["/image/Remitx.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/apple-icon.png",
  },
  metadataBase: new URL(APP_URL),
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <head>
        {/* Explicit favicon to override Vercel default */}
        <link rel="icon" href="/favicon.png" sizes="any" />
        <link rel="shortcut icon" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-icon.png" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <meta name="theme-color" content="#f7f7f5" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body-md text-on-background bg-background min-h-screen antialiased">
        <WalletProvider>
          <DemoModeProvider>
            <DemoBanner />
            {children}
            <ConnectDialog />
          </DemoModeProvider>
        </WalletProvider>
        <CookieBanner />
        <Analytics />
      </body>
    </html>
  );
}