import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Inter, EB_Garamond } from "next/font/google";
import RecTag from "@/components/RecTag";
import { createClient } from "@/lib/supabase/server";
import LoginModal, { LoginTrigger } from "@/components/LoginModal";
import ExploreDemo from "@/components/ExploreDemo";
import SmoothLink from "@/components/SmoothLink";
import LangSwitch from "@/components/LangSwitch";
import { getLocale, getT, type T, type Fmt } from "@/lib/i18n";
import orders from "@/data/idr.json"
import {compareChannels,demoDefaults,defaultMode} from "@/lib/indonesia"
const body = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-body" });
const display = EB_Garamond({ subsets: ["latin", "vietnamese"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-display" });


const H = "font-[family-name:var(--font-display)] font-normal tracking-tight";
/** Numbers always use the body font, however big they are; the serif is for headings only. */
const NUM = "font-medium tracking-tight";
const BTN = "inline-block rounded-[9px] px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-85";

export default function Landing() {
  return (
    <div className={`${body.variable} ${display.variable} min-h-screen w-full bg-white font-[family-name:var(--font-body)] text-[#174538]`}>
      {/* Load animation: content rises and fades in; switched off for people who prefer less motion */}
      <style>{`
        @keyframes rl-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        .rl-rise { animation: rl-rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .rl-delay { animation-delay: 0.18s; }
        @media (prefers-reduced-motion: reduce) { .rl-rise { animation: none; } }
      `}</style>
      <Suspense fallback={<p className="p-6">…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  await connection();
  const { f } = await getT();
  const locale=await getLocale();
  const id=locale==="id";
  const t:T = (en,indo)=>id?indo:en;
  const { data: { user } } = await (await createClient()).auth.getUser();
  const result=compareChannels(orders,demoDefaults,defaultMode,"Lowest viable cost")
  const {drop,pickup:courier}=result.rows[0]
  const cta=user?"/dashboard":"/login"
  const steps=[
    [t("Choose orders","Pilih pesanan"),t("Start with 5,000 synthetic orders or import an anonymous CSV.","Mulai dengan 5.000 pesanan sintetis atau impor CSV anonim.")],
    [t("Estimate product returns","Perkirakan retur produk"),t("A historical model ranks orders. Choose a scenario for the average return rate.","Model historis mengurutkan pesanan. Pilih skenario untuk rata-rata tingkat retur.")],
    [t("Compare return channels","Bandingkan kanal pengembalian"),t("The Reuse Viability Score weighs cost (55%), bag recovery (30%) and reuse cycles (15%).","Skor kelayakan pakai ulang (RVS) mempertimbangkan biaya (55%), pengembalian tas (30%), dan siklus pakai (15%).")],
    [t("Export the packing list","Ekspor daftar pengemasan"),t("Only orders within the Rp270 cost limit and allocation cap can ship reusable.","Pesanan bisa memakai tas pakai ulang jika memenuhi batas biaya Rp270 dan kuota alokasi.")]
  ]
  const features=[
    [t("Dashboard","Dasbor"),t("See what qualifies and why the team might hold back.","Lihat pesanan yang memenuhi syarat dan alasan menunda alokasi.")],
    [t("Orders","Pesanan"),t("Compare pickup and drop-off on the same order.","Bandingkan penjemputan dan setor mandiri untuk pesanan yang sama.")],
    [t("Pack recovery","Pengembalian tas"),t("Estimate how many bags come back with products or separately.","Perkirakan jumlah tas yang kembali bersama barang atau secara terpisah.")],
    [t("Simulator","Simulator"),t("Change fees, recovery and handling assumptions.","Ubah biaya, peluang pengembalian, dan asumsi penanganan.")],
    [t("Report","Laporan"),t("Compare ranking methods using the same eligible orders.","Bandingkan metode pemeringkatan untuk pesanan layak yang sama.")],
    [t("AI model","Model AI"),t("Review historical test results and the limits of applying them in Indonesia.","Tinjau hasil uji historis dan batas penerapannya di Indonesia.")]
  ]

  return (
    <>
      {/* Header: white bar */}
      <div className="border-b border-[#174538]/15 bg-white text-[#174538]">
        <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="text-lg font-semibold uppercase tracking-[0.12em]">ReLoop AI</Link>
          <nav className="hidden gap-6 text-sm md:flex">
            <SmoothLink href="#how" className="hover:underline">{t("Workflow","Alur kerja")}</SmoothLink>
            <SmoothLink href="#features" className="hover:underline">{t("Features","Fitur")}</SmoothLink>
            <SmoothLink href="#results" className="hover:underline">{t("Results","Hasil")}</SmoothLink>
            <SmoothLink href="#team" className="hover:underline">{t("Team","Tim")}</SmoothLink>
          </nav>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <LangSwitch lang={locale} size="lg" />
            <Cta href={cta} signedIn={!!user} className={`${BTN} bg-[#174538] text-[#FFFEF6]`}>
              {user ? t("Open app","Buka aplikasi") : t("Log in","Masuk")}
            </Cta>
          </div>
        </header>
      </div>

      {/* Hero: fills the screen below the menu, text on top, live example below */}
      <section className="bg-gradient-to-b from-[#2F594F] to-[#264840] text-[#FFFEF6]">
        <div className="mx-auto flex min-h-[calc(100svh-73px)] max-w-4xl flex-col items-center justify-center gap-12 px-6 py-16 text-center">
          <div className="rl-rise">
            <h1 className={`${H} text-5xl leading-[1.05] md:text-7xl`}>
              {t("Predict the return.","Prediksi retur.")}<br />
              <em className="italic">{t("Choose the right package.","Pilih kemasan yang tepat.")}</em>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed opacity-90">
              {t("ReLoop AI compares the cost of reusable and single-use packaging for each fashion order. Explore the ZALORA Indonesia case study with synthetic data.","ReLoop AI membandingkan biaya kemasan pakai ulang dan sekali pakai untuk tiap pesanan fesyen. Jelajahi studi kasus ZALORA Indonesia dengan data sintetis.")}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ExploreDemo id={id} className={`${BTN} bg-white text-[#174538]`} />
              <SmoothLink href="#how" className={`${BTN} border border-[#FFFEF6]/70`}>{t("See how it works","Lihat cara kerja")}</SmoothLink>
            </div>
          </div>

          {/* Synthetic example: same order, two return channels */}
          <div className="rl-rise rl-delay grid w-full overflow-hidden rounded-[9px] bg-white text-left text-[#174538] md:grid-cols-[1fr_1.3fr] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.5)]">
              {/* Left column: the order, with the return probability as a band along the bottom */}
              <div className="flex flex-col">
                <div className="flex-1 p-6">
                <p className="mb-4 text-sm font-semibold text-[#355E3B]">{t("Synthetic example","Contoh sintetis")}</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
                  {[
                    [t("Order","Pesanan"),drop.id],[t("Value","Nilai"),"Rp"+drop.value.toLocaleString("id-ID")],
                    [t("Items","Jumlah barang"),String(drop.qty)],[t("Multiple sizes","Beberapa ukuran"),drop.multi?t("Yes","Ya"):t("No","Tidak")],["Voucher",drop.voucher?t("Used","Dipakai"):t("None","Tidak ada")],
                  ].map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-[#355E3B]">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-[#174538]/15 bg-[#FFFEF6] px-6 py-3.5">
                  <p className="font-medium">{t("Return probability","Peluang retur")}</p>
                  <p className="text-xl font-bold leading-none">{f.pct(drop.p)}</p>
                </div>
              </div>
              {/* Right column: the two answers; the divider runs the full height of the box */}
              <div className="border-t border-[#174538]/15 p-6 md:border-l md:border-t-0">
                <div className="grid gap-3 sm:grid-cols-2">
                  <ResultCard t={t} f={f} title={t("Pack comes back by drop-off","Tas disetor mandiri")} r={drop} />
                  <ResultCard t={t} f={f} title={t("Courier picks up the pack","Tas dijemput kurir")} r={courier} />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#355E3B]">
                  {t("Both channels exceed the Rp270 limit for this order. Try different recovery costs in the simulator.","Biaya kedua kanal melebihi Rp270 untuk pesanan ini. Coba ubah biaya pengembalian di simulator.")}
                </p>
              </div>
          </div>
        </div>
      </section>

      {/* Problem: cream block */}
      <section className="w-full border-y border-[#174538]/10 bg-[#FFFEF6]">
        <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <h2 className={`${H} text-4xl leading-tight`}>{t("Reusable isn't automatically better.","Tas pakai ulang belum tentu lebih hemat.")}</h2>
            <p className="mt-4 leading-relaxed text-[#355E3B]">
              {t("Brands want less single-use packaging, but sending a courier back for every empty pack can cost more than the pack itself.","Merek ingin mengurangi kemasan sekali pakai, tetapi ongkos menjemput satu tas kosong bisa melebihi harga tas itu sendiri.")}
            </p>
          </div>
          <TintStat value="Rp10.000" label={t("Standard parcel tariff used to model one pickup in Jakarta","Tarif paket reguler sebagai acuan biaya satu penjemputan di Jakarta")}/>
          <TintStat value="Rp300" label={t("Per bag if 100 empty bags share a Rp30.000 shipment. Actual capacity needs testing.","Per tas jika 100 tas berbagi ongkir Rp30.000. Kapasitas sebenarnya perlu diuji.")}/>
        </div>
        </div>
      </section>

      {/* One flow */}
      <section id="how" className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead title={t("Orders to packing list in four steps","Empat langkah dari pesanan ke daftar pengemasan")} />
        <ol className="mt-12 grid gap-px overflow-hidden rounded-[9px] border border-[#174538]/20 bg-[#174538]/20 md:grid-cols-4">
          {steps.map(([title, text], i) => (
            <li key={title} className="bg-[#FFFEF6] p-6">
              <p className={`${NUM} text-5xl text-[#355E3B]`}>{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-6 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#355E3B]">{text}</p>
            </li>
          ))}
        </ol>
        {/* What each RVS band means */}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {[
            [t("REUSABLE","PAKAI ULANG"), "RVS ≥ 70", t("Ship in a reusable pack.","Kirim dengan tas pakai ulang."), "border border-[#b7dccf] bg-[#DEF4EE] text-[#174538]"],
            [t("REVIEW","TINJAU"), "RVS 40–69", t("Use single-use pending review.","Gunakan kemasan sekali pakai selama menunggu tinjauan."), "border border-[#d4e3a9] bg-[#F5FBE2] text-[#174538]"],
            [t("SINGLE-USE","SEKALI PAKAI"), t("RVS below 40","RVS di bawah 40"), t("Ship in a single-use pack.","Kirim dengan kemasan sekali pakai."), "border border-[#174538]/25 bg-[#FFFDD0] text-[#174538]"],
          ].map(([name, range, text, style]) => (
            <div key={name} className={`flex items-baseline justify-between gap-4 rounded-[9px] px-5 py-4 ${style}`}>
              <div>
                <p className="font-semibold tracking-wide">{name}</p>
                <p className="mt-1 text-sm opacity-85">{text}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold">{range}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-[#174538]/15">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <SectionHead title={t("Everything in one place","Semua dalam satu tempat")} />
          <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([title, text]) => (
              <div key={title} className="border-t-2 border-[#174538] pt-4">
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#355E3B]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Results: key stats in deep green */}
      <section id="results" className="mx-auto max-w-6xl px-6 pb-24">
        <SectionHead title={t("What the simulator shows","Hasil simulasi")} />
        <p className="mt-3 text-sm text-[#355E3B]">
          {t("5,000 synthetic orders · Indonesia · 20% assumed product returns. These estimates use the initial settings.","5.000 pesanan sintetis · Indonesia · Asumsi retur produk 20%. Estimasi memakai pengaturan awal.")}
        </p>
        <div className="mt-10 grid gap-3 md:grid-cols-4">
          <GreenStat value={f.n(result.goal)} label={t("Reusable target at 40%","Target pakai ulang 40%")}/>
          <GreenStat value={f.n(result.count)} label={t("Orders approved for reuse","Pesanan yang disetujui untuk pakai ulang")}/>
          <GreenStat value="Rp270" label={t("Single-use cost per shipment","Biaya sekali pakai per pengiriman")}/>
          <GreenStat value={"Rp"+Math.round(result.saved).toLocaleString("id-ID")} label={t("Projected savings across all orders","Proyeksi penghematan seluruh pesanan")}/>
        </div>
      </section>
      {/* Team */}
      <section id="team" className="border-t border-[#174538]/15">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <SectionHead title={t("The Loopies","The Loopies")} />
          <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Diva Meilla Nisyah, B.M.", t("Business dev. & partnerships","Pengembangan bisnis dan kemitraan")],
              ["Permata Andini Sinaga, B.M.", t("Finance, impact & compliance","Keuangan, dampak, dan kepatuhan")],
              ["Aisha Nasywa Emiliana, B.Eng.", t("Operations & recovery system","Operasional dan pengembalian tas")],
              ["I Ketut Veda Suputra, B.Cs.", t("AI, website, data & product","AI, situs, data, dan produk")],
              ["Kadek Suci Handayani", "The Loopies"],
            ].map(([name, role]) => (
              <div key={name} className="border-t-2 border-[#174538] pt-4">
                <p className={`${H} text-xl`}>{name}</p>
                <p className="mt-1 text-sm text-[#355E3B]">{role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <GreenSection>
        <div className="py-8 text-center">
          <h2 className={`${H} text-4xl md:text-6xl`}><em className="italic">{t("The right package for every order.","Kemasan yang tepat untuk setiap pesanan.")}</em></h2>
          <p className="mx-auto mt-5 max-w-2xl opacity-85">
            {t("Explore the orders, test the assumptions and download a packing list.","Jelajahi pesanan, uji asumsi, dan unduh daftar pengemasan.")}
          </p>
          <ExploreDemo id={id} className={`${BTN} mt-8 bg-white text-[#174538]`} />
        </div>
      </GreenSection>

      {/* Login popup: opened by the Log in / demo buttons, or by ?login=1 */}
      {!user && (
        <LoginModal fontClass={`${body.className} ${display.variable}`} copy={{id,
          title: t("Log in","Masuk"),
          password: t("Password","Kata sandi"),
          passwordHint: t("Min. 6 characters","Minimal 6 karakter"),
          login: t("Log in","Masuk"),
          signup: t("Sign up","Daftar"),
          close: t("Close","Tutup"),
          demo: t("Individual accounts","Akun pribadi"),
          guideTitle: t("For judges and viewers","Untuk juri dan pengunjung"),
          guide: t("Start a ZALORA Indonesia demo session with synthetic orders. No email or password needed.","Mulai demo ZALORA Indonesia dengan pesanan sintetis tanpa email atau kata sandi."),
          note:t("Use a separate account to try CSV import. Only upload anonymous test orders.","Gunakan akun pribadi untuk mencoba impor CSV. Unggah hanya pesanan uji anonim."),
        }} />
      )}


      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-6 py-8 text-xs text-[#355E3B]">
        <p>ReLoop AI · {t("Demo orders are simulated.","Data pesanan demo adalah simulasi.")}</p>
        <Link href="/privacy" className="underline">{t("Data & Privacy","Data & Privasi")}</Link>
        <p className="w-full">Designed and developed by The Loopies, with assistance from AI agents.</p>
      </footer>
    </>
  );
}

/** Signed in: link to the app. Signed out: open the login popup. */
function Cta({ href, signedIn, className, children }: { href: string; signedIn: boolean; className: string; children: ReactNode }) {
  return signedIn ? <Link href={href} className={className}>{children}</Link> : <LoginTrigger className={className}>{children}</LoginTrigger>;
}

function SectionHead({ title }: { title: string }) {
  return <h2 className={`${H} max-w-4xl text-4xl leading-tight md:text-5xl`}>{title}</h2>;
}

/** Deep green block that runs from edge to edge of the screen. */
function GreenSection({ children }: { children: ReactNode }) {
  return (
    <section className="w-full bg-gradient-to-b from-[#2F594F] to-[#264840] text-[#FFFEF6]">
      <div className="mx-auto max-w-6xl px-6 py-20">{children}</div>
    </section>
  );
}

function TintStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[9px] border border-[#174538]/15 bg-white p-6">
      <p className={`${NUM} text-3xl break-words`}>{value}</p>
      <p className="mt-3 text-sm leading-relaxed text-[#355E3B]">{label}</p>
    </div>
  );
}

function GreenStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[9px] bg-gradient-to-b from-[#2F594F] to-[#264840] p-6 text-[#FFFEF6]">
      <p className={`${NUM} text-4xl`}>{value}</p>
      <p className="mt-3 text-sm leading-relaxed opacity-85">{label}</p>
    </div>
  );
}

function ResultCard({ t, f, title, r }: { t: T; f: Fmt; title: string; r: ReturnType<typeof compareChannels>["rows"][number]["drop"] }) {
  const good = r.decision === "REUSABLE";
  return (
    <div className={`rounded-[9px] p-4 ${good ? "border border-[#b7dccf] bg-[#EEF9F6]" : "border border-[#174538]/30 bg-[#FFFEF6]"}`}>
      <p className="text-xs opacity-80">{title}</p>
      <div className="mt-3"><RecTag label={r.decision==="REUSABLE"?t("REUSABLE","PAKAI ULANG"):r.decision==="REVIEW"?t("REVIEW","TINJAU"):t("SINGLE-USE","SEKALI PAKAI")} rec={r.decision} size="lg" /></div>
      <dl className="mt-3 flex flex-col gap-y-1.5 text-sm">
        {[
          ["RVS", f.n(r.score, 1)],
          [t("Reusable","Pakai ulang"), "Rp"+Math.round(r.cost).toLocaleString("id-ID")],
          [t("Single-use","Sekali pakai"), "Rp270"],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-wrap justify-between gap-x-1">
            <dt className="opacity-75">{k}</dt>
            <dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
