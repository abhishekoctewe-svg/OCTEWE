import { isWorkspaceRestricted } from "@/lib/workspace-access-policy";

const destinations = new Set([
  "/dashboard", "/account-settings", "/catalog-generator", "/shipping-optimizer",
  "/ai-images", "/product-details", "/coming-soon",
]);

export function authDestination(value: unknown, production = isWorkspaceRestricted()) {
  if (production) return "/coming-soon";
  return typeof value === "string" && destinations.has(value) ? value : "/dashboard";
}

export function authStepPath(step: "verify" | "profile", next: unknown) {
  return "/auth/" + step + "?next=" + encodeURIComponent(authDestination(next));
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

export function normalizeFullName(value: unknown) {
  if (typeof value !== "string" || /[\x00-\x1f\x7f]/.test(value)) return null;
  const name = value.trim().replace(/\s+/g, " ");
  return name.length >= 2 && name.length <= 100 ? name : null;
}

export function validNewPassword(password: unknown, confirmation: unknown): password is string {
  return typeof password === "string" && password.length >= 8 &&
    new TextEncoder().encode(password).length <= 72 && password === confirmation;
}

export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  return local.slice(0, 1) + "•••@" + domain.slice(0, 1) + "•••" + domain.slice(domain.lastIndexOf("."));
}
