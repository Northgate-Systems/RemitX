import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BrandMark from "@/components/BrandMark";
import { APP_URL } from "@/lib/app-url";

const PAGES: Record<string, { title: string; intro: string; sections: Array<[string, string]> }> = {
  privacy: {
    title: "Privacy Policy",
    intro: "RemitX is an unaudited Stellar testnet prototype, not a production financial service. This page describes what this build actually does; a full policy must be reviewed and published before any mainnet launch.",
    sections: [
      ["What the prototype handles", "If you create an account, the app handles the name and email you enter, a bcrypt password hash (not your plain password), an optional Stellar public address, and testnet or seeded demo transaction records. A session cookie keeps you signed in."],
      ["Where it is kept", "The default build uses an in-memory store that resets when the server restarts. It is not a durable account system, so do not rely on prototype accounts or records persisting."],
      ["What never to enter", "Never enter a real Stellar secret key, recovery phrase, or other sensitive financial credentials. RemitX is designed to be non-custodial: wallet signing happens in your own wallet, and the old server-side secret-key routes are disabled."],
      ["Outside services", "Live rates, Stellar network data, anchor information, and bot protection may be requested from public rate providers, Stellar infrastructure, anchors, or the configured Turnstile service. Public Stellar testnet activity is visible on the test network by design."],
      ["Before production", "Retention periods, deletion and export rights, processors, international transfers, and a privacy contact still need legal review and must be settled before real user data or real funds are handled."],
    ],
  },
  terms: {
    title: "Terms of Service",
    intro: "These prototype terms apply to the current testnet demonstration only. They are not terms for a licensed money-transfer service, and they must be legally reviewed before any mainnet launch.",
    sections: [
      ["Testnet only", "Everything here runs for development and demonstration on the Stellar test network. Do not send real funds. Testnet assets have no monetary value and the network can be reset."],
      ["No audit, no guarantee", "The smart contracts have not been externally audited and the escrow testnet deployment is still pending. The prototype may be unavailable, incomplete, or wrong, and accounts and records may reset without notice."],
      ["Rates and examples", "Rates come from live public sources when available, may be marked stale, and may be unavailable. Demo figures and transfer walkthroughs are illustrative, not real users, transfers, or a promise of a price."],
      ["Your wallet", "You are responsible for your own wallet and keys. Never share a secret key with RemitX or anyone else. Check every testnet transaction in your wallet before signing it."],
      ["Acceptable use", "Do not use the prototype to misrepresent it as a regulated service, attack the service or other users, or submit data you do not have the right to use."],
    ],
  },
  compliance: {
    title: "Compliance",
    intro: "RemitX has not completed KYC/AML or regulatory review in any jurisdiction and is not offered as a regulated financial service.",
    sections: [
      ["Current status", "No real funds move through this product today. It operates on Stellar testnet only, with seeded demo data and testnet assets."],
      ["What is missing", "Licensing analysis, identity verification, sanctions and transaction monitoring, consumer disclosures, complaints handling, record retention, and anchor due diligence have not been completed."],
      ["Before mainnet", "No mainnet or real-money launch should happen until qualified legal and compliance review is complete for every jurisdiction and corridor served, and the required controls are actually implemented and tested."],
    ],
  },
  security: {
    title: "Security",
    intro: "RemitX is pre-audit and testnet-only. Treat it as experimental software.",
    sections: [
      ["Keys", "Do not use real Stellar secret keys with this product and never send a secret key to the server. Wallet sign-in and signing are designed to happen in your own wallet; server-side secret-key creation and signing routes are disabled."],
      ["Known limits", "The contracts are not externally audited, escrow deployment is pending, the default data store is in-memory, and live testnet routing, wallet, dashboard, and send flows still need end-to-end verification."],
      ["Reporting", "Found a security issue? Report it through the Support page rather than posting exploit details in a public issue. Do not test against other people\u2019s accounts or real funds."],
    ],
  },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) return { title: "Legal" };
  return {
    title: page.title,
    description: `${page.title} for RemitX, a Stellar testnet remittance prototype.`,
    openGraph: {
      title: `${page.title} | RemitX`,
      description: `${page.title} for RemitX, a Stellar testnet remittance prototype.`,
      url: `${APP_URL}/legal/${slug}`,
      images: [{ url: "/image/Remitx.png", width: 1200, height: 630, alt: `RemitX - ${page.title}` }],
    },
    alternates: { canonical: `/legal/${slug}` },
  };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();

  return (
    <div className="rx-app">
      <div className="mx-auto max-w-[760px] px-6 py-10 md:py-16">
        <Link href="/" className="rx-brand !px-0 w-fit">
          <BrandMark size={18} />
          RemitX
        </Link>

        <div className="mt-14 grid gap-10 md:grid-cols-[180px_minmax(0,1fr)] md:gap-14">
          <nav aria-label="Legal" className="flex flex-wrap gap-1 md:flex-col">
            {Object.entries(PAGES).map(([key, p]) => (
              <Link
                key={key}
                href={`/legal/${key}`}
                aria-current={key === slug ? "page" : undefined}
                className="rx-navlink whitespace-nowrap !pl-[26px]"
              >
                {p.title}
              </Link>
            ))}
          </nav>
          <main>
            <h1 className="rx-title">{page.title}</h1>
            <p className="mt-5 max-w-[58ch] text-[16px] leading-[26px] text-ink-2">{page.intro}</p>
            {page.sections.map(([heading, body]) => (
              <section key={heading} className="mt-8">
                <h2 className="rx-h2">{heading}</h2>
                <p className="mt-2 max-w-[58ch] text-[15px] leading-[24px] text-ink-2">{body}</p>
              </section>
            ))}
          </main>
        </div>
      </div>
    </div>
  );
}
