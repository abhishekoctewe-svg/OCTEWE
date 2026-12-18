"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspaceIcon } from "@/components/workspace-navigation";
import { useWorkspaceAuth } from "@/components/workspace-auth-provider";
import { getShippingHistorySummary, type ShippingHistorySummary } from "@/lib/shipping-history";
import styles from "./dashboard.module.css";

type HistoryState =
  | { status: "loading" | "unavailable" }
  | { status: "ready"; summary: ShippingHistorySummary };

export function DashboardWelcome() {
  const { name } = useWorkspaceAuth();
  const firstName = name === "Account" ? "" : name.split(/\s/)[0];
  return <h1 id="dashboard-title">{firstName ? `Welcome, ${firstName}` : "Welcome to Octewe"}</h1>;
}

function BrowserHistory({ accountId }: { accountId: string }) {
  const [state, setState] = useState<HistoryState>({ status: "loading" });

  useEffect(() => {
    let current = true;
    getShippingHistorySummary(accountId).then(
      (summary) => { if (current) setState({ status: "ready", summary }); },
      () => { if (current) setState({ status: "unavailable" }); },
    );
    return () => { current = false; };
  }, [accountId]);

  const summary = state.status === "ready" ? state.summary : undefined;
  const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

  return <div className={styles.overviewGrid}>
    <section className={styles.panel} aria-labelledby="workspace-usage" aria-busy={state.status === "loading"}>
      <div className={styles.sectionHeading}>
        <h2 id="workspace-usage">Saved shipping work</h2>
        <p>Saved for your account in this browser.</p>
      </div>
      <dl className={styles.metrics}>
        <div><dt>Saved batches</dt><dd>{summary?.batchCount ?? "—"}</dd></div>
        <div><dt>Saved image variants</dt><dd>{summary?.imageCount ?? "—"}</dd></div>
      </dl>
      {state.status === "loading" && <p className={styles.panelNote} role="status">Loading saved shipping work…</p>}
      {state.status === "unavailable" && <p className={styles.panelNote} role="status">Saved shipping work is unavailable in this browser.</p>}
    </section>

    <section className={styles.panel} aria-labelledby="workspace-recent" aria-busy={state.status === "loading"}>
      <div className={styles.activityHeading}>
        <div className={styles.sectionHeading}>
          <h2 id="workspace-recent">Recent activity</h2>
          <p>Shipping Optimizer history on this browser.</p>
        </div>
        {summary && summary.latest.length > 0 && <Link href="/shipping-optimizer" prefetch={false} className={styles.inlineLink}>Open tool <WorkspaceIcon name="arrow" size={15} /></Link>}
      </div>
      {summary && summary.latest.length > 0 ? <ol className={styles.activity}>
        {summary.latest.map(({ id, createdAt, fileName, imageCount }) => <li key={id}>
          <span className={styles.activityIcon}><WorkspaceIcon name="truck" size={17} /></span>
          <div className={styles.activityText}>
            <b dir="auto">{fileName || "Product image"}</b>
            <span>{imageCount} {imageCount === 1 ? "variant" : "variants"} saved</span>
          </div>
          <time dateTime={new Date(createdAt).toISOString()}>{formatter.format(createdAt)}</time>
        </li>)}
      </ol> : <div className={styles.empty}>
        <span className={styles.activityIcon}><WorkspaceIcon name="history" size={19} /></span>
        <div>
          {state.status === "loading" && <p role="status">Loading activity…</p>}
          {state.status === "unavailable" && <p role="status">Activity couldn’t be loaded in this browser.</p>}
          {summary && <>
            <strong>No saved activity yet</strong>
            <p>Saved variants will appear here after you use Shipping Optimizer.</p>
            <Link href="/shipping-optimizer" prefetch={false} className={styles.inlineLink}>Open Shipping Optimizer <WorkspaceIcon name="arrow" size={15} /></Link>
          </>}
        </div>
      </div>}
    </section>
  </div>;
}

export function DashboardActivity() {
  const { id } = useWorkspaceAuth();
  return <BrowserHistory key={id} accountId={id} />;
}
