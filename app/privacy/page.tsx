import { Suspense } from "react";
import { connection } from "next/server";
import {getLocale} from "@/lib/i18n"
import LangSwitch from "@/components/LangSwitch"
import Link from "next/link";
import { Inter, EB_Garamond } from "next/font/google";
import AppShell from "@/components/AppShell";
import Section from "@/components/Section";
import { CARD, LINK, PageTitle } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { deleteAccount } from "./actions";

/**
 * Data & Privacy. What the prototype stores, where, and what goes to the AI.
 * Public page: signed-out visitors see it in the landing page's frame; signed-in users see it inside the app (sidebar kept).
 */

const body = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-body" });
const display = EB_Garamond({ subsets: ["latin", "vietnamese"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-display" });

export const metadata = { title: "Data & Privacy" };

export default function Privacy({searchParams}:{searchParams:Promise<{error?:string}>}){
 return <Suspense fallback={null}><Content params={searchParams}/></Suspense>
}
async function Content({params}:{params:Promise<{error?:string}>}){
 await connection()
 const {data:{user}}=await (await createClient()).auth.getUser()
 const {error}=await params
 const locale=await getLocale()
 const t=(en:string,indo:string)=>locale==="id"?indo:en
 const page=<>
  <PageTitle title={t("Data & Privacy","Data & Privasi")} sub={t("ReLoop AI · Indonesia research prototype","ReLoop AI · Prototipe riset Indonesia")}/>
  <Section title={t("Order data","Data pesanan")}>
   <div className={CARD+" space-y-3 leading-relaxed"}>
    <p>{t("The demo uses 5,000 synthetic orders. ZALORA Indonesia is the case study. No retailer records or customer survey responses power the simulator.","Demo memakai 5.000 pesanan sintetis untuk studi kasus ZALORA Indonesia. Simulator tidak menggunakan data toko atau respons survei pelanggan.")}</p>
    <p>{t("CSV imports and scenario settings stay in session storage for this browser tab, separated by account. Use anonymous test identifiers only. Clear an import in Upload data or close the tab. Downloaded files remain on your device.","Impor CSV dan pengaturan skenario disimpan per akun di tab browser ini. Gunakan ID uji anonim. Hapus impor melalui Unggah data atau tutup tab. Berkas unduhan tetap tersimpan di perangkat.")}</p>
   </div>
  </Section>
  <Section title={t("Accounts and access","Akses dan akun")}>
   <div className={CARD+" space-y-3 leading-relaxed"}>
    <p>{t("Supabase Auth handles sign-in and session cookies. Explore Demo creates a unique account with a generated identifier and records sign-in time. Standard registration uses the email you provide.","Supabase Auth mengelola login dan cookie sesi. Eksplor Demo membuat akun unik dengan ID otomatis dan mencatat waktu masuk. Pendaftaran biasa memakai email yang kamu masukkan.")}</p>
    <p>{t("Logging out ends access to a guest account. The record remains in Supabase. To remove it, delete your account before logging out.","Setelah keluar, kamu kehilangan akses ke akun tamu. Catatannya tetap tersimpan di Supabase. Untuk menghapusnya, hapus akun sebelum keluar.")}</p>
    {error&&<p role="alert">{error}</p>}
    {user&&<details><summary className="cursor-pointer font-semibold">{t("Delete my account","Hapus akun saya")}</summary>
     <p className="mt-3">{t("This permanently deletes your login and any personal datasets, saved cost settings and models owned by this account. This cannot be undone.","Tindakan ini menghapus akun, data pribadi, pengaturan biaya, dan model milik akun secara permanen. Tindakan ini tidak bisa dibatalkan.")}</p>
     <form action={deleteAccount} className="mt-4"><button className={LINK}>{t("Yes, delete my account","Ya, hapus akun saya")}</button></form>
    </details>}
   </div>
  </Section>
 </>
 return user?<AppShell indonesia email={user.email} qs="?privacy">{page}</AppShell>:<main className={body.className+" "+display.variable+" mx-auto max-w-4xl px-6 py-14 text-[#174538]"}><LangSwitch lang={locale}/><Link className={LINK+" mb-8 inline-block"} href="/">← ReLoop AI</Link>{page}</main>
}
