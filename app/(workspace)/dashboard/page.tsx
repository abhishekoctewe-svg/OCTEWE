"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

const marketplaces = ["All Marketplaces", "Meesho", "Amazon", "Flipkart", "Shopify", "WooCommerce"];
const periods = ["Last 7 days", "Last 30 days", "Last 90 days", "This year"];

const metrics = [
  { label: "Total Sales", detail: "Gross sales across marketplaces", icon: "₹", unit: "" },
  { label: "Total Orders", detail: "Orders received", icon: "▣", unit: "" },
  { label: "Product Views", detail: "Listing views", icon: "◉", unit: "" },
  { label: "Total Clicks", detail: "Product listing clicks", icon: "↗", unit: "" },
  { label: "Return Rate", detail: "Returned / delivered orders", icon: "↩", unit: "%" },
  { label: "Conversion Rate", detail: "Orders / product views", icon: "◎", unit: "%" },
];

const quickActions = [
  { title: "Create Catalog", description: "Build a marketplace-ready catalog", icon: "＋", href: "/catalog-generator", available: true },
  { title: "AI Image Studio", description: "Create professional product images", icon: "✧", href: "#", available: false },
  { title: "SEO Optimizer", description: "Improve product titles and keywords", icon: "⌕", href: "#", available: false },
  { title: "Shipping Optimizer", description: "Analyze shipping costs", icon: "⇄", href: "#", available: false },
];

