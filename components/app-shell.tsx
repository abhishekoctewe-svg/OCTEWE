"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import AccountMenu from "@/components/account-menu";
import ThemeSwitcher from "@/components/theme-switcher";

const navigation = [
  {
    label: "WORKSPACE",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: "home", available: true },
    ],
  },
  {
    label: "CREATE",
    items: [
      { name: "Catalog Generator", href: "/catalog-generator", icon: "catalog", available: true },
      { name: "Shipping Optimizer", href: "/shipping-optimizer", icon: "truck", available: true },
      { name: "AI Image Studio", href: "/ai-images", icon: "sparkles", available: true },
    ],
  },
  {
    label: "OPTIMIZE",
    items: [
      { name: "SEO Optimizer", href: "/seo-optimizer", icon: "search", available: false },
    ],
  },
  {
    label: "MANAGE",
    items: [
      { name: "Products", href: "/products", icon: "box", available: false },
      { name: "Inventory", href: "/inventory", icon: "inventory", available: false },
      { name: "Orders & Returns", href: "/orders", icon: "orders", available: false },
    ],
  },
];


function getPageTitle(pathname: string) {
  if (pathname === "/dashboard" || pathname === "/") return "Dashboard";
  if (pathname === "/account-settings") return "Account settings";
  if (pathname.startsWith("/catalog-generator")) return "Catalog Generator";
  if (pathname.startsWith("/ai-images")) return "AI Image Studio";
  if (pathname.startsWith("/seo-optimizer")) return "SEO Optimizer";
  if (pathname.startsWith("/shipping-optimizer")) return "Shipping Optimizer";
  if (pathname.startsWith("/products")) return "Products";
  if (pathname.startsWith("/inventory")) return "Inventory";
  if (pathname.startsWith("/orders")) return "Orders & Returns";
  return "Workspace";
}

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
}


function NavIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    home: "M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9 20v-6h6v6",
    catalog: "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5",
    sparkles: "m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 14l1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z",
    search: "M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15ZM16 16l5 5",
    truck: "M3 6h12v12H3zM15 10h4l3 4v4h-7zM7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
    box: "m12 3 9 5-9 5-9-5 9-5ZM3 8v9l9 5 9-5V8M12 13v9",
    inventory: "M4 4h16v16H4zM4 10h16M10 4v16",
    orders: "M4 5h16v14H4zM8 9h8M8 13h8M8 17h5",
  };

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[21px] w-[21px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.box} />
    </svg>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);

  return (
    <div className="min-h-screen bg-[var(--workspace)] text-[var(--foreground)]">
      <a href="#workspace-main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-[var(--card)] focus:p-3">Skip to workspace content</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/10 bg-[#20242A] text-white md:flex">
        <Link
          href="/dashboard"
          className="flex h-[82px] translate-y-[2px] items-center justify-start gap-3 border-b border-white/10 px-6"
        >
          <Image
            src="/octewe-mark.png"
            alt="Octewe symbol"
            width={34}
            height={34}
            priority
            className="w-[34px] object-contain brightness-0 invert h-[34px] shrink-0"
          />
          <div className={`octewe-wordmark text-[26px] font-bold lowercase tracking-[-1.4px] text-white`}>
            octewe
          </div>
        </Link>

        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-7">
          <div className="space-y-1.5">
            {navigation.flatMap((section) => section.items).map((item) => {
              const active = isActive(pathname, item.href);
              const content = (
                <>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    active
                      ? "bg-white/15 text-white"
                      : "text-[#AAB5BE] group-hover:bg-white/8 group-hover:text-white"
                  }`}>
                    <NavIcon name={item.icon} />
                  </span>
                  <span className="text-[15px] font-normal tracking-[-0.15px]">
                    {item.name}
                  </span>
                  {!item.available && (
                    <span className="ml-auto text-[9px] font-normal tracking-[0.8px] text-[#71808A]">
                      SOON
                    </span>
                  )}
                </>
              );

              return item.available ? (
                <Link
                  key={item.name}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  className={`group flex h-[50px] items-center gap-3 rounded-xl px-3 transition-all duration-200 ${
                    active
                      ? "bg-[#3285A5] text-white shadow-[0_5px_16px_rgba(0,0,0,0.18)]"
                      : "text-[#D0D7DC] hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  {content}
                </Link>
              ) : (
                <div
                  key={item.name}
                  aria-disabled="true"
                  title="Coming soon"
                  className="group flex h-[48px] cursor-not-allowed items-center gap-3 rounded-xl px-3 text-[#89949D]"
                >
                  {content}
                </div>
              );
            })}
          </div>
        </nav>

        <div className="p-4">
          <div className="relative overflow-hidden rounded-xl border border-[#3285A5]/40 bg-[#263D48] p-4">
            <div className="absolute -bottom-12 -right-8 h-28 w-28 rounded-full border-[18px] border-[#3285A5]/20" />
            <div className="relative">
              <div className="text-[13px] font-semibold text-white">
                AI for Ecommerce
              </div>
              <div className="mt-1 text-[11px] leading-5 text-[#C2D1D8]">
                Smarter tools for growing online businesses.
              </div>
            </div>
          </div>
          <div className="px-1 pt-4 text-[10px] text-[#89949D]">
            OCTEWE WORKSPACE
          </div>
        </div>
      </aside>

      <div className="min-h-screen md:ml-[248px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[var(--border)] bg-[var(--card)]/95 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <Link href="/dashboard" className={`octewe-wordmark flex items-center gap-2 text-[20px] font-bold lowercase tracking-tight`}>
                <Image src="/octewe-mark.png" alt="" width={24} height={24} className="w-6 object-contain brightness-0 h-6 shrink-0 octewe-mobile-mark" />
                octewe
              </Link>
            </div>
            <div className="hidden md:block">
              <h1 className="mt-0.5 text-[17px] font-semibold tracking-[-0.3px] text-[var(--foreground)]">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/#faq"
              prefetch={false}
              className="hidden text-[12px] font-medium text-[var(--muted)] transition hover:text-[#3285A5] sm:block"
            >
              Help &amp; Support
            </Link>
            <ThemeSwitcher />
            <AccountMenu />
          </div>
        </header>

        <div className="border-b border-[var(--border)] bg-[#20242A] px-3 py-2 md:hidden">
          <nav aria-label="Workspace navigation" className="flex gap-2 overflow-x-auto">
            {navigation.flatMap((section) => section.items).map((item) => {
              const active = isActive(pathname, item.href);

              if (!item.available) return null;

              return (
                <Link
                  key={item.href}
                  aria-current={active ? "page" : undefined}
                  href={item.href}
                  prefetch={false}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium ${
                    active
                      ? "bg-[#3285A5] text-white"
                      : "text-[#C5CDD3] hover:bg-white/10"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <main id="workspace-main" tabIndex={-1} className="min-h-[calc(100vh-72px)]">
          {children}
        </main>
      </div>
    </div>
  );
}
