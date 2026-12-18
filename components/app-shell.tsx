"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import AccountMenu from "@/components/account-menu";
import ThemeSwitcher from "@/components/theme-switcher";
import { WorkspaceIcon, workspaceHome, workspaceTools } from "./workspace-navigation";
import styles from "./app-shell.module.css";

const groups = [
  { title: "Workspace", links: [workspaceHome] },
  { title: "Tools", links: workspaceTools },
];

function matchesRoute(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function WorkspaceNav({ pathname, close }: { pathname: string; close?: () => void }) {
  return <nav className={styles.nav} aria-label="Workspace navigation">
    {groups.map(({ title, links }) => <div key={title}>
      <p className={styles.navHeading}>{title}</p>
      <ul>{links.map(({ name, href, icon }) => <li key={href}>
        <Link href={href} prefetch={false} aria-current={matchesRoute(pathname, href) ? "page" : undefined} onClick={close}>
          <WorkspaceIcon name={icon} />{name}
        </Link>
      </li>)}</ul>
    </div>)}
  </nav>;
}

function WorkspaceBrand() {
  return <Link href="/dashboard" aria-label="Octewe dashboard" className={styles.brand} prefetch={false}>
    <Image src="/octewe-mark.png" width={30} height={29} alt="" />
    <span className="octewe-wordmark">octewe</span>
  </Link>;
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const pageTitle = [workspaceHome, ...workspaceTools].find(({ href }) => matchesRoute(pathname, href))?.name || "Workspace";
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 961px)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches && drawer.current?.open) drawer.current.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return <div className={styles.shell}>
    <a className={styles.skip} href="#workspace-main">Skip to workspace content</a>
    <aside className={styles.sidebar}>
      <WorkspaceBrand />
      <WorkspaceNav pathname={pathname} />
    </aside>

    <div className={styles.body}>
      <header className={styles.header}>
        <div className={styles.headerStart}>
          <div className={styles.mobileBrand}>
            <button className={styles.menuButton} type="button" ref={drawerTrigger} aria-label="Open workspace navigation" aria-haspopup="dialog" aria-controls="workspace-drawer" onClick={() => drawer.current?.showModal()}>
              <WorkspaceIcon name="menu" />
            </button>
            <WorkspaceBrand />
          </div>
          <p className={styles.breadcrumb}>{pageTitle}</p>
        </div>
        <div className={styles.headerActions}>
          <ThemeSwitcher />
          <AccountMenu />
        </div>
      </header>
      <main id="workspace-main" className={styles.main} tabIndex={-1}>{children}</main>
    </div>

    <dialog className={styles.drawer} id="workspace-drawer" aria-label="Workspace menu" ref={drawer} onClose={() => drawerTrigger.current?.focus()} onClick={(event) => {
      if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX > bounds.right || event.clientX < bounds.left) drawer.current?.close();
      }
    }}>
      <div className={styles.drawerHeader}>
        <WorkspaceBrand />
        <form method="dialog"><button type="submit" className={styles.menuButton} aria-label="Close workspace navigation"><WorkspaceIcon name="close" /></button></form>
      </div>
      <WorkspaceNav pathname={pathname} close={() => drawer.current?.close()} />
    </dialog>
  </div>;
}
