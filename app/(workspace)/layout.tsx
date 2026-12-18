import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/app-shell";
import WorkspaceAuthProvider from "@/components/workspace-auth-provider";
import { getVerifiedWorkspaceUser } from "@/lib/workspace-auth";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const {
    data: { user },
    error,
  } = await getVerifiedWorkspaceUser();

  if (error || !user) {
    redirect("/login");
  }

  const rawName = [user.user_metadata?.full_name, user.user_metadata?.name]
    .find((value): value is string => typeof value === "string" && Boolean(value.trim()));
  const name = rawName?.trim().slice(0, 100) || user.email?.split("@")[0] || "Account";

  return (
    <WorkspaceAuthProvider
      key={user.id}
      initialUser={{
        id: user.id,
        email: user.email || "",
        name,
        phone: user.phone && user.phone_confirmed_at ? "+" + user.phone.replace(/^\+/, "") : undefined,
      }}
    >
      <AppShell>{children}</AppShell>
    </WorkspaceAuthProvider>
  );
}
