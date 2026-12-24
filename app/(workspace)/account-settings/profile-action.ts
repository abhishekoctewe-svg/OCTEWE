"use server";

import { isWorkspaceRestricted } from "@/lib/workspace-access-policy";


import { revalidatePath } from "next/cache";
import { normalizeFullName, normalizePhone } from "@/lib/auth-flow";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedWorkspaceUser } from "@/lib/workspace-auth";

export type ProfileResult = { status: "idle" | "success" | "error"; message: string };

export async function saveWorkspaceProfile(_: ProfileResult, fields: FormData): Promise<ProfileResult> {
  if (isWorkspaceRestricted()) {
    return { status: "error", message: "Workspace access is not available yet." };
  }

  try {
    const { data: { user }, error } = await getVerifiedWorkspaceUser();
    if (error || !user || fields.get("account") !== user.id) {
      return { status: "error", message: "Your session changed. Sign in again before saving." };
    }

    const fullName = normalizeFullName(fields.get("fullName"));
    if (!fullName) return { status: "error", message: "Enter a full name between 2 and 100 characters." };

    const mobile = fields.get("contactPhone");
    const contactPhone = normalizePhone(mobile);
    if (!contactPhone && (mobile !== "" || normalizePhone(user.user_metadata?.contact_phone))) {
      return { status: "error", message: "Enter your mobile number with its country code." };
    }

    const supabase = await createClient();
    const { error: updateError } = await supabase.auth.updateUser({
      data: { full_name: fullName, ...(contactPhone ? { contact_phone: contactPhone } : {}) },
    });
    if (updateError) return { status: "error", message: "Your changes couldn’t be saved. Try again." };
  } catch {
    return { status: "error", message: "Your changes couldn’t be saved. Try again." };
  }

  revalidatePath("/account-settings");
  return { status: "success", message: "Profile saved." };
}
