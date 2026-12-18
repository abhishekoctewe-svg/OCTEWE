import { redirect } from "next/navigation";
import { getVerifiedWorkspaceUser } from "@/lib/workspace-auth";
import ShippingOptimizerClient from "./shipping-optimizer-client";

export const dynamic = "force-dynamic";

export default async function ShippingOptimizerPage() {
  const {
    data: { user },
    error,
  } = await getVerifiedWorkspaceUser();

  if (error || !user) {
    redirect("/login?next=/shipping-optimizer");
  }

  return (
    <ShippingOptimizerClient
      key={user.id}
      userId={user.id}
    />
  );
}
