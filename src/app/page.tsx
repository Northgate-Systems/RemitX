import type { Metadata } from "next";
import LandingClient from "./landing-client";
import { APP_URL } from "@/lib/app-url";

export const metadata: Metadata = {
  title: "RemitX | Stellar Testnet Remittance Prototype",
  description:
    "RemitX is a Stellar testnet prototype for cross-border remittances: compare routes, see the full cost and guaranteed minimum before signing. No real funds.",
  openGraph: {
    title: "RemitX | Stellar Testnet Remittance Prototype",
    description:
      "RemitX is a Stellar testnet prototype for cross-border remittances: compare routes, see the full cost and guaranteed minimum before signing. No real funds.",
    url: APP_URL,
    images: [
      {
        url: "/image/Remitx.png",
        width: 1200,
        height: 630,
        alt: "RemitX - Stellar testnet remittance prototype",
      },
    ],
  },
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return <LandingClient />;
}