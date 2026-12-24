"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useWorkspaceAuth } from "@/components/workspace-auth-provider";
import { createClient } from "@/lib/supabase/client";

export default function AccountMenu() {
  const [supabase] = useState(() => createClient());
  const user = useWorkspaceAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function outside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const name = user.name;
  const initial = Array.from(name)[0]?.toUpperCase() || "U";

  async function handleSignOut() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const { error } = await supabase.auth.signOut({
        scope: "local",
      });

      if (error) throw error;

      window.location.replace("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div ref={rootRef} className="relative" onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Account options"
        aria-expanded={open}
        aria-controls={open ? "workspace-account-menu" : undefined}
        disabled={busy}
        onClick={() => setOpen(value => !value)}
        className="flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3285A5] disabled:opacity-60"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#20242A] text-xs font-semibold text-white ring-2 ring-[var(--border)]">
          {initial}
        </span>

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-3.5 w-3.5 text-[var(--muted)]"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div id="workspace-account-menu" className="absolute right-0 top-full z-50 mt-3 w-[260px] max-w-[calc(100vw-32px)] rounded-lg border border-[var(--border)] bg-[var(--card)] p-2 shadow-[var(--shadow-elevated)]">
          <div className="flex items-center gap-3 px-3 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#20242A] text-sm font-semibold text-white">
              {initial}
            </span>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                {name}
              </p>
              <p className="truncate text-xs text-[var(--muted)]">
                {user.email || user.phone || "Signed in"}
              </p>
            </div>
          </div>

          <div className="my-1 border-t border-[var(--border)]" />

          <Link
            href="/account-settings"
            prefetch={false}
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
          >
            Account settings
          </Link>

          <button
            type="button"
            disabled={busy}
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] disabled:opacity-50"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M10 17l5-5-5-5M15 12H3M14 3h6v18h-6" />
            </svg>

            {busy ? "Signing out..." : "Sign out"}
          </button>

          {error && (
            <p role="alert" className="px-3 py-2 text-xs text-[var(--danger)]">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
