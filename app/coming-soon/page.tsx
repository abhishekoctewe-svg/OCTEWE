import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Coming Soon",
  description: "Octewe is getting ready for launch.",
};

export default async function ComingSoonPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  async function signOut() {
    "use server";
    const client = await createClient();
    await client.auth.signOut();
    redirect("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--workspace)] px-5 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center shadow-sm sm:p-12">
        <div className="mb-8 font-[var(--font-manrope)] text-3xl font-bold tracking-tight text-[color:var(--foreground)]">
          octewe<span className="text-[color:var(--feature-text-3285a5)]">.</span>
        </div>

        <p className="text-sm font-semibold tracking-[0.2em] text-[color:var(--feature-text-3285a5)]">
          SOMETHING BIG IS COMING
        </p>

        <h1 className="mt-5 font-[var(--font-lora)] text-4xl font-semibold leading-tight text-[color:var(--foreground)] sm:text-5xl">
          The future of ecommerce operations.
        </h1>

        <p className="mx-auto mt-5 max-w-md text-base leading-7 text-[color:var(--muted)]">
          We're building Octewe to make ecommerce operations simpler, smarter and more automated.
          Your workspace is getting ready.
        </p>

        <div className="mx-auto mt-9 h-1.5 max-w-xs overflow-hidden rounded-full bg-[var(--border)]">
          <div className="h-full w-2/3 rounded-full bg-[#3285A5]" />
        </div>

        <p className="mt-4 text-sm text-[color:var(--muted)]">
          Signed in as {user.email}
        </p>

        <form action={signOut} className="mt-8">
          <button
            type="submit"
            className="rounded-lg border border-[var(--border-strong)] px-5 py-3 text-sm font-semibold text-[color:var(--foreground)] transition hover:border-[#3285A5] hover:text-[color:var(--feature-text-3285a5)]"
          >
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}
