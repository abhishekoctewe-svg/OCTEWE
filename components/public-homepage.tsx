"use client";

import Image from "next/image";
import Link from "next/link";
import ThemeSwitcher from "@/components/theme-switcher";
import { useState, type FormEvent } from "react";

const features = [
  {
    number: "01",
    title: "Catalog Generation",
    description:
      "Create marketplace-ready product catalogs with intelligent titles, descriptions, attributes and category suggestions.",
    tag: "CREATE",
  },
  {
    number: "02",
    title: "AI Product Images",
    description:
      "Transform product photography into polished, marketplace-ready visuals while preserving the product's identity.",
    tag: "CREATE",
  },
  {
    number: "03",
    title: "Shipping Optimization",
    description:
      "Prepare product images and workflows with shipping efficiency in mind. Make smarter listing decisions.",
    tag: "OPTIMIZE",
  },
  {
    number: "04",
    title: "SEO Intelligence",
    description:
      "Build stronger product titles, keywords and descriptions designed for marketplace discovery.",
    tag: "GROW",
  },
];

const steps = [
  ["01", "Bring your products", "Start with your product images and basic product information."],
  ["02", "Let intelligence work", "Generate catalog content and visual assets in one connected workflow."],
  ["03", "Review and optimize", "Refine your listings and prepare them for your marketplace."],
  ["04", "Grow with clarity", "Spend less time on repetitive operations and more time growing."],
];

