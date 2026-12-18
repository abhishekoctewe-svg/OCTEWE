import type { User } from "@supabase/supabase-js";

const destinations = new Set([
  "/dashboard", "/catalog-generator", "/shipping-optimizer",
  "/ai-images", "/product-details", "/coming-soon",
]);

export function authDestination(value: unknown, production = process.env.NODE_ENV === "production") {
  if (production) return "/coming-soon";
  return typeof value === "string" && destinations.has(value) ? value : "/dashboard";
}

export function needsMobileVerification(user: User) {
  // Older password accounts retain access even after Supabase links a Google identity.
  const providers = user.identities?.map(({ provider }) => provider);
  const googleOnly = providers?.length
    ? providers.includes("google") && !providers.includes("email")
    : user.app_metadata.provider === "google";
  return googleOnly && !(user.phone && user.phone_confirmed_at);
}

export function mobileOnboardingPath(next: unknown) {
  return "/auth/mobile?next=" + encodeURIComponent(authDestination(next));
}

export function normalizePhone(value: unknown) {
  if (typeof value !== "string" || value.length > 40 || !/^\+[\d ().-]+$/.test(value.trim())) return null;
  const phone = value.trim().replace(/[ ().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

export function normalizeContactEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