export default function Home() {
  const [marketplace, setMarketplace] = useState("Meesho");
  const [period, setPeriod] = useState("Last 30 days");

  return (
    <>
      <div className="mx-auto w-full max-w-[1600px] space-y-7 px-4 py-7 sm:px-6 lg:px-8">

        {/* PAGE INTRO */}
        <section className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[1.5px] text-[color:var(--feature-text-3285a5)]">
              BUSINESS OVERVIEW
            </div>
            <h2 className="text-[26px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[30px]">
              Your business at a glance.
            </h2>
            <p className="mt-1.5 text-sm text-[var(--muted)]">
              Monitor performance, manage marketplaces and automate your ecommerce operations.
            </p>
          </div>
        </section>

        {/* MARKETPLACE SELECTOR */}
        <section aria-label="Select marketplace" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            aria-pressed={marketplace === "Meesho"}
            onClick={() => setMarketplace("Meesho")}
            className={`flex min-h-[76px] items-center gap-3 rounded-xl border-2 bg-[var(--card)] px-5 py-4 text-left transition ${
              marketplace === "Meesho"
                ? "border-[#3285A5] shadow-[0_0_0_3px_rgba(50,133,165,0.08)]"
                : "border-[var(--border)] hover:border-[var(--border-strong)]"
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white"><Image src="/marketplaces/meesho.png" alt="Meesho" width={40} height={40} className="h-10 w-10 object-contain" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold lowercase tracking-tight text-[var(--foreground)]">meesho</span>
            </span>
            {marketplace === "Meesho" && <span className="h-2.5 w-2.5 rounded-full bg-[#3285A5]" />}
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Amazon integration coming soon"
            className="flex min-h-[76px] cursor-not-allowed items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 py-4 text-left opacity-70"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white"><Image src="/marketplaces/amazon.png" alt="Amazon" width={80} height={40} className="h-9 w-10 object-contain" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold lowercase tracking-tight text-[var(--foreground)]">amazon</span>
            </span>
            <span className="rounded-full bg-[var(--surface)] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-[var(--muted-light)]">Soon</span>
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Flipkart integration coming soon"
            className="flex min-h-[76px] cursor-not-allowed items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 py-4 text-left opacity-70"
          >
            <span className="flex h-[52px] w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white"><Image src="/marketplaces/flipkart.svg" alt="Flipkart" width={96} height={52} className="h-[52px] w-24 object-contain" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold tracking-tight text-[var(--foreground)]">Flipkart</span>
            </span>
            <span className="rounded-full bg-[var(--surface)] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-[var(--muted-light)]">Soon</span>
          </button>
        </section>
        {/* KPI CARDS */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[var(--foreground)]">Business performance</h3>
            <span className="text-[11px] text-[var(--muted-light)]">Live data integration pending</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {metrics.map((metric) => (
              <div key={metric.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[0_1px_3px_rgba(32,36,42,0.03)] transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[var(--muted)]">{metric.label}</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-sm font-semibold text-[color:var(--feature-text-3285a5)]">{metric.icon}</span>
                </div>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-[27px] font-semibold tracking-tight text-[var(--foreground)]">—</span>
                  <span className="text-sm text-[var(--muted)]">{metric.unit}</span>
                </div>
                <div className="mt-1 text-[11px] text-[var(--muted-light)]">{metric.detail}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ANALYTICS */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 xl:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--foreground)]">Sales performance</h3>
                <p className="mt-1 text-xs text-[var(--muted-light)]">Revenue trends across your connected marketplaces</p>
              </div>
              <select
                aria-label="Sales performance date range"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--muted)] outline-none focus:border-[#3285A5]"
              >
                <option value="Last 7 days">Last 7 days</option>
                <option value="Last 30 days">Last 30 days</option>
              </select>
            </div>
            <div className="mt-6 flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-5 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--primary-soft)] text-xl text-[color:var(--feature-text-3285a5)]">⌁</div>
              <div className="text-sm font-semibold text-[var(--foreground)]">Your sales analytics will appear here</div>
              <p className="mt-1 max-w-sm text-xs leading-5 text-[var(--muted-light)]">Connect a marketplace and sync your sales data to see revenue trends and performance over time.</p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
            <h3 className="text-[15px] font-semibold text-[var(--foreground)]">Marketplace breakdown</h3>
            <p className="mt-1 text-xs text-[var(--muted-light)]">Performance by sales channel</p>
            <div className="mt-5 space-y-3">
              {[
                { name: "Meesho", status: "First integration" },
                { name: "Amazon", status: "Coming soon" },
                { name: "Flipkart", status: "Coming soon" },
              ].map((item, index) => (
                <div key={item.name} className="flex items-center justify-between rounded-lg bg-[var(--surface)] px-3 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--card)] text-xs font-bold text-[color:var(--feature-text-3285a5)]">{item.name.charAt(0)}</div>
                    <span className="text-[13px] font-medium text-[var(--foreground)]">{item.name}</span>
                  </div>
                  <span className={`text-[10px] font-medium ${index === 0 ? "text-[color:var(--feature-text-3285a5)]" : "text-[var(--muted-light)]"}`}>{item.status}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* QUICK ACTIONS */}
        <section>
          <div className="mb-3">
            <h3 className="text-[15px] font-semibold text-[var(--foreground)]">Quick actions</h3>
            <p className="mt-1 text-xs text-[var(--muted-light)]">Your essential ecommerce tools, all in one workspace.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => {
              const content = (
                <div className={`h-full rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 transition ${action.available ? "hover:-translate-y-0.5 hover:border-[#3285A5]/50 hover:shadow-md" : "opacity-75"}`}>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-xl text-[color:var(--feature-text-3285a5)]">{action.icon}</span>
                    {!action.available && <span className="rounded bg-[var(--surface-hover)] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-[var(--muted-light)]">Coming soon</span>}
                  </div>
                  <div className="mt-4 text-sm font-semibold text-[var(--foreground)]">{action.title}</div>
                  <p className="mt-1 text-xs leading-5 text-[var(--muted-light)]">{action.description}</p>
                </div>
              );
              return action.available ? <Link key={action.title} href={action.href}>{content}</Link> : <div key={action.title}>{content}</div>;
            })}
          </div>
        </section>

        {/* LOWER PANELS */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--foreground)]">AI automation activity</h3>
                <p className="mt-1 text-xs text-[var(--muted-light)]">Your recent automated workflows</p>
              </div>
              <span className="rounded-md bg-[var(--primary-soft)] px-2 py-1 text-[10px] font-semibold text-[color:var(--feature-text-3285a5)]">OCTEWE AI</span>
            </div>
            <div className="mt-5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-7 text-center">
              <div className="text-sm font-medium text-[var(--foreground)]">No automation activity yet</div>
              <p className="mt-1 text-xs text-[var(--muted-light)]">Your catalog and AI task history will appear here.</p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
            <h3 className="text-[15px] font-semibold text-[var(--foreground)]">Product intelligence</h3>
            <p className="mt-1 text-xs text-[var(--muted-light)]">Understand what is working in your catalog.</p>
            <div className="mt-5 space-y-3">
              {[
                ["Top selling products", "Discover your best performers"],
                ["Most viewed products", "Find products attracting attention"],
                ["Low performing listings", "Identify optimization opportunities"],
                ["Return insights", "Understand product return patterns"],
              ].map(([title, description]) => (
                <div key={title} className="flex items-center gap-3 rounded-lg bg-[var(--surface)] p-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--card)] text-[color:var(--feature-text-3285a5)]">↗</div>
                  <div>
                    <div className="text-[12px] font-semibold text-[var(--foreground)]">{title}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--muted-light)]">{description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FOOTER NOTE */}
        <div className="flex flex-col justify-between gap-2 border-t border-[var(--border)] py-4 text-[11px] text-[var(--muted-light)] sm:flex-row">
          <span>OCTEWE · AI Commerce Operating System</span>
          <span>Marketplace data availability depends on supported integrations and permissions.</span>
        </div>
      </div>
    </>
  );
}
