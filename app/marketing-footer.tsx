import Image from "next/image";
import Link from "next/link";
import styles from "./marketing.module.css";

const groups = [
  { name: "Product", links: [["Features", "#features"], ["Marketplaces", "#marketplaces"], ["Pricing", "#pricing"]] },
  { name: "Resources", links: [["How it works", "#how-it-works"], ["FAQs", "#faq"]] },
  { name: "Company", links: [["About Octewe", "#about"], ["Early access", "#early-access"]] },
  { name: "Support", links: [["Support availability", "#support"], ["Login", "/login"]] },
  { name: "Legal", links: [["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"]] },
];

export default function MarketingFooter({ homepage = false }: { homepage?: boolean }) {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.shell} ${styles.footerGrid}`}>
        <div>
          <Link className={styles.brand} href="/" aria-label="Octewe home">
            <Image src="/octewe-mark.png" alt="" width={30} height={29} />
            <span className="octewe-wordmark">octewe</span>
          </Link>
          <p>AI workspace for online sellers.</p>
        </div>
        {groups.map(({ name, links }) => (
          <nav aria-label={`Footer ${name}`} id={name === "Legal" ? "legal" : undefined} key={name}>
            <h2>{name}</h2>
            <ul>{links.map(([label, target]) => (
              <li key={label}>
                {target.startsWith("#") ? <a href={homepage ? target : `/${target}`}>{label}</a> : <Link href={target}>{label}</Link>}
              </li>
            ))}</ul>
          </nav>
        ))}
      </div>
      <div className={`${styles.shell} ${styles.footerBottom}`}><p>© 2026 Octewe</p></div>
    </footer>
  );
}
