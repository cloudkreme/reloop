// For UI routing only. Permissions still come from Supabase membership and RLS.
export const demoDomain = "demo.reloop.invalid";
export function isDemoEmail(email?: string) {
  return email?.endsWith("@" + demoDomain) ?? false;
}
