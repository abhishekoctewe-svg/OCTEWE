"use client";

import Image from "next/image";
import Link from "next/link";
import ThemeSwitcher from "@/components/theme-switcher";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import styles from "./marketing.module.css";

const icons = {
  arrow: "M4 12h15m-6-6 6 6-6 6",
  chevron: "m6 9 6 6 6-6",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  play: "m9 5 11 7-11 7V5Z",
  images: "M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 5M16 8h.01",
  catalog: "M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8",
  truck: "M2 6h13v12H2zM15 10h4l3 4v4h-7M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm13 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  details: "M4 5h16v14H4zM8 9h8M8 13h8M8 16h4",
  upload: "M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5",
  sparkles: "m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Z",
  check: "m5 12 4 4L19 6",
  home: "m3 11 9-8 9 8M5 10v10h14V10",
} as const;

export type IconName = keyof typeof icons;

export function Icon({ name }: { name: IconName }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}

const nav = [
  { title: "Features", links: [["AI Product Images", "#ai-product-images"], ["Catalog Generator", "#catalog-generator"], ["Shipping Optimizer", "#shipping-optimizer"], ["Product Details", "#product-details"]] },
  { title: "Marketplaces", links: [["Meesho", "#meesho"], ["Amazon", "#amazon"], ["Flipkart", "#flipkart"]] },
  { title: "Pricing", href: "#pricing" },
  { title: "Resources", links: [["How it works", "#how-it-works"], ["FAQs", "#faq"], ["Support", "#support"]] },
];

export function MarketingHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);
  const header = useRef<HTMLElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const dropdownTrigger = useRef<HTMLButtonElement | null>(null);
  const navigation = useRef<HTMLElement>(null);

  useEffect(() => {
    if (mobileOpen) navigation.current?.querySelector("button")?.focus();
  }, [mobileOpen]);

  useEffect(() => {
    function openSupport() {
      if (window.location.hash !== "#support") return;
      const support = document.getElementById("support");
      if (support instanceof HTMLDetailsElement) support.open = true;
    }
    openSupport();
    window.addEventListener("hashchange", openSupport);
    return () => window.removeEventListener("hashchange", openSupport);
  }, []);

  useEffect(() => {
    if (!dropdown && !mobileOpen) return;

    function closeOutside(event: PointerEvent) {
      if (header.current?.contains(event.target as Node)) return;
      setDropdown(null);
      setMobileOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (dropdown) {
        setDropdown(null);
        dropdownTrigger.current?.focus();
      } else {
        setMobileOpen(false);
        mobileTrigger.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [dropdown, mobileOpen]);

  function closeNavigation() {
    setDropdown(null);
    setMobileOpen(false);
  }

  return (
    <header className={styles.header} ref={header} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeNavigation();
    }}>
      <div className={styles.navShell}>
        <Link href="/" className={styles.brand} aria-label="Octewe home">
          <Image src="/octewe-mark.png" alt="" width={32} height={31} />
          <span className="octewe-wordmark">octewe</span>
        </Link>
        <nav ref={navigation} className={styles.navigation} id="marketing-navigation" aria-label="Main navigation" data-expanded={mobileOpen}>
          {nav.map(({ title, href, links }) => {
            if (href) return <a key={title} href={href} onClick={closeNavigation}>{title}</a>;
            const id = `nav-${title.toLowerCase()}`;
            return (
              <div className={styles.navGroup} key={title}>
                <button type="button" aria-expanded={dropdown === title} aria-controls={id} onClick={(event) => {
                  dropdownTrigger.current = event.currentTarget;
                  setDropdown(dropdown === title ? null : title);
                }}>
                  {title}<Icon name="chevron" />
                </button>
                <ul className={styles.dropdown} id={id} hidden={dropdown !== title}>
                  {links?.map(([label, target]) => <li key={label}><a href={target} onClick={closeNavigation}>{label}</a></li>)}
                </ul>
              </div>
            );
          })}
          <div className={styles.mobileActions}>
            <Link href="/login" prefetch={false}>Login</Link>
            <a className={styles.primary} href="#early-access" onClick={closeNavigation}>Get Started <Icon name="arrow" /></a>
          </div>
        </nav>
        <div className={styles.headerActions}>
          <ThemeSwitcher />
          <Link className={styles.desktopLogin} href="/login" prefetch={false}>Login</Link>
          <a className={`${styles.primary} ${styles.desktopStart}`} href="#early-access" onClick={closeNavigation}>Get Started <Icon name="arrow" /></a>
          <button className={styles.mobileToggle} type="button" ref={mobileTrigger} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-controls="marketing-navigation" aria-expanded={mobileOpen} onClick={() => {
            setDropdown(null);
            setMobileOpen(!mobileOpen);
          }}><Icon name={mobileOpen ? "close" : "menu"} /></button>
        </div>
      </div>
    </header>
  );
}

export function DemoButton({ steps }: { steps: { title: string; description: string; preview: ReactNode }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const current = steps[step];

  return <>
    <button className={styles.secondary} type="button" onClick={() => {
      setStep(0);
      dialog.current?.showModal();
    }}><Icon name="play" /> See product demo</button>
    <dialog ref={dialog} className={styles.demoDialog} aria-labelledby="demo-title">
      <div className={styles.dialogHeading}>
        <h2 id="demo-title">From product to listing</h2>
        <form method="dialog"><button type="submit" aria-label="Close demo"><Icon name="close" /></button></form>
      </div>
      <div className={styles.demoSteps} role="group" aria-label="Demo steps">
        {steps.map(({ title }, index) => <button key={title} aria-pressed={index === step} type="button" onClick={() => setStep(index)}>{title}</button>)}
      </div>
      <div className={styles.demoContent} aria-live="polite">
        {current.preview}
        <p><strong>{current.title}.</strong> {current.description}</p>
      </div>
    </dialog>
  </>;
}

export function WaitlistForm() {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setFeedback(null);
    const form = event.currentTarget;
    const fields = new FormData(form);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fields.get("email"), website: fields.get("website") }),
      });
      const result = await response.json();
      const success = response.ok && result.success === true;
      setFeedback({
        success,
        message: typeof result.message === "string" ? result.message : "Unable to submit. Please try again.",
      });
      if (success) form.reset();
    } catch {
      setFeedback({ success: false, message: "Couldn’t reach the waitlist. Please try again." });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return <form className={styles.waitlist} onSubmit={submit}>
    <label htmlFor="waitlist-email">Email address</label>
    <div className={styles.formRow}>
      <input id="waitlist-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" />
      <button className={styles.primary} type="submit" disabled={pending}>{pending ? "Joining…" : "Join waitlist"}<Icon name="arrow" /></button>
    </div>
    <div hidden><label htmlFor="waitlist-website">Leave this field blank</label><input id="waitlist-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
    <p className={styles.formStatus} role="status" data-success={feedback?.success}>{feedback?.message}</p>
  </form>;
}