export default function PublicHomepage() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;

    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setStatus("error");
        setMessage(result.message || "Something went wrong. Please try again.");
        return;
      }

      setStatus("success");
      setMessage(result.message || "You're on the early access list!");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("We couldn't connect. Please try again.");
    }
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[var(--card)] text-[color:var(--foreground)]">
      {/* NAVIGATION */}
      <header className="relative z-30 border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="Octewe home" className="flex items-center gap-2.5">
            <Image
              src="/octewe-mark.png"
              alt=""
              width={34}
              height={33}
              priority
              className="w-[34px] object-contain h-auto shrink-0"
            />
            <span className="octewe-wordmark text-[27px] font-bold tracking-[-1.5px] text-[color:var(--foreground)]">
              octewe
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <a href="#platform" className="text-[13px] font-medium text-[color:var(--muted)] transition hover:text-[color:var(--feature-text-3285a5)]">Platform</a>
            <a href="#how-it-works" className="text-[13px] font-medium text-[color:var(--muted)] transition hover:text-[color:var(--feature-text-3285a5)]">How it works</a>
            <a href="#pricing" className="text-[13px] font-medium text-[color:var(--muted)] transition hover:text-[color:var(--feature-text-3285a5)]">Pricing</a>
            <a href="#about" className="text-[13px] font-medium text-[color:var(--muted)] transition hover:text-[color:var(--feature-text-3285a5)]">About</a>
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <ThemeSwitcher />
            <Link href="/dashboard" className="text-[13px] font-semibold text-[color:var(--foreground)] transition hover:text-[color:var(--feature-text-3285a5)]">
              Workspace
            </Link>
            <a href="#early-access" className="rounded-lg bg-[#20242A] px-5 py-3 text-[12px] font-semibold text-white transition hover:bg-[#3285A5]">
              Get early access <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeSwitcher />
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-xl md:hidden"
          >
            {mobileMenuOpen ? "×" : "☰"}
          </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-[var(--border)] bg-[var(--card)] px-5 py-5 md:hidden">
            <div className="flex flex-col gap-5">
              <a onClick={() => setMobileMenuOpen(false)} href="#platform" className="text-sm text-[color:var(--foreground)]">Platform</a>
              <a onClick={() => setMobileMenuOpen(false)} href="#how-it-works" className="text-sm text-[color:var(--foreground)]">How it works</a>
              <a onClick={() => setMobileMenuOpen(false)} href="#pricing" className="text-sm text-[color:var(--foreground)]">Pricing</a>
              <a onClick={() => setMobileMenuOpen(false)} href="#about" className="text-sm text-[color:var(--foreground)]">About</a>
              <Link href="/dashboard" className="text-sm font-semibold text-[color:var(--feature-text-3285a5)]">Open workspace ↗</Link>
              <a onClick={() => setMobileMenuOpen(false)} href="#early-access" className="rounded-lg bg-[#20242A] px-5 py-3 text-center text-sm font-semibold text-white">Get early access</a>
            </div>
          </nav>
        )}
      </header>

      {/* HERO */}
      <section className="relative bg-[#20242A] text-white">
        <div className="pointer-events-none absolute -right-40 -top-48 h-[600px] w-[600px] rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute -right-16 -top-24 h-[420px] w-[420px] rounded-full border border-[#3285A5]/20" />

        <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-5 pb-20 pt-20 sm:px-8 sm:pb-28 sm:pt-28 lg:grid-cols-[1.03fr_0.97fr] lg:gap-10">
          <div className="max-w-[620px]">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#5BAAC8]" />
              <span className="text-[10px] font-semibold tracking-[2px] text-[#CBD0D6]">AI COMMERCE OPERATING SYSTEM</span>
            </div>

            <h1 className="max-w-[650px] text-[clamp(44px,6vw,76px)] font-semibold leading-[1.07] tracking-[-3.8px]">
              Commerce operations,{" "}
              <span className="text-[#70B4D0]">reimagined.</span>
            </h1>

            <p className="mt-7 max-w-[510px] text-[15px] leading-8 text-[#CBD0D6] sm:text-[17px]">
              One intelligent workspace to create, optimize and manage your ecommerce operations — so you can focus on building a bigger business.
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a href="#early-access" className="inline-flex min-h-[52px] items-center justify-center gap-3 rounded-lg bg-[#3285A5] px-7 text-[13px] font-semibold text-white transition hover:bg-[#3C96B8]">
                Get early access <span aria-hidden="true">↗</span>
              </a>
              <a href="#platform" className="inline-flex min-h-[52px] items-center justify-center gap-3 rounded-lg border border-white/20 px-7 text-[13px] font-semibold text-white transition hover:border-white/50 hover:bg-white/[0.05]">
                Explore the platform <span aria-hidden="true">↓</span>
              </a>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 text-[11px] text-[#AAB5BE]">
              <span className="flex items-center gap-2"><span className="text-[#70B4D0]">✓</span> Built for ecommerce sellers</span>
              <span className="flex items-center gap-2"><span className="text-[#70B4D0]">✓</span> One connected workspace</span>
            </div>
          </div>

          {/* PRODUCT PREVIEW */}
          <div className="relative mx-auto w-full max-w-[570px] lg:ml-auto">
            <div className="absolute -inset-5 rounded-[24px] bg-[#3285A5]/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[var(--surface)] shadow-2xl">
              <div className="flex h-12 items-center justify-between border-b border-[var(--border)] bg-[var(--card)] px-4">
                <div className="flex items-center gap-2">
                  <Image src="/octewe-mark.png" alt="" width={20} height={20} className="h-auto shrink-0" />
                  <span className="octewe-wordmark text-sm font-bold text-[color:var(--foreground)]">octewe</span>
                </div>
                <div className="flex gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                  <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                  <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                </div>
              </div>

              <div className="grid min-h-[330px] grid-cols-[112px_1fr] sm:grid-cols-[140px_1fr]">
                <div className="bg-[#20242A] p-3 text-white">
                  <div className="mb-7 text-[8px] font-semibold tracking-[1.5px] text-[color:var(--public-muted)]">WORKSPACE</div>
                  {["Overview", "Catalogs", "Image studio", "Shipping", "SEO tools"].map((item, index) => (
                    <div key={item} className={`mb-2 rounded-md px-2 py-2 text-[9px] ${index === 1 ? "bg-[#3285A5] text-white" : "text-[#AAB5BE]"}`}>
                      {item}
                    </div>
                  ))}
                  <div className="mt-10 border-t border-white/10 pt-4 text-[8px] text-[color:var(--public-muted)]">OCTEWE</div>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[8px] font-semibold tracking-[1.5px] text-[color:var(--muted)]">PRODUCT WORKSPACE</div>
                      <div className="mt-1 text-[17px] font-semibold tracking-tight text-[color:var(--foreground)]">Catalog generator</div>
                    </div>
                    <span className="rounded-md bg-[var(--primary-soft)] px-2 py-1 text-[8px] font-semibold text-[color:var(--feature-text-3285a5)]">AI POWERED</span>
                  </div>

                  <div className="mt-5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--card)] p-4 text-center">
                    <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-lg text-[color:var(--feature-text-3285a5)]">↑</div>
                    <div className="mt-2 text-[10px] font-semibold text-[color:var(--foreground)]">Add your product images</div>
                    <div className="mt-1 text-[8px] text-[color:var(--public-muted)]">Start creating a marketplace-ready catalog</div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3">
                      <div className="text-[8px] text-[color:var(--public-muted)]">PRODUCT CONTENT</div>
                      <div className="mt-2 text-[11px] font-semibold text-[color:var(--foreground)]">Smart titles</div>
                      <div className="mt-1 h-1.5 w-full rounded bg-[var(--border)]" />
                      <div className="mt-1 h-1.5 w-3/4 rounded bg-[var(--border)]" />
                    </div>
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3">
                      <div className="text-[8px] text-[color:var(--public-muted)]">VISUAL ASSETS</div>
                      <div className="mt-2 text-[11px] font-semibold text-[color:var(--foreground)]">AI images</div>
                      <div className="mt-1 h-1.5 w-full rounded bg-[var(--border)]" />
                      <div className="mt-1 h-1.5 w-2/3 rounded bg-[var(--border)]" />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-lg bg-[#20242A] px-3 py-3">
                    <span className="text-[9px] text-white">Your workflow, connected.</span>
                    <span className="text-[9px] font-semibold text-[#70B4D0]">OCTEWE ↗</span>
                  </div>
                </div>
              </div>
              <div className="flex h-8 items-center justify-between border-t border-[var(--border)] bg-[var(--card)] px-4 text-[8px] text-[color:var(--public-muted)]">
                <span>OCTEWE WORKSPACE PREVIEW</span>
                <span>PRODUCT CONCEPT</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MARKETPLACE STRIP */}
      <section className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-5 px-5 py-8 sm:px-8 md:flex-row">
          <p className="text-center text-[10px] font-semibold tracking-[1.6px] text-[color:var(--public-muted)] md:text-left">
            DESIGNED FOR THE WAY YOU SELL
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12">
            <Image src="/marketplaces/meesho.png" alt="Meesho" width={82} height={28} className="h-7 w-auto object-contain" />
            <Image src="/marketplaces/amazon.png" alt="Amazon" width={82} height={28} className="h-7 w-auto object-contain" />
            <Image src="/marketplaces/flipkart.svg" alt="Flipkart" width={90} height={28} className="h-7 w-auto object-contain" />
          </div>
          <span className="text-[10px] text-[color:var(--public-muted)]">More platforms on the roadmap</span>
        </div>
      </section>

      {/* PLATFORM FEATURES */}
      <section id="platform" className="scroll-mt-20 bg-[var(--surface)] px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <div className="max-w-[650px]">
            <div className="text-[10px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">THE OCTEWE PLATFORM</div>
            <h2 className="mt-5 text-[clamp(34px,4vw,52px)] font-semibold leading-tight tracking-[-2px] text-[color:var(--foreground)]">
              Everything your ecommerce workflow needs. In one place.
            </h2>
            <p className="mt-5 max-w-[560px] text-[14px] leading-7 text-[color:var(--muted)]">
              Repetitive operations shouldn't slow down ambitious businesses. Octewe brings intelligent tools into one connected workspace.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article key={feature.number} className="group flex min-h-[270px] flex-col rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#3285A5]/50 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[color:var(--feature-text-3285a5)]">{feature.number}</span>
                  <span className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-[8px] font-semibold tracking-[1px] text-[color:var(--muted)]">{feature.tag}</span>
                </div>
                <h3 className="mt-10 text-[19px] font-semibold tracking-tight text-[color:var(--foreground)]">{feature.title}</h3>
                <p className="mt-3 text-[12px] leading-6 text-[color:var(--muted)]">{feature.description}</p>
                <div className="mt-auto pt-6 text-lg text-[color:var(--feature-text-3285a5)] transition group-hover:translate-x-1">↗</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-20 bg-[var(--card)] px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <div className="text-[10px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">A SIMPLER WORKFLOW</div>
              <h2 className="mt-5 text-[clamp(34px,4vw,50px)] font-semibold leading-tight tracking-[-2px]">
                From product to marketplace-ready.
              </h2>
              <p className="mt-5 max-w-[390px] text-[14px] leading-7 text-[color:var(--muted)]">
                A more connected way to handle the work behind every product listing.
              </p>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {steps.map(([number, title, description]) => (
                <div key={number} className="grid grid-cols-[48px_1fr] gap-4 py-6 sm:grid-cols-[64px_1fr]">
                  <span className="pt-1 text-[12px] font-semibold text-[color:var(--feature-text-3285a5)]">{number}</span>
                  <div>
                    <h3 className="text-[18px] font-semibold tracking-tight">{title}</h3>
                    <p className="mt-2 text-[12px] leading-6 text-[color:var(--muted)]">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="scroll-mt-20 bg-[#20242A] px-5 py-20 text-white sm:px-8">
        <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="text-[10px] font-semibold tracking-[2px] text-[#70B4D0]">WHY OCTEWE</div>
            <h2 className="mt-5 max-w-[540px] text-[clamp(34px,4vw,50px)] font-semibold leading-tight tracking-[-2px]">
              Built to make ecommerce operations feel effortless.
            </h2>
          </div>
          <p className="max-w-[550px] text-[14px] leading-8 text-[#CBD0D6]">
            Octewe is building an intelligent operating system for modern commerce businesses. Our goal is to bring the essential work of creating, improving and managing product listings into one thoughtful experience — giving sellers more room to focus on their next stage of growth.
          </p>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="scroll-mt-20 bg-[var(--surface)] px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-[900px] text-center">
          <div className="text-[10px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">SIMPLE, TRANSPARENT ACCESS</div>
          <h2 className="mt-5 text-[clamp(34px,4vw,48px)] font-semibold tracking-[-2px]">A better way to get started.</h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[14px] leading-7 text-[color:var(--muted)]">
            We're preparing Octewe for early users. Launch plans and final pricing will be announced before public availability.
          </p>

          <div className="mx-auto mt-10 max-w-[480px] rounded-xl border border-[var(--public-featured-border)] bg-[var(--card)] p-8 text-left shadow-[0_12px_40px_rgba(32,36,42,0.05)] sm:p-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-[1.5px] text-[color:var(--feature-text-3285a5)]">EARLY ACCESS</span>
              <span className="rounded-full bg-[var(--primary-soft)] px-3 py-1 text-[9px] font-semibold text-[color:var(--feature-text-3285a5)]">PRE-LAUNCH</span>
            </div>
            <h3 className="mt-5 text-[26px] font-semibold tracking-tight">Be among the first.</h3>
            <p className="mt-3 text-[13px] leading-6 text-[color:var(--muted)]">Join the early access list to hear about product updates, launch availability and founding-user plans.</p>
            <ul className="mt-7 space-y-3 text-[12px] text-[color:var(--public-secondary)]">
              <li>✓ Early product announcements</li>
              <li>✓ Launch and pricing updates</li>
              <li>✓ Opportunity to provide product feedback</li>
            </ul>
            <a href="#early-access" className="mt-8 flex min-h-[50px] items-center justify-center rounded-lg bg-[#20242A] text-[12px] font-semibold text-white transition hover:bg-[#3285A5]">
              Join the early access list ↗
            </a>
            <p className="mt-4 text-center text-[10px] text-[color:var(--public-muted)]">No payment required during pre-launch.</p>
          </div>
        </div>
      </section>

      {/* WAITLIST */}
      <section id="early-access" className="scroll-mt-16 bg-[var(--card)] px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-[760px] rounded-2xl bg-[#20242A] px-6 py-14 text-center text-white sm:px-12 sm:py-16">
          <div className="text-[10px] font-semibold tracking-[2px] text-[#70B4D0]">THE NEXT CHAPTER OF COMMERCE</div>
          <h2 className="mt-5 text-[clamp(34px,5vw,54px)] font-semibold leading-tight tracking-[-2px]">
            Your business deserves a smarter operating system.
          </h2>
          <p className="mx-auto mt-5 max-w-[510px] text-[13px] leading-7 text-[#CBD0D6]">
            Get launch updates and be among the first to experience Octewe.
          </p>

          <form onSubmit={handleSubmit} className="mx-auto mt-9 max-w-[500px]">
            <div className="flex flex-col gap-2 rounded-xl bg-[var(--card)] p-2 sm:flex-row">
              <label htmlFor="waitlist-email" className="sr-only">Your email address</label>
              <input
                id="waitlist-email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-w-0 flex-1 rounded-lg px-4 py-3 text-[13px] text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--public-muted)]"
              />
              <input
                type="text"
                name="website"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="rounded-lg bg-[#3285A5] px-6 py-3 text-[12px] font-semibold text-white transition hover:bg-[#286E89] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === "loading" ? "Joining..." : "Join early access ↗"}
              </button>
            </div>
            <p aria-live="polite" className={`mt-4 min-h-5 text-[11px] ${status === "success" ? "text-[#8ED6B5]" : status === "error" ? "text-[#FFB4A9]" : "text-[#AAB5BE]"}`}>
              {message || "By joining, you agree to receive occasional Octewe launch updates."}
            </p>
          </form>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[var(--border)] bg-[var(--card)] px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-[1240px] flex-col justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <Image src="/octewe-mark.png" alt="" width={26} height={25} className="h-auto shrink-0" />
              <span className="octewe-wordmark text-[23px] font-bold tracking-[-1.3px]">octewe</span>
            </Link>
            <p className="mt-3 text-[10px] text-[color:var(--public-muted)]">AI Commerce Operating System</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-[color:var(--muted)]">
            <a href="#platform" className="hover:text-[color:var(--feature-text-3285a5)]">Platform</a>
            <a href="#pricing" className="hover:text-[color:var(--feature-text-3285a5)]">Pricing</a>
            <a href="#about" className="hover:text-[color:var(--feature-text-3285a5)]">About</a>
            <Link href="/dashboard" className="hover:text-[color:var(--feature-text-3285a5)]">Workspace</Link>
          </div>
          <p className="text-[10px] text-[color:var(--public-muted)]">© {new Date().getFullYear()} Octewe. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
