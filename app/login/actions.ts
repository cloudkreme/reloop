"use server";
import { redirect } from "next/navigation";
import { demoDomain } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n";


/** State of the login popup: an error message to show inside it, or nothing. */
export type AuthState = { error?: string } | null;

export async function exploreDemo(): Promise<AuthState> {
  const client = await createClient();
  const { data: { user }, error: lookup } = await client.auth.getUser();
  // Keep existing sessions intact, including a signed-in team member.
  if (user) redirect("/dashboard?view=indonesia");
  const id=(await getLocale())==="id";
  const failed = { error: id?"Demo belum bisa dimulai. Coba lagi sebentar.":"Unable to start the demo. Please try again in a moment." };
  if (lookup && lookup.name !== "AuthSessionMissingError" && lookup.status !== 401) return failed;
  // This project requires email for join_demo_org. Use an unrouteable,
  // unique identity with a disposable secret and the normal signup rate limit.
  const { data, error } = await client.auth.signUp({
    email: `guest-${crypto.randomUUID()}@${demoDomain}`,
    password: crypto.randomUUID() + "Aa1!",
    options: { data: { account_type: "demo", scenario: "indonesia" } },
  });
  if (error || !data.session) {
    console.warn("Demo session unavailable", error?.code ?? "missing_session");
    return error?.status === 429 ? { error: id?"Demo sedang sibuk. Coba lagi beberapa menit lagi.":"Demo sign-ins are busy. Please retry in a few minutes." } : failed;
  }
  redirect("/dashboard");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {

  const id=(await getLocale())==="id";
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.toLowerCase().endsWith("@"+demoDomain)) return {error:id?"Masukkan alamat email yang valid.":"Enter a valid email address."};
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: String(formData.get("password")),
  });
  // Supabase answers the same way for an unknown email and a wrong password (it does not say which), so this is the default warning
  if (error) return { error: id?"Periksa email dan kata sandi.":"Check your email and password." };
  redirect("/dashboard");
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {

  const id=(await getLocale())==="id";
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.toLowerCase().endsWith("@"+demoDomain)) return {error:id?"Masukkan alamat email yang valid.":"Enter a valid email address."};
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: String(formData.get("password")),
  });
  if (error) {
    const t=(en:string,indo:string)=>id?indo:en;
    const m = error.message.toLowerCase();
    const msg = m.includes("already") ? t("This email is already registered. Log in instead.", "Email sudah didaftarkan. Silakan masuk.")
      : m.includes("password") ? t("The password must be at least 6 characters.", "Kata sandi minimal 6 karakter.")
      : t(`Sign-up failed: ${error.message}`, `Pendaftaran gagal: ${error.message}`);
    return { error: msg };
  }
  if (!data.session) return {error:id?"Konfirmasi akun lewat email, lalu masuk.":"Check your email to confirm your account, then log in."};
  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
