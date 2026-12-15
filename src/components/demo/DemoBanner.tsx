"use client";

import Link from "next/link";
import { useDemoMode } from "@/lib/demo-client";

export function DemoBanner() {
  const { isDemo } = useDemoMode();

  if (!isDemo) return null;

  return (
    <div className="rx-demobanner rx-section" role="region" aria-label="Demo mode">
      <div className="rx-sectionhead">
        <h2 className="rx-h2">Demo mode active</h2>
        <p className="rx-small mt-1 text-muted">
          You are viewing seeded testnet demo data. The figures below are
          illustrative simulation only — not real users, corridors, or transfers.
        </p>
      </div>
      <div className="rx-demostat">
        <div className="rx-demostat-row">
          <span className="rx-demostat-num">42.0M</span>
          <span className="rx-demostat-label">illustrative simulated users</span>
        </div>
        <div className="rx-demostat-row">
          <span className="rx-demostat-num">48</span>
          <span className="rx-demostat-label">illustrative demo corridors</span>
        </div>
        <div className="rx-demostat-row">
          <span className="rx-demostat-num">100k</span>
          <span className="rx-demostat-label">illustrative simulated transfers</span>
        </div>
      </div>
      <p className="rx-small mt-3 text-muted">
        Seeded testnet demo — 
        <Link href="/login" className="rx-link">
          switch to real sign-up
        </Link>
      </p>
    </div>
  );
}
