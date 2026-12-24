"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useWorkspaceAuth } from "@/components/workspace-auth-provider";
import { getShippingHistorySummary, type ShippingHistorySummary } from "@/lib/shipping-history";

type HistoryState =
  | { status: "loading" | "unavailable" }
  | { status: "ready"; summary: ShippingHistorySummary };

function ShippingActivity({ accountId }: { accountId: string }) {
  const [state, setState] = useState<HistoryState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  function retry() {
    setState({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  useEffect(() => {
    let current = true;
    getShippingHistorySummary(accountId).then(
      (summary) => { if (current) setState({ status: "ready", summary }); },
      () => { if (current) setState({ status: "unavailable" }); },
    );
    return () => { current = false; };
  }, [accountId, attempt]);

  const summary = state.status === "ready" ? state.summary : undefined;
  return <div className="mt-5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-7 text-center" aria-busy={state.status === "loading"}>
    {state.status === "loading" && <p className="text-sm" role="status">Loading activity…</p>}
    {state.status === "unavailable" && <>
      <p role="status" className="text-sm">Saved shipping work couldn’t be read in this browser.</p>
      <button className="mt-1 text-xs text-[color:var(--feature-text-286e89)] hover:underline" onClick={retry} type="button">Try again</button>
    </>}
    {summary && <>
      <div className="text-sm font-medium text-[var(--foreground)]" role="status">
        {summary.batchCount ? `${summary.batchCount} saved ${summary.batchCount === 1 ? "batch" : "batches"} · ${summary.imageCount} image ${summary.imageCount === 1 ? "variant" : "variants"}` : "No saved activity yet"}
      </div>
      {summary.latest.length > 0 && <ol className="my-3 divide-y divide-[var(--border)] text-left">
        {summary.latest.map(({ id, fileName, createdAt, imageCount }) => <li key={id} className="flex flex-wrap items-center justify-between gap-x-3 py-2 text-xs">
          <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">{fileName || "Product image"}</span>
          <span>{imageCount} {imageCount === 1 ? "variant" : "variants"}</span>
          <time className="text-[var(--muted)]" dateTime={new Date(createdAt).toISOString()}>{new Date(createdAt).toLocaleDateString()}</time>
        </li>)}
      </ol>}
      <p className="mt-1 text-xs text-[var(--muted-light)]">Shipping history is saved for your account in this browser.</p>
      <Link className="mt-1 inline-block text-xs text-[color:var(--feature-text-286e89)] hover:underline" href="/shipping-optimizer#shipping-history" prefetch={false}>Open Shipping Optimizer</Link>
    </>}
  </div>;
}

export default function DashboardActivity() {
  const { id } = useWorkspaceAuth();
  return <ShippingActivity key={id} accountId={id} />;
}
