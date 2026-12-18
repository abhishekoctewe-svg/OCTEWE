"use client";

import Image from "next/image";
import Link from "next/link";
import ThemeSwitcher from "@/components/theme-switcher";
import { useState, type FormEvent } from "react";

const features = [
  {
    n: "01",
    title: "Catalog Generator",
    description:
      "Create marketplace-ready product catalogs with intelligent category suggestions, titles, descriptions and product attributes.",
    label: "CREATE",
    href: "/catalog-generator",
    available: true,
  },
  {
    n: "02",
    title: "AI Image Studio",
    description:
      "Create polished product visuals and marketplace-ready image variations while preserving the identity of your products.",
    label: "CREATE",
    href: "#early-access",
    available: false,
  },
  {
    n: "03",
    title: "Shipping Optimizer",
    description:
      "Prepare product images and compare listing presentation to make more informed ecommerce decisions.",
    label: "OPTIMIZE",
    href: "/shipping-optimizer",
    available: true,
  },
  {
    n: "04",
    title: "SEO Intelligence",
    description:
      "Build stronger product titles, descriptions and keyword strategies for marketplace discovery.",
    label: "GROW",
    href: "#early-access",
    available: false,
  },
];

const plans = [
  {
    name: "Free",
    price: "₹0",
    period: "/ month",
    description: "Explore the Octewe workspace.",
    items: ["Limited AI credits", "Basic catalog tools", "Standard support"],
    action: "Coming soon",
    featured: false,
  },
  {
    name: "Starter",
    price: "₹399",
    period: "/ month",
    description: "For sellers getting started.",
    items: [
      "More AI credits",
      "Product catalog generation",
      "AI product image tools",
      "Essential SEO tools",
    ],
    action: "Join waitlist",
    featured: false,
  },
  {
    name: "Growth",
    price: "₹799",
    period: "/ month",
    description: "For growing ecommerce businesses.",
    items: [
      "Higher AI credit allowance",
      "Advanced catalog workflows",
      "Product image variations",
      "Shipping optimization tools",
      "Priority support",
    ],
    action: "Join waitlist",
    featured: true,
  },
  {
    name: "Business",
    price: "Custom",
    period: "",
    description: "For larger teams and operations.",
    items: [
      "Custom usage requirements",
      "Team-oriented workflows",
      "Advanced automation",
      "Dedicated assistance",
      "Custom integrations",
    ],
    action: "Contact us",
    featured: false,
  },
];

const workflow = [
  ["01", "Add your product", "Start with your product images and essential information."],
  ["02", "Generate with AI", "Create catalog content and visual assets through connected tools."],
  ["03", "Review and refine", "Review your content and prepare your product listing."],
  ["04", "Grow your business", "Spend less time on repetitive work and more time growing."],
];

