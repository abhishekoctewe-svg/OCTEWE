import type { Metadata } from "next";
import Link from "next/link";
import { WorkspaceIcon, workspaceTools } from "@/components/workspace-navigation";
import { DashboardActivity, DashboardWelcome } from "./dashboard-account";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "Workspace overview" };

export default function DashboardPage() {
  return <div className={styles.dashboard}>
    <section className={styles.hero} aria-labelledby="dashboard-title">
      <div className={styles.heroContent}>
        <p className={styles.eyebrow}>Workspace overview</p>
        <DashboardWelcome />
        <p className={styles.description}>Create catalogs, prepare product images, and get your next listing ready.</p>
        <Link href="/catalog-generator" prefetch={false} className={styles.primary}>Create a catalog <WorkspaceIcon name="arrow" size={17} /></Link>
      </div>
      <div className={styles.heroArt} aria-hidden="true">
        {workspaceTools.map(({ name, icon }) => <span key={name}><WorkspaceIcon name={icon} size={26} /></span>)}
      </div>
    </section>

    <section className={styles.section} aria-labelledby="workspace-tools">
      <div className={styles.sectionHeading}>
        <h2 id="workspace-tools">Your tools</h2>
        <p>Start with what you need for your next listing.</p>
      </div>
      <div className={styles.tools}>
        {workspaceTools.map(({ name, href, description, icon }) => <Link href={href} prefetch={false} className={styles.tool} key={href}>
          <div className={styles.toolTop}><span className={styles.iconTile}><WorkspaceIcon name={icon} /></span><WorkspaceIcon name="arrow" size={17} /></div>
          <h3>{name}</h3>
          <p>{description}</p>
        </Link>)}
      </div>
    </section>

    <DashboardActivity />

    <section className={styles.status} aria-labelledby="workspace-access">
      <div>
        <h2 id="workspace-access">Workspace access</h2>
        <p>Billing is pending. Sales and order metrics require a connected marketplace.</p>
      </div>
      <span className={styles.statusBadge}>Pre-launch</span>
    </section>
  </div>;
}
