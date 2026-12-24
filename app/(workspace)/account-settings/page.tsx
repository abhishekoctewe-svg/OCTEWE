"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { WorkspaceIcon } from "@/components/workspace-navigation";
import { useWorkspaceAuth } from "@/components/workspace-auth-provider";
import { saveWorkspaceProfile, type ProfileResult } from "./profile-action";
import styles from "./profile.module.css";

const initialProfileResult: ProfileResult = { status: "idle", message: "" };

export default function AccountSettings() {
  const user = useWorkspaceAuth();
  const [result, save, saving] = useActionState(saveWorkspaceProfile, initialProfileResult);
  const [fullName, setFullName] = useState(user.profileName);
  const [contactPhone, setContactPhone] = useState(user.contactPhone);

  return <section id="account-settings" className="mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-6 lg:px-8" aria-labelledby="account-title" tabIndex={-1}>
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm">
      <h2 id="account-title" className="text-[22px] font-semibold tracking-tight">Account settings</h2>
      <form action={save} className={styles.profileForm} aria-busy={saving}>
        <input type="hidden" name="account" value={user.id} />
        <fieldset disabled={saving} className={styles.profileFields}>
          <div className={styles.profileField}>
            <label htmlFor="profile-full-name">Full name</label>
            <input id="profile-full-name" name="fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" minLength={2} maxLength={100} required />
          </div>
          <div className={styles.profileField}>
            <label htmlFor="profile-contact-phone">Contact mobile</label>
            <input id="profile-contact-phone" name="contactPhone" type="tel" value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} autoComplete="tel" maxLength={40} required={Boolean(user.contactPhone)} aria-describedby="profile-contact-hint" />
            <p id="profile-contact-hint">Include the country code. This number is for contact only.</p>
          </div>
        </fieldset>
        <div className={styles.profileActions}>
          <button className={styles.primary} type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
          {result.status !== "idle" && !saving && <p className={result.status === "error" ? styles.formError : styles.panelNote} role={result.status === "error" ? "alert" : "status"}>{result.message}</p>}
        </div>
      </form>
      <div className={styles.profileIdentity}>
        <dl><dt>Sign-in email</dt><dd dir="auto">{user.email || "No email on file"}</dd></dl>
        {user.email && <Link href="/auth/forgot" prefetch={false} className={styles.inlineLink}>Reset password <WorkspaceIcon name="arrow" size={15} /></Link>}
      </div>
    </div>
  </section>;
}
