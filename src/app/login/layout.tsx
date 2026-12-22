import type { Metadata } from "next";
import { APP_URL } from "@/lib/app-url";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to the RemitX Stellar testnet prototype. No real funds.",
  openGraph: {
    title: "Sign In | RemitX",
    description:
      "Sign in to the RemitX Stellar testnet prototype. No real funds.",
    url: `${APP_URL}/login`,
    images: [
      {
        url: "/image/Remitx.png",
        width: 1200,
        height: 630,
        alt: "RemitX - Sign In",
      },
    ],
  },
  alternates: {
    canonical: "/login",
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}