export default function HomePage() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  async function submitWaitlist(event: FormEvent<HTMLFormElement>) {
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
        setMessage(result.message || "Unable to submit. Please try again.");
        return;
      }

      setStatus("success");
      setMessage(result.message);
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Connection failed. Please try again.");
    }
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[var(--card)] text-[color:var(--foreground)]">
      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link href="/" aria-label="Octewe home" className="flex shrink-0 items-center gap-2.5">
            <Image src="/octewe-mark.png" alt="" width={35} height={34} priority className="h-auto shrink-0" />
            <span className="octewe-wordmark text-[27px] font-bold tracking-[-1.5px]">
              octewe
            </span>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            <a href="#product" className="text-[13px] font-medium text-[color:var(--public-secondary)] hover:text-[color:var(--feature-text-3285a5)]">Product</a>
            <a href="#solutions" className="text-[13px] font-medium text-[color:var(--public-secondary)] hover:text-[color:var(--feature-text-3285a5)]">Solutions</a>
            <a href="#resources" className="text-[13px] font-medium text-[color:var(--public-secondary)] hover:text-[color:var(--feature-text-3285a5)]">Resources</a>
            <a href="#pricing" className="text-[13px] font-medium text-[color:var(--public-secondary)] hover:text-[color:var(--feature-text-3285a5)]">Pricing</a>
            <a href="#about" className="text-[13px] font-medium text-[color:var(--public-secondary)] hover:text-[color:var(--feature-text-3285a5)]">About</a>
          </nav>

          <div className="hidden items-center gap-5 sm:flex">
            <ThemeSwitcher />
            <Link href="/dashboard" className="text-[13px] font-semibold text-[color:var(--foreground)] hover:text-[color:var(--feature-text-3285a5)]">
              Workspace
            </Link>
            <a href="#early-access" className="rounded-md bg-[#3285A5] px-5 py-3 text-[12px] font-semibold text-white transition hover:bg-[#286E89]">
              Join Waitlist <span className="ml-1">↗</span>
            </a>
          </div>

          <div className="flex items-center gap-2 sm:hidden">
            <ThemeSwitcher />
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border)] text-xl sm:hidden"
          >
            {menuOpen ? "×" : "☰"}
          </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="border-t border-[var(--border)] bg-[var(--card)] px-5 py-5 sm:hidden">
            <div className="flex flex-col gap-5 text-sm">
              <a href="#product" onClick={() => setMenuOpen(false)}>Product</a>
              <a href="#solutions" onClick={() => setMenuOpen(false)}>Solutions</a>
              <a href="#resources" onClick={() => setMenuOpen(false)}>Resources</a>
              <a href="#pricing" onClick={() => setMenuOpen(false)}>Pricing</a>
              <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
              <Link href="/dashboard" className="font-semibold text-[color:var(--feature-text-3285a5)]">Workspace ↗</Link>
              <a href="#early-access" onClick={() => setMenuOpen(false)} className="rounded-md bg-[#3285A5] px-5 py-3 text-center font-semibold text-white">Join Waitlist</a>
            </div>
          </nav>
        )}
      </header>

      {/* HERO */}
      <section className="relative bg-[var(--surface)]">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full border border-[#3285A5]/10" />
        <div className="pointer-events-none absolute -right-20 top-0 h-[440px] w-[440px] rounded-full border border-[#3285A5]/10" />

        <div className="relative mx-auto grid max-w-[1320px] items-center gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:px-12 lg:py-28">
          <div className="relative z-10 max-w-[640px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--card)] px-3.5 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3285A5]" />
              <span className="text-[9px] font-semibold tracking-[1.6px] text-[color:var(--public-secondary)]">
                AI OPERATING SYSTEM FOR ECOMMERCE
              </span>
            </div>

            <h1 className="mt-8 max-w-[650px] text-[clamp(43px,5.5vw,70px)] font-bold leading-[1.1] tracking-[-2.8px] text-[color:var(--foreground)]">
              Automate your ecommerce business with{" "}
              <span className="text-[color:var(--feature-text-3285a5)]">AI.</span>
            </h1>

            <p className="mt-6 max-w-[530px] text-[14px] leading-7 text-[color:var(--muted)] sm:text-[16px] sm:leading-8">
              Create product catalogs, generate product images and streamline
              your ecommerce operations — all from one intelligent workspace.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#early-access" className="inline-flex min-h-[49px] items-center justify-center gap-3 rounded-md bg-[#3285A5] px-7 text-[12px] font-semibold text-white transition hover:bg-[#286E89]">
                Join Waitlist <span>→</span>
              </a>
              <a href="#product" className="inline-flex min-h-[49px] items-center justify-center gap-3 rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-7 text-[12px] font-semibold text-[color:var(--foreground)] transition hover:border-[#3285A5]">
                Explore Platform <span>↓</span>
              </a>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-[10px] font-medium text-[color:var(--muted)]">
              <span><span className="mr-2 text-[color:var(--feature-text-3285a5)]">✓</span>AI-powered workflows</span>
              <span><span className="mr-2 text-[color:var(--feature-text-3285a5)]">✓</span>Multi-marketplace focus</span>
              <span><span className="mr-2 text-[color:var(--feature-text-3285a5)]">✓</span>Built for growing sellers</span>
            </div>
          </div>

          {/* PRODUCT ECOSYSTEM VISUAL — not a fabricated app screenshot */}
          <div className="relative mx-auto w-full max-w-[570px]">
            <div className="absolute inset-8 rounded-full bg-[#3285A5]/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[0_20px_65px_rgba(32,36,42,0.10)] sm:p-8">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-5">
                <div className="flex items-center gap-2">
                  <Image src="/octewe-mark.png" alt="" width={25} height={24} className="h-auto shrink-0" />
                  <span className="octewe-wordmark text-lg font-bold">octewe</span>
                </div>
                <span className="rounded-full bg-[var(--primary-soft)] px-3 py-1.5 text-[8px] font-semibold tracking-[1px] text-[color:var(--feature-text-3285a5)]">
                  ONE CONNECTED WORKSPACE
                </span>
              </div>

              <div className="py-8">
                <p className="text-[9px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">THE COMMERCE WORKFLOW</p>
                <h2 className="mt-3 text-[27px] font-bold leading-tight tracking-[-1px] sm:text-[32px]">
                  From product idea to marketplace listing.
                </h2>
                <p className="mt-3 text-[12px] leading-6 text-[color:var(--muted)]">
                  Bring essential ecommerce workflows together with intelligent tools.
                </p>
              </div>

              <div className="space-y-3">
                <Link href="/catalog-generator" className="group flex items-center gap-4 rounded-xl border border-[var(--border)] p-4 transition hover:border-[#3285A5] hover:bg-[var(--surface)]">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-xl text-[color:var(--feature-text-3285a5)]">▤</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold">Catalog Generator</div>
                    <div className="mt-1 text-[10px] text-[color:var(--muted)]">Build marketplace-ready product catalogs</div>
                  </div>
                  <span className="text-[color:var(--feature-text-3285a5)]">↗</span>
                </Link>

                <Link href="/shipping-optimizer" className="group flex items-center gap-4 rounded-xl border border-[var(--border)] p-4 transition hover:border-[#3285A5] hover:bg-[var(--surface)]">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-xl text-[color:var(--feature-text-3285a5)]">◇</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold">Shipping Optimizer</div>
                    <div className="mt-1 text-[10px] text-[color:var(--muted)]">Improve product image workflows</div>
                  </div>
                  <span className="text-[color:var(--feature-text-3285a5)]">↗</span>
                </Link>

                <div className="flex items-center gap-4 rounded-xl border border-dashed border-[var(--border-strong)] p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] text-xl text-[color:var(--muted)]">✧</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold">More intelligent tools</div>
                    <div className="mt-1 text-[10px] text-[color:var(--muted)]">Additional capabilities in development</div>
                  </div>
                  <span className="rounded-full bg-[var(--surface)] px-2 py-1 text-[8px] font-semibold text-[color:var(--muted)]">ROADMAP</span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between rounded-lg bg-[#20242A] px-4 py-3.5 text-white">
                <span className="text-[10px] text-[#CBD0D6]">One workspace. Smarter operations.</span>
                <span className="octewe-wordmark text-[12px] font-bold">octewe</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MARKETPLACES */}
      <section className="border-y border-[var(--border)] bg-[var(--card)] px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-6 md:flex-row">
          <p className="text-center text-[9px] font-semibold tracking-[1.7px] text-[color:var(--public-muted)] md:text-left">
            WORKS TOWARDS YOUR MARKETPLACE WORKFLOW
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12">
            <Image src="/marketplaces/meesho.png" alt="Meesho" width={78} height={30} className="h-7 w-auto object-contain" />
            <Image src="/marketplaces/amazon.png" alt="Amazon" width={78} height={30} className="h-7 w-auto object-contain" />
            <Image src="/marketplaces/flipkart.svg" alt="Flipkart" width={90} height={30} className="h-7 w-auto object-contain" />
          </div>
          <span className="text-[10px] text-[color:var(--public-muted)]">Other integrations planned</span>
        </div>
      </section>

      {/* PRODUCT */}
      <section id="product" className="scroll-mt-24 bg-[var(--card)] px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-8 lg:grid-cols-[1fr_0.65fr] lg:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">THE OCTEWE PLATFORM</p>
              <h2 className="mt-5 max-w-[650px] text-[clamp(34px,4.5vw,53px)] font-bold leading-[1.15] tracking-[-1.8px]">
                The tools behind a more intelligent commerce business.
              </h2>
            </div>
            <p className="max-w-[460px] text-[13px] leading-7 text-[color:var(--muted)]">
              From creating product catalogs to improving product presentation,
              Octewe brings essential workflows into one place.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article key={feature.n} className="group flex min-h-[270px] flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#3285A5]/50 hover:bg-[var(--card)] hover:shadow-[0_12px_32px_rgba(32,36,42,0.07)]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[color:var(--feature-text-3285a5)]">{feature.n}</span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[8px] font-semibold tracking-[1px] text-[color:var(--muted)]">{feature.label}</span>
                </div>
                <h3 className="mt-9 text-[18px] font-bold tracking-tight">{feature.title}</h3>
                <p className="mt-3 text-[11px] leading-6 text-[color:var(--muted)]">{feature.description}</p>
                <div className="mt-auto pt-6">
                  <Link href={feature.href} className="text-[11px] font-semibold text-[color:var(--feature-text-3285a5)]">
                    {feature.available ? "Explore tool ↗" : "On the roadmap ↗"}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SOLUTIONS */}
      <section id="solutions" className="scroll-mt-24 bg-[var(--surface)] px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-[1320px] gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="text-[9px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">HOW IT WORKS</p>
            <h2 className="mt-5 text-[clamp(35px,4vw,51px)] font-bold leading-[1.15] tracking-[-1.8px]">
              Less repetitive work. More room to grow.
            </h2>
            <p className="mt-5 max-w-[400px] text-[13px] leading-7 text-[color:var(--muted)]">
              A straightforward workflow designed around the work ecommerce sellers do every day.
            </p>
            <a href="#early-access" className="mt-8 inline-flex items-center gap-3 rounded-md bg-[#20242A] px-6 py-3.5 text-[11px] font-semibold text-white hover:bg-[#3285A5]">
              Get early access ↗
            </a>
          </div>

          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--card)] px-6 sm:px-8">
            {workflow.map(([number, title, description]) => (
              <div key={number} className="grid grid-cols-[42px_1fr] gap-4 py-7 sm:grid-cols-[58px_1fr]">
                <span className="pt-1 text-[11px] font-semibold text-[color:var(--feature-text-3285a5)]">{number}</span>
                <div>
                  <h3 className="text-[17px] font-bold">{title}</h3>
                  <p className="mt-2 text-[11px] leading-6 text-[color:var(--muted)]">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="scroll-mt-24 bg-[#20242A] px-5 py-24 text-white sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-[1320px] gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[9px] font-semibold tracking-[2px] text-[#70B4D0]">ABOUT OCTEWE</p>
            <h2 className="mt-5 max-w-[600px] text-[clamp(36px,4.5vw,55px)] font-bold leading-[1.15] tracking-[-2px]">
              A smarter operating system for modern commerce.
            </h2>
          </div>
          <div>
            <p className="text-[13px] leading-8 text-[#CBD0D6]">
              Octewe is building an AI-powered operating system for ecommerce
              businesses. We believe sellers should be able to spend less time
              managing repetitive operations and more time building products,
              serving customers and growing their businesses.
            </p>
            <p className="mt-5 text-[13px] leading-8 text-[#CBD0D6]">
              Our focus is to bring useful intelligence, practical automation
              and thoughtful design together in one connected experience.
            </p>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="scroll-mt-24 bg-[var(--card)] px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1320px]">
          <div className="mx-auto max-w-[650px] text-center">
            <p className="text-[9px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">PRE-LAUNCH PRICING</p>
            <h2 className="mt-5 text-[clamp(35px,4vw,51px)] font-bold tracking-[-1.8px]">
              Simple plans. Clear value.
            </h2>
            <p className="mt-5 text-[13px] leading-7 text-[color:var(--muted)]">
              Preview of our planned pricing structure. Final features, usage limits
              and prices will be confirmed before launch.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => (
              <article key={plan.name} className={`relative flex flex-col rounded-xl border p-6 ${plan.featured ? "border-[#3285A5] bg-[var(--public-featured)] shadow-[0_12px_35px_rgba(50,133,165,0.10)]" : "border-[var(--border)] bg-[var(--card)]"}`}>
                {plan.featured && (
                  <span className="absolute -top-3 right-5 rounded-full bg-[#3285A5] px-3 py-1 text-[8px] font-semibold tracking-[1px] text-white">
                    MOST POPULAR
                  </span>
                )}
                <h3 className="text-[16px] font-bold">{plan.name}</h3>
                <p className="mt-2 min-h-10 text-[10px] leading-5 text-[color:var(--muted)]">{plan.description}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-[31px] font-bold tracking-[-1.5px]">{plan.price}</span>
                  <span className="text-[10px] text-[color:var(--public-muted)]">{plan.period}</span>
                </div>
                <div className="my-6 h-px bg-[var(--border)]" />
                <ul className="flex-1 space-y-4">
                  {plan.items.map((item) => (
                    <li key={item} className="flex gap-2 text-[10px] leading-5 text-[color:var(--public-secondary)]">
                      <span className="text-[color:var(--feature-text-3285a5)]">✓</span>{item}
                    </li>
                  ))}
                </ul>
                <a href="#early-access" className={`mt-8 flex min-h-[43px] items-center justify-center rounded-md px-4 text-[10px] font-semibold ${plan.featured ? "bg-[#3285A5] text-white hover:bg-[#286E89]" : "border border-[var(--border-strong)] text-[color:var(--foreground)] hover:border-[#3285A5]"}`}>
                  {plan.action}
                </a>
              </article>
            ))}
          </div>
          <p className="mt-7 text-center text-[10px] text-[color:var(--public-muted)]">
            Pre-launch information only. No payments are being collected at this stage.
          </p>
        </div>
      </section>

      {/* RESOURCES */}
      <section id="resources" className="scroll-mt-24 border-y border-[var(--border)] bg-[var(--surface)] px-5 py-16 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-[9px] font-semibold tracking-[2px] text-[color:var(--feature-text-3285a5)]">RESOURCES</p>
            <h2 className="mt-3 text-[26px] font-bold tracking-[-1px]">Learn. Build. Grow.</h2>
            <p className="mt-2 text-[12px] text-[color:var(--muted)]">Product guides and seller resources are coming as Octewe develops.</p>
          </div>
          <span className="rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-5 py-3 text-[10px] font-semibold text-[color:var(--muted)]">
            Documentation — Coming soon
          </span>
        </div>
      </section>

      {/* WAITLIST */}
      <section id="early-access" className="scroll-mt-20 bg-[var(--card)] px-5 py-24 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1050px] overflow-hidden rounded-2xl bg-[#20242A] px-6 py-14 text-center text-white sm:px-12 sm:py-16">
          <p className="text-[9px] font-semibold tracking-[2px] text-[#70B4D0]">BE PART OF WHAT'S NEXT</p>
          <h2 className="mx-auto mt-5 max-w-[720px] text-[clamp(34px,5vw,55px)] font-bold leading-[1.15] tracking-[-2px]">
            Build your business with a smarter operating system.
          </h2>
          <p className="mx-auto mt-5 max-w-[520px] text-[12px] leading-7 text-[#CBD0D6]">
            Join the Octewe early access list for product announcements,
            launch updates and opportunities to help shape the platform.
          </p>

          <form onSubmit={submitWaitlist} className="mx-auto mt-9 max-w-[520px]">
            <div className="flex flex-col gap-2 rounded-lg bg-[var(--card)] p-2 sm:flex-row">
              <label htmlFor="octewe-email" className="sr-only">Email address</label>
              <input
                id="octewe-email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-w-0 flex-1 rounded-md px-4 py-3 text-[12px] text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--public-muted)]"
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
                className="rounded-md bg-[#3285A5] px-6 py-3 text-[11px] font-semibold text-white transition hover:bg-[#286E89] disabled:opacity-60"
              >
                {status === "loading" ? "Joining..." : "Join Waitlist ↗"}
              </button>
            </div>
            <p aria-live="polite" className={`mt-4 min-h-5 text-[10px] ${status === "success" ? "text-[#8ED6B5]" : status === "error" ? "text-[#FFB4A9]" : "text-[#AAB5BE]"}`}>
              {message || "No payment required. We'll only send relevant Octewe updates."}
            </p>
          </form>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[var(--border)] bg-[var(--card)] px-5 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-[1320px] gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <Image src="/octewe-mark.png" alt="" width={30} height={29} className="h-auto shrink-0" />
              <span className="octewe-wordmark text-[25px] font-bold tracking-[-1.4px]">octewe</span>
            </Link>
            <p className="mt-4 max-w-[240px] text-[11px] leading-6 text-[color:var(--muted)]">
              AI Commerce Operating System for modern ecommerce businesses.
            </p>
          </div>
          <div>
            <h3 className="text-[11px] font-bold">Platform</h3>
            <div className="mt-5 flex flex-col gap-3 text-[10px] text-[color:var(--muted)]">
              <a href="#product" className="hover:text-[color:var(--feature-text-3285a5)]">Product</a>
              <a href="#solutions" className="hover:text-[color:var(--feature-text-3285a5)]">Solutions</a>
              <a href="#pricing" className="hover:text-[color:var(--feature-text-3285a5)]">Pricing</a>
            </div>
          </div>
          <div>
            <h3 className="text-[11px] font-bold">Company</h3>
            <div className="mt-5 flex flex-col gap-3 text-[10px] text-[color:var(--muted)]">
              <a href="#about" className="hover:text-[color:var(--feature-text-3285a5)]">About Octewe</a>
              <a href="#resources" className="hover:text-[color:var(--feature-text-3285a5)]">Resources</a>
              <a href="#early-access" className="hover:text-[color:var(--feature-text-3285a5)]">Contact / Early access</a>
            </div>
          </div>
          <div>
            <h3 className="text-[11px] font-bold">Workspace</h3>
            <div className="mt-5 flex flex-col gap-3 text-[10px] text-[color:var(--muted)]">
              <Link href="/dashboard" className="hover:text-[color:var(--feature-text-3285a5)]">Dashboard</Link>
              <Link href="/catalog-generator" className="hover:text-[color:var(--feature-text-3285a5)]">Catalog Generator</Link>
              <Link href="/shipping-optimizer" className="hover:text-[color:var(--feature-text-3285a5)]">Shipping Optimizer</Link>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-12 flex max-w-[1320px] flex-col justify-between gap-3 border-t border-[var(--border)] pt-6 text-[9px] text-[color:var(--public-muted)] sm:flex-row">
          <span>© {new Date().getFullYear()} Octewe. All rights reserved.</span>
          <span>AI Commerce Operating System</span>
        </div>
      </footer>
    </main>
  );
}
