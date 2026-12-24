import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import ThemeSwitcher from "@/components/theme-switcher";
import MarketingFooter from "../marketing-footer";
import marketing from "../marketing.module.css";
import styles from "./legal.module.css";

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${marketing.marketing} ${styles.layout}`}>
      <a className={marketing.skip} href="#legal-content">Skip to content</a>
      <header className={marketing.header}>
        <div className={`${marketing.navShell} ${styles.headerInner}`}>
          <Link className={marketing.brand} href="/" aria-label="Octewe home">
            <Image src="/octewe-mark.png" alt="" width={32} height={31} />
            <span className="octewe-wordmark">octewe</span>
          </Link>
          <div className={styles.actions}>
            <Link href="/">Home</Link>
            <ThemeSwitcher />
          </div>
        </div>
      </header>
      <main id="legal-content" tabIndex={-1}>{children}</main>
      <MarketingFooter />
    </div>
  );
}
