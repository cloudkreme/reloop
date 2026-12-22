"use client"
import Sensitivity from "./Sensitivity"
import IndonesiaCharts from "./IndonesiaCharts"
import Link from "next/link"
import {useEffect,useMemo,useState} from "react"
import sample from "@/data/idr.json"
import audit from "@/data/dmc-audit.json"
import {asset,freightQuote,benchmarks,readOrders,type OrderIDR,compareChannels,channelCSV,demoDefaults,defaultMode,type Policy,type ReturnMode} from "@/lib/indonesia"
import {PageTitle,Notice,CARD,BTN_PRIMARY,BTN_OUTLINE,INPUT,TABLE_BOX,TH,TR,LINK} from "./ui"
import {ChartCard,RvsHistogram} from "./DashboardCharts"
import Section from "./Section"
import Stat from "./Stat"
import RecPill from "./RecPill"

const n=(v:number,d=0)=>v.toLocaleString("id-ID",{maximumFractionDigits:d})
const rp=(v:number)=>"Rp"+n(v,2)
const pct=(v:number)=>n(100*v,2)+"%"
const cells="grid gap-px overflow-hidden rounded-[9px] border border-[#174538]/15 bg-[#174538]/15 sm:grid-cols-2 xl:grid-cols-4"
const row="px-4 py-3 align-top"
const grid="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
const policies:Policy[]=["Lowest viable cost","Drop-off","Pickup"]
const ceiling=(x:number|null)=>x===null?"No empty trips":x<0?"Over budget even at Rp0":rp(x)
type Key=Exclude<keyof typeof demoDefaults,"pouch">

const translations:Record<string,string>={
  "Dashboard": "Dasbor",
  "Workspace": "Ruang kerja",
  "Orders": "Pesanan",
  "Pack recovery": "Pengembalian tas",
  "AI model": "Model AI",
  "Impact & plan": "Dampak & rencana",
  "Simulator": "Simulator",
  "Report": "Laporan",
  "Pilot plan": "Rencana uji coba",
  "Upload data (CSV)": "Unggah data (CSV)",
  "REUSABLE": "Pakai ulang",
  "REVIEW": "Tinjau",
  "SINGLE-USE": "Sekali pakai",
  "Order": "Pesanan",
  "Value": "Nilai",
  "Product return": "Retur produk",
  "Bag return": "Tas kembali",
  "Channel": "Kanal",
  "Cost": "Biaya",
  "Decision": "Keputusan",
  "Reason": "Alasan",
  "Above cost limit": "Di atas batas biaya",
  "Below 40": "Di bawah 40",
  "Supervisor review": "Tinjauan pengawas",
  "Capacity reached": "Kuota terpenuhi",
  "Allocated": "Dialokasikan",
  "Lowest viable cost": "Biaya layak terendah",
  "Drop-off": "Setor mandiri",
  "Pickup": "Penjemputan",
  "Product return probability": "Peluang retur produk",
  "Random selection (expected)": "Acak (ekspektasi)",
  "Lowest cost first": "Biaya terendah dahulu",
  "No empty trips": "Tidak ada tas kosong",
  "Over budget even at Rp0": "Melebihi batas meski Rp0",
  "Reusable target (%)": "Target pakai ulang (%)",
  "Empty bag fee (Rp)": "Biaya tas kosong (Rp)",
  "Bag comes with product return (%)": "Tas kembali bersama barang retur (%)",
  "Empty bag returned if product kept (%)": "Tas kosong kembali jika barang disimpan (%)",
  "Maximum uses": "Maksimum pemakaian",
  "Damage on return (%)": "Kerusakan saat kembali (%)",
  "Handling between uses (Rp)": "Penanganan antar pemakaian (Rp)",
  "Extra cost with product return (Rp)": "Biaya tambahan saat retur produk (Rp)",
  "Accessories": "Aksesori",
  "Activewear": "Pakaian olahraga",
  "Dress": "Gaun",
  "Outerwear": "Luaran",
  "Shirt": "Kemeja",
  "T-shirt": "Kaus",
  "Trousers": "Celana",
  "Session storage unavailable. Changes may be lost when navigating.": "Penyimpanan sesi tidak tersedia. Perubahan bisa hilang saat berpindah halaman.",
  "Use the template header and 1 to 10,000 rows.": "Gunakan judul kolom dari templat dan 1 hingga 10.000 baris.",
  "Choose a file under 1 MB.": "Pilih berkas di bawah 1 MB.",
  "Could not read file.": "Berkas tidak dapat dibaca."
}

export default function Indonesia({screen,account,guest,idLocale}:{idLocale:boolean,screen:string,account:string,guest:boolean}){
 const t=(en:string,indo:string)=>idLocale?indo:en
 const label=(key:string)=>idLocale?(translations[key]??key):key
 const storage="reloop.idr.v1."+account
 const [custom,changeData]=useState<OrderIDR[]|null>(null)
 const orders=custom??sample
 const [ready,loaded]=useState(false)
 const [error,warn]=useState("")
 const [query,find]=useState("")
 const [filter,select]=useState(()=>typeof window==="undefined"?"":new URLSearchParams(window.location.search).get("filter")??"")
 const [sort,orderBy]=useState("RVS")
 const [s,set]=useState(demoDefaults)
 const [policy,choose]=useState<Policy>(policies[0])
 const [mode,setMode]=useState<ReturnMode>(defaultMode)
 const [page,go]=useState(0)
 const [id,inspect]=useState("")
 useEffect(()=>{
   const id=requestAnimationFrame(()=>{
    try{
      const state=JSON.parse(sessionStorage.getItem(storage)??"null")
      if(state){
        set({...demoDefaults,...state.s});choose(state.policy);setMode(state.mode)
        if(!guest && state.custom?.length)changeData(state.custom)
      }
    }catch{warn("Session storage unavailable. Changes may be lost when navigating.")}
    loaded(true)
   })
   return ()=>cancelAnimationFrame(id)
 },[storage,guest])
 useEffect(()=>{
   if(ready)try{sessionStorage.setItem(storage,JSON.stringify({custom,s,policy,mode}))}
   catch{window.setTimeout(()=>warn("Session storage unavailable. Changes may be lost when navigating."),0)}
 },[ready,storage,custom,s,policy,mode])
 const result=useMemo(()=>compareChannels(orders,s,mode,policy),[orders,s,mode,policy])
 const {count,saved,goal,rows,eligible,recovered}=result
 const base=s.single*rows.length
 const quote=freightQuote(s)
 const comparison=useMemo(()=>benchmarks(result),[result])
 const matches=useMemo(()=>{
   const list=rows.filter(o=>(!filter||o.decision===filter)&&o.id.toLowerCase().includes(query.toLowerCase().trim()))
   if(sort==="Cost")list.sort((a,b)=>a.cost-b.cost)
   if(sort==="Product return")list.sort((a,b)=>b.p-a.p)
   return list
 },[rows,query,filter,sort])
 const current=matches.find(o=>o.id===id)??matches[page*10]
 const totalPages=Math.ceil(matches.length/10)
 const allocated=rows.filter(o=>o.decision==="REUSABLE")
 const name=screen==="model"?"AI model":screen==="recovery"?"Pack recovery":screen==="pilot"?"Pilot plan":screen==="upload"?"Upload data (CSV)":screen[0].toUpperCase()+screen.slice(1)
 const dashboard=screen==="dashboard",sim=screen==="simulator",report=screen==="report"
 const decisions=[
   {code:"REUSABLE",title:t("Reusable","Pakai ulang"),color:"#2a7e67",variant:"mint"},
   {code:"REVIEW",title:t("Review","Tinjau"),color:"#d6ef89",variant:"lime"},
   {code:"SINGLE-USE",title:t("Single-use","Sekali pakai"),color:"#fffb9d",variant:"butter"}
 ] as const
 const mix=decisions.map(d=>({...d,size:rows.filter(o=>o.decision===d.code).length}))
 const bins=Array<number>(10).fill(0)
 for(const o of rows)bins[Math.min(9,Math.floor(o.score/10))]++
 const fixed=useMemo(()=>policies.map(channel=>{
    const alt=channel===policy?result:compareChannels(orders,s,mode,channel)
    return {channel,saved:alt.saved,count:alt.count}
 }),[orders,s,mode,policy,result])
 const peak=Math.max(1,...comparison.matched.map(x=>x.value))
 function reset(){go(0);inspect("")}
 function field(key:Key,title:string){
   const min=["life","single","batch","capacity","grams"].includes(key)?1:0,max=key==="grams"?1000:title.includes("%")||key==="life"?100:1000000
   return <label className="block text-sm font-semibold">{label(title)}
     <input key={s[key]} className={INPUT+" mt-1.5 font-normal"} type="number" defaultValue={s[key]} min={min} max={max} step={["life","batch"].includes(key)?1:"any"}
       onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur()}}
       onBlur={e=>{
        const value=e.target.valueAsNumber
        if(!Number.isFinite(value)||!e.target.validity.valid){e.target.value=String(s[key]);return}
        if(value!==s[key]){set(prev=>({...prev,[key]:value}));reset()}
       }}/>
   </label>
 }
 function download(){
   const a=document.createElement("a")
   a.href=URL.createObjectURL(new Blob([channelCSV(result,custom?"uploaded":"synthetic")],{type:"text/csv"}))
   a.download="ReLoop-IDR.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 if(!ready)return <p role="status">{t("Loading scenario…","Memuat skenario…")}</p>
 return <>
 <PageTitle title={label(name)} sub={t("ZALORA Indonesia case study · ","Studi kasus ZALORA Indonesia · ")+n(rows.length)+(custom?(rows.length===1?t(" imported order"," pesanan impor"):t(" imported orders"," pesanan impor")):t(" synthetic orders"," pesanan sintetis"))+t(" · IDR. Scenario estimates only."," · IDR. Hanya estimasi skenario.")}
   actions={<div className="print:hidden">{report?<button className={BTN_PRIMARY} onClick={()=>window.print()}>{t("Print report","Cetak laporan")}</button>:screen==="orders"||dashboard?<button type="button" className={BTN_PRIMARY} onClick={download}>{t("Download full packing list","Unduh daftar pengemasan lengkap")}</button>:null}</div>}/>
 {error&&<p className="my-3 text-sm" role="alert">{idLocale&&error.startsWith("Check row")?"Periksa ID unik, nilai, jumlah dan penanda 0/1 di baris "+error.split(" ")[2]:label(error)}</p>}
 <p className="mt-4 text-sm text-[#355E3B]">{label(policy)} · {mode==="raw"?t("DMC replay","Uji ulang DMC"):pct(result.mean)+t(" mean product returns"," rata-rata retur produk")} · {s.target}% {t("target","target")} { !sim&&<Link className={LINK+" ml-2 print:hidden"} href="/dashboard?screen=simulator">{t("Edit scenario","Ubah skenario")}</Link>}</p>
 {(dashboard||sim||report)&&<>
 <div className={cells+" mt-6"} aria-live="polite">
   <Stat layout="cell" variant="green" label={t("Expected savings","Estimasi penghematan")} value={rp(saved)} note={pct(saved/base)+t(" of baseline"," dari biaya acuan")}/>
   <Stat layout="cell" label={t("All single-use","Semua sekali pakai")} value={rp(base)} note={rp(s.single)+t(" per order"," per pesanan")}/>
   <Stat layout="cell" label={t("With ReLoop","Dengan ReLoop")} value={rp(base-saved)} note={n(count)+t(" reusable orders"," pesanan pakai ulang")}/>
   <Stat layout="cell" label={t("Net mailers avoided","Kemasan yang dihemat (neto)")} value={n(recovered,1)} note={count?pct(recovered/count)+t(" expected bag recovery"," estimasi pengembalian tas"):t("No bags allocated","Belum ada alokasi tas")}/>
 </div>
 <Notice className="mt-4" tone={count<goal?"warn":"ok"} title={n(count)+t(" of "," dari ")+n(goal)+t(" requested bags allocated"," tas yang diminta dialokasikan")}>
   {n(eligible)}{t(" orders qualify. "," pesanan memenuhi syarat. ")}{count<goal?n(goal-count)+t(" below target. "," di bawah target. "):""}
   {eligible===0?t("No order meets both the cost and score requirements. Keep single-use and test lower fees or higher recovery.","Belum ada pesanan yang memenuhi batas biaya dan skor. Gunakan kemasan sekali pakai dan uji biaya lebih rendah atau tingkat pengembalian lebih tinggi."):t("Orders are ranked by RVS up to the target.","Pesanan diurutkan berdasarkan RVS hingga target terpenuhi.")}{t(" Net avoidance subtracts expected missing bags. It does not measure emissions."," Jumlah neto memperhitungkan estimasi tas hilang. Angka ini tidak mengukur emisi.")}
 </Notice>
 </>}
 {dashboard&&<Section title={t("Packing decisions","Keputusan pengemasan")} sub={t("Open a group in Orders to inspect the cost and score.","Pilih kelompok untuk memeriksa biaya dan skor di Pesanan.")}>
 <div className="grid gap-5 lg:grid-cols-[5fr_7fr]">
  <div className="flex flex-col gap-3">
   <div className="grid flex-1 auto-rows-fr gap-3 min-[375px]:grid-cols-2">
    <Link href="/dashboard?screen=orders" className="[&>div]:h-full">
     <Stat label={t("Orders scored","Pesanan dinilai")} value={n(rows.length)} note={t("All orders","Semua pesanan")}/>
    </Link>
    {mix.map(d=><Link key={d.code} href={"/dashboard?screen=orders&filter="+d.code} className="[&>div]:h-full hover:opacity-85">
      <Stat label={d.title} variant={d.variant} dot={d.color} value={n(d.size)} note={pct(d.size/rows.length)}/>
    </Link>)}
   </div>
   <div className="flex h-2 overflow-hidden rounded-[2px] border border-[#174538]/15" role="img" aria-label={mix.map(d=>d.title+" "+pct(d.size/rows.length)).join(", ")}>
    {mix.map(d=><div key={d.code} style={{width:100*d.size/rows.length+"%",background:d.color}} title={d.title+" · "+n(d.size)+" ("+pct(d.size/rows.length)+")"}/>)}
   </div>
  </div>
 <ChartCard title={t("Reuse Viability Score","Skor kelayakan pakai ulang")} sub={t("Score bands before the cost check and allocation cap.","Rentang skor sebelum pemeriksaan biaya dan kuota.")}>
 <RvsHistogram bins={bins} names={{single:label("Below 40"),review:"40–69",reusable:t("70 and above","70 ke atas")}} fmt={v=>n(v)} tip={(range,size)=>range+" · "+n(size)+t(" orders"," pesanan")} label={t("Distribution of order scores in ten bands","Sebaran skor pesanan dalam sepuluh kelompok")}/>
 </ChartCard>
 </div><div className="mt-5">
 <ChartCard title={t("Cost check","Pemeriksaan biaya")} sub={t("Why orders stay single-use under these assumptions.","Alasan pesanan tetap memakai kemasan sekali pakai.")}>
 {["Above cost limit","Below 40","Supervisor review","Capacity reached"].map(reason=><div key={reason} className="flex flex-wrap justify-between gap-2 border-b border-[#174538]/15 py-3 text-sm"><span>{label(reason)}</span><strong>{n(rows.filter(o=>o.reason===reason).length)}</strong></div>)}
 </ChartCard></div>
 <Link href="/dashboard?screen=report" className={LINK+" mt-5 inline-block"}>{t("Compare allocation strategies →","Bandingkan strategi alokasi →")}</Link>
 </Section>}
 {dashboard&&<IndonesiaCharts result={result} fixed={fixed} custom={!!custom} id={idLocale} label={label}/>}
 {sim&&<Section title={t("Packaging and collection","Kemasan dan pengumpulan")} sub={t("30 × 40 cm · Both prototype options include a Rp98 QR label. Durability and weight need testing.","30 × 40 cm · Kedua pilihan prototipe sudah termasuk label QR Rp98. Ketahanan dan berat perlu diuji.")}>
 <div className={CARD+" space-y-4"}>
 <div className={grid}>
 <label className="text-sm font-semibold">{t("Reusable bag","Tas pakai ulang")}<select aria-label={t("Reusable bag","Tas pakai ulang")} className={INPUT+" mt-1.5 font-normal"} value={s.microns} onChange={e=>{set({...s,microns:Number(e.target.value)});reset()}}>
 <option value={70}>Lightweight · 70 µm · Rp840</option><option value={120}>Reinforced · 120 µm · Rp1.598</option></select></label>
 {field("single",t("Single-use mailer (Rp)","Kemasan sekali pakai (Rp)"))}
 <label className="text-sm font-semibold">{t("Drop-off fee","Biaya setor mandiri")}<select aria-label={t("Drop-off fee","Biaya setor mandiri")} className={INPUT+" mt-1.5 font-normal"} value={s.consolidate} onChange={e=>{set({...s,consolidate:Number(e.target.value)});reset()}}>
 <option value={0}>{t("Manual per bag","Manual per tas")}</option><option value={1}>{t("Calculate by batch","Hitung per pengiriman")}</option></select></label>
 </div>
 {!!s.consolidate&&<>
 <div className={grid}>{field("grams",t("Packed weight per bag (g)","Berat per tas lengkap (g)"))}{field("batch",t("Bags collected","Jumlah tas terkumpul"))}{field("capacity",t("Weight limit per shipment (kg)","Batas berat per kiriman (kg)"))}{field("freight",t("Flat rate per shipment (Rp)","Tarif tetap per kiriman (Rp)"))}</div>
 <p className="text-sm">{n(quote.perLoad)} {t("bags fit per shipment","tas per kiriman")} · {n(quote.loads)} × {rp(s.freight)} ÷ {n(s.batch)} = <strong>{rp(quote.fee)} {t("per bag","per tas")}</strong></p>
 <p className="text-xs">{t("Weight only. Each shipment, including a partial load, pays the full rate. Check volume and tariff tiers separately. 100 g is an assumption. The 14 g listing refers to a different bag.","Berdasarkan berat saja. Tiap kiriman termasuk muatan parsial membayar tarif penuh. Cek volume dan kelompok tarif secara terpisah. Berat 100 g adalah asumsi. Angka 14 g berasal dari produk lain.")}</p></>}
 </div></Section>}
 {sim&&<Section title={t("Return channels","Kanal pengembalian")} sub={t("Test the same orders under two return channels. Change an input and press Enter or leave the field to update all results.","Uji pesanan yang sama di dua kanal. Tekan Enter atau keluar dari kolom untuk memperbarui hasil.")}>
 <div id="simulator" className={CARD+" space-y-5"}>
   <div className={grid}>
     <label className="text-sm font-semibold">{t("Allocation policy","Kebijakan alokasi")}<select className={INPUT+" mt-1.5 font-normal"} value={policy} onChange={e=>{choose(e.target.value as Policy);reset()}}>{policies.map(p=><option value={p} key={p}>{label(p)}</option>)}</select></label>
     <label className="text-sm font-semibold">{t("Mean product return rate","Rata-rata retur produk")}<select className={INPUT+" mt-1.5 font-normal"} value={mode} onChange={e=>{setMode(e.target.value==="raw"?"raw":Number(e.target.value) as ReturnMode);reset()}}>
      {[15,20,25].map(x=><option value={x} key={x}>{x}%</option>)}<option value="raw">{t("DMC replay","Uji ulang DMC")}</option></select></label>
     {field("target","Reusable target (%)")}
   </div>
   <p className="text-sm leading-relaxed text-[#355E3B]">{t("Lowest viable cost picks the cheaper qualifying channel per order. If neither qualifies, the cheaper option is shown for diagnosis. Ties favour drop-off. Channel probabilities are independent assumptions.","Sistem memilih kanal layak termurah per pesanan. Jika keduanya tidak layak, opsi termurah ditampilkan untuk ditinjau. Jika biayanya sama, sistem memilih setor mandiri. Peluang tiap kanal diatur terpisah.")}</p>
   <div className="grid gap-5 lg:grid-cols-2">
    {(["Drop-off","Pickup"] as const).map(ch=>{
      const drop=ch==="Drop-off"
      const list=rows.map(o=>drop?o.drop:o.pickup)
      return <div key={label(ch)} className="space-y-3 border-t border-[#174538]/15 pt-4">
       <h3 className="font-semibold">{label(ch)}</h3>
       <p className="text-sm text-[#355E3B]">{n(list.filter(o=>o.decision==="REUSABLE").length)}{t(" eligible · "," layak · ")}{rp(list.reduce((a,o)=>a+o.cost,0)/rows.length)}{t(" mean reusable cost"," rata-rata biaya pakai ulang")}</p>
       {drop&&s.consolidate?<p className="text-sm">{t("Calculated empty fee","Biaya tas kosong terhitung")} · {rp(quote.fee)}</p>:field(drop?"fee":"pickupFee","Empty bag fee (Rp)")}
       {field(drop?"withReturn":"pickupJoint","Bag comes with product return (%)")}
       {field(drop?"empty":"pickupEmpty","Empty bag returned if product kept (%)")}
      </div>
    })}
   </div>
   <p className="text-xs leading-relaxed text-[#355E3B]">{t("Default drop-off assumes 100 bags share Rp30.000. Pickup uses a Rp10.000 parcel tariff as a proxy. Neither is a contracted price. Use Rp7.224 to test Pos Reguler. Utilities and incentives are excluded.","Setelan awal setor mandiri mengasumsikan biaya Rp30.000 untuk 100 tas. Penjemputan memakai acuan tarif paket Rp10.000. Keduanya masih estimasi. Gunakan Rp7.224 untuk menguji Pos Reguler. Utilitas dan insentif belum termasuk.")}</p>
   <details><summary className="text-sm font-semibold">{t("Bag life, handling and other costs","Umur tas, penanganan, dan biaya lain")}</summary>
    <div className={grid+" mt-4"}>{field("life","Maximum uses")}{field("damage","Damage on return (%)")}{field("handling","Handling between uses (Rp)")}{field("joint","Extra cost with product return (Rp)")}
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.pouch} onChange={()=>{set({...s,pouch:!s.pouch});reset()}}/>{t("Label pouch (+Rp618 per bag)","Kantong label (+Rp618 per tas)")}</label></div>
   </details>
   <div className="flex flex-wrap gap-3"><button className={BTN_OUTLINE} onClick={()=>{set(demoDefaults);choose(policies[0]);setMode(defaultMode);reset()}}>{t("Reset assumptions","Atur ulang asumsi")}</button>
   <button className={BTN_OUTLINE} onClick={()=>{set({...demoDefaults,microns:s.microns,single:s.single,life:20,handling:90.04,damage:0,withReturn:100,empty:100,fee:0});choose(policies[0]);setMode(defaultMode);reset()}}>{t("Test optimistic limit","Uji batas optimistis")}</button>
   <button className={BTN_OUTLINE} onClick={()=>{set({...demoDefaults,microns:s.microns,single:s.single,life:20,handling:90.04,damage:0,withReturn:100,empty:94,fee:0,pickupJoint:80,pickupEmpty:100,pickupFee:0});choose(policies[0]);setMode(25);reset()}}>{t("Test mixed channels","Uji kombinasi kanal")}</button></div>
   <p className="text-xs text-[#355E3B]">{t("Optimistic test assumes 20 uses, full drop-off recovery, no damage, free collection and Rp90,04 handling. Mixed channels also assumes free pickup and tests opposing recovery patterns at 25% product returns. Both are hypothetical limits.","Uji optimistis mengasumsikan 20 pemakaian, semua tas kembali lewat setor mandiri, tanpa kerusakan, pengumpulan gratis, dan biaya penanganan Rp90,04. Uji kombinasi juga mengasumsikan penjemputan gratis, dengan pola pengembalian berlawanan dan retur produk 25%. Keduanya skenario hipotetis.")}</p>
 </div>
 </Section>}
 {(dashboard||report||sim)&&<Sensitivity orders={orders} result={result} id={idLocale}/>}
 {(report||sim)&&<Section title={t("Return policy comparison","Perbandingan kebijakan pengembalian")} sub={t("Same orders and target. Each policy can approve fewer bags. Savings cover the full batch.","Pesanan dan target sama. Jumlah tas yang disetujui bisa berbeda. Penghematan mencakup seluruh pesanan.")}>
 <div className={grid}>{fixed.map(x=>{
   return <div className={CARD} key={label(x.channel)}><p className="text-sm font-semibold">{label(x.channel)}{policy===x.channel?t(" · Active"," · Aktif"):""}</p><p className="my-2 break-words text-2xl font-medium">{rp(x.saved)}</p><p className="text-sm">{n(x.count)}{t(" approved"," disetujui")}</p></div>
 })}</div></Section>}
 {(report||sim)&&<Section title={t("Allocation benchmarks","Perbandingan alokasi")} sub={t("Savings per 1,000 orders against all single-use · ","Penghematan per 1.000 pesanan dibandingkan kemasan sekali pakai · ")+n(count)+t(" bags selected from "," tas dipilih dari ")+n(eligible)+t(" eligible orders."," pesanan layak.")}>
 <div className={CARD+" space-y-4 text-sm"}>
 {count?comparison.matched.map(x=><div key={x.label}>
 <div className="flex flex-wrap justify-between gap-2"><span>{label(x.label)}</span><strong>{rp(x.value*1000/rows.length)}</strong></div>
 <div className="mt-2 h-2 rounded-sm bg-[#174538]/10"><div className="h-full rounded-sm bg-[#355E3B]" style={{width:100*x.value/peak+"%"}}/></div>
 </div>):<p>{t("No ranking comparison is possible with zero bags allocated. Try the mixed channels test in Simulator.","Peringkat belum bisa dibandingkan karena alokasi nol. Coba uji kombinasi kanal di Simulator.")}</p>}
 {count>0&&<p>{Math.abs(comparison.matched[1].value-saved)<.005?t("RVS and product return ranking produce the same savings here.","RVS dan peringkat peluang retur produk menghasilkan penghematan yang sama."):t("Ranking changes the selected orders and their expected cost.","Peringkat mengubah pilihan pesanan dan estimasi biayanya.")}{t(" All four methods use the same eligibility rules and allocation count."," Keempat metode memakai kriteria kelayakan dan jumlah alokasi yang sama.")}</p>}
 <div className="border-t border-[#174538]/15 pt-4">
 <h3 className="font-semibold">{t("What if we force the target?","Bagaimana jika target dipaksakan?")}</h3>
 <p className="mt-2">{t("Across all ","Dari ")}{n(rows.length)}{t(" orders, picking "," pesanan, memilih ")}{n(goal)}{t(" by product return probability without the cost and score checks puts "," berdasarkan peluang retur tanpa batas biaya dan skor membuat ")}{n(comparison.unsafe)}{t(` above ${rp(s.single)}. This would `,` pesanan melebihi ${rp(s.single)}. Hasilnya `)}{comparison.forced<0?t("add ","menambah biaya "):t("save ","menghemat ")}<strong>{rp(Math.abs(comparison.forced))}</strong>{t(" against all single-use."," dibandingkan kemasan sekali pakai.")}</p>
 </div>
 </div></Section>}
 {report&&<Section title={t("Scenario record","Catatan skenario")} sub={t("Reproduce this estimate using the inputs below.","Gunakan parameter berikut untuk menghitung ulang estimasi.")}>
 <div className={CARD+" space-y-3 text-sm leading-relaxed"}>
 <p>{t("Drop-off · ","Setor mandiri · ")}{s.withReturn}{t("% with merchandise · ","% bersama barang · ")}{s.empty}{t("% empty · ","% kosong · ")}{rp(result.settings.fee)}{t(" per empty bag"," per tas kosong")}</p>
 <p>{t("Pickup · ","Penjemputan · ")}{s.pickupJoint}{t("% with merchandise · ","% bersama barang · ")}{s.pickupEmpty}{t("% empty · ","% kosong · ")}{rp(s.pickupFee)}{t(" per empty bag"," per tas kosong")}</p>
 {!!s.consolidate&&<p>{n(s.batch)} × {n(s.grams)} g · {quote.loads} × {s.capacity} kg · {rp(s.freight)} {t("per shipment","per kiriman")}</p>}
 <p>{t("Bag ","Tas ")}{rp(asset(s))} · {s.life}{t(" uses maximum · "," pemakaian maksimum · ")}{s.damage}{t("% damage · ","% kerusakan · ")}{rp(s.handling)}{t(" handling between uses · "," penanganan antar pemakaian · ")}{rp(s.joint)}{t(" joint return fee · Rp44,60 consumables per shipment"," biaya retur bersama barang · Rp44,60 bahan habis pakai per pengiriman")}</p>
 <p>{t("15% savings target · ","Target penghematan 15% · ")}{rp(base*.15)}. {saved>=base*.15?t("Reached under these assumptions.","Tercapai dengan asumsi ini."):t("Remaining gap ","Kekurangan ")+rp(base*.15-saved)+(count?t(" or "," atau ")+rp((base*.15-saved)/count)+t(" per allocated bag."," per tas yang dialokasikan."):".")}</p>
 <p>{t("Forecast only. Collection, damage and handling require pilot measurements. Utilities and incentives are excluded.","Hanya proyeksi. Pengumpulan, kerusakan dan penanganan perlu diukur saat uji coba. Utilitas dan insentif belum termasuk.")}</p>
 </div></Section>}
 {screen==="recovery"&&<Section title={t("Expected bag returns","Perkiraan tas kembali")} sub={t("A bag can come back separately even if the customer keeps every item.","Tas bisa dikembalikan terpisah meski pembeli menyimpan semua barang.")}>
 <div className="grid gap-4 lg:grid-cols-2">{["Drop-off","Pickup"].map(ch=>{
   const list=allocated.filter(o=>o.channel===ch)
   const joint=list.reduce((a,o)=>a+o.p*(ch==="Drop-off"?s.withReturn:s.pickupJoint)/100,0)
   const total=list.reduce((a,o)=>a+o.r,0)
   return <div className={CARD+" space-y-2"} key={label(ch)}><h3 className="font-semibold">{label(ch)} · {n(list.length)}{t(" allocated"," dialokasikan")}</h3>
    {list.length?<><p>{t("With product · ","Bersama barang · ")}{n(joint,2)}</p><p>{t("Empty · ","Kosong · ")}{n(total-joint,2)}</p><p>{t("Missing · ","Hilang · ")}{n(list.length-total,2)}</p><p>{t("Undamaged returns · ","Kembali tanpa kerusakan · ")}{n(total*(1-s.damage/100),2)}</p></>:<p>{t("No bags assigned to this channel.","Belum ada tas untuk kanal ini.")}</p>}</div>
 })}</div></Section>}
 {screen==="pilot"&&<Section title={t("Pilot checkpoints","Tahapan uji coba")} sub={t("Planning thresholds only. No field results have been recorded.","Target perencanaan. Belum ada hasil uji lapangan.")}>
 <div className={CARD+" space-y-4 leading-relaxed"}>
 <p><strong>{t("1. Check costs.","1. Periksa biaya.")}</strong>{t(` Time sorting and cleaning. Weigh a batch of folded bags and obtain a collection quote. Compare total cost per use with ${rp(s.single)}.`,` Catat durasi sortir dan pembersihan. Timbang kumpulan tas terlipat dan minta penawaran biaya pengumpulan. Bandingkan total biaya per pemakaian dengan ${rp(s.single)}.`)}</p>
 <p><strong>{t("2. Measure recovery.","2. Ukur pengembalian.")}</strong>{t(" Scan each bag at dispatch and return. After 30 days, separate returns with products from empty bags. Record damage and subsequent reuse."," Pindai tas saat dikirim dan dikembalikan. Setelah 30 hari, pisahkan tas yang kembali bersama produk dan tas kosong. Catat kerusakan dan pemakaian berikutnya.")}</p>
 <p><strong>{t("3. Review the decision.","3. Tinjau keputusan.")}</strong> {count?t("Test the eligible cases on a limited batch before scaling.","Uji pesanan layak dalam jumlah terbatas sebelum memperbesar skala."):t("Hold rollout under these assumptions.","Tunda penerapan dengan asumsi ini.")}{t(" Compare recorded costs with the all-single-use baseline. Treat 15% savings as a stretch target."," Bandingkan biaya tercatat dengan kemasan sekali pakai. Gunakan penghematan 15% sebagai target ambisius.")}</p>
 <Link href="/dashboard?screen=report" className={LINK}>{t("Review current estimates →","Tinjau estimasi saat ini →")}</Link>
 </div></Section>}
 {screen==="upload"&&!guest&&<Section title={t("Test an order file","Uji berkas pesanan")} sub={t("Anonymous CSV only, up to 10,000 orders. The data stays in this browser tab. A new file replaces the current import.","CSV anonim hingga 10.000 pesanan. Data hanya tersimpan di tab ini. Berkas baru mengganti impor sebelumnya.")}>
 <div className={CARD+" space-y-4 text-sm"}>
 <a className={LINK} download="ReLoop-template.csv" href="data:text/csv;charset=utf-8,order_id,value_idr,quantity,multi_size,voucher%0AEX01,125000,2,1,0">{t("Download template","Unduh templat")}</a>
 <p>{t("One unique order ID per row. Enter whole rupiah and item count. Use 1 for yes and 0 for no in the last two columns.","Gunakan ID unik untuk setiap baris. Masukkan nilai dalam rupiah bulat dan jumlah barang. Isi dua kolom terakhir dengan 1 untuk ya atau 0 untuk tidak.")}</p>
 <input className={INPUT} type="file" accept=".csv" onChange={async e=>{
   const file=e.target.files?.[0]
   e.target.value=""
   if(!file)return
   try{
     if(file.size>1000000)throw Error("Choose a file under 1 MB.")
     changeData(readOrders(await file.text()));warn("")
   }catch(err){warn(err instanceof Error?err.message:"Could not read file.")}
 }}/>
 {custom&&<button className={BTN_OUTLINE} onClick={()=>{changeData(null);warn("")}}>{t("Clear import and restore sample","Hapus impor dan pulihkan data contoh")}</button>}
 <Link className={LINK+" block"} href="/dashboard">{t("Open dashboard →","Buka dasbor →")}</Link>
 </div></Section>}
 {screen==="orders"&&<Section title={t("Packing list","Daftar pengemasan")} sub={t("Select an order to compare the two channels before the allocation cap.","Pilih pesanan untuk membandingkan kedua kanal sebelum kuota diterapkan.")}>
 <div className={grid+" mb-4"}>
 <input aria-label={t("Search order ID","Cari ID pesanan")} placeholder={t("Search order ID","Cari ID pesanan")} className={INPUT} value={query} onChange={e=>{find(e.target.value);reset()}}/>
 <select className={INPUT} aria-label={t("Decision","Keputusan")} value={filter} onChange={e=>{select(e.target.value);reset()}}><option value="">{t("All decisions","Semua keputusan")}</option>{["REUSABLE","REVIEW","SINGLE-USE"].map(x=><option value={x} key={x}>{label(x)}</option>)}</select>
 <select className={INPUT} aria-label={t("Sort","Urutkan")} value={sort} onChange={e=>{orderBy(e.target.value);reset()}}>{["RVS","Cost","Product return"].map(x=><option value={x} key={x}>{label(x)}</option>)}</select>
 </div>
 {!current?<p>{t("No matching orders. Clear the search or choose another decision.","Pesanan tidak ditemukan. Hapus pencarian atau pilih keputusan lain.")}</p>:<>
 <div id="orders" className={CARD+" mb-4 text-sm"}>
 <div className="flex flex-wrap items-center gap-3"><strong>{current.id}</strong><RecPill label={idLocale?label(current.decision):undefined} rec={current.decision}/><span>{label(current.reason)} · {label(current.channel)} · {pct(current.p)}{t(" product return"," retur produk")}</span></div>
 <div className="mt-4 grid gap-4 md:grid-cols-2">{[current.drop,current.pickup].map(x=><div key={label(x.channel)} className="border-t border-[#174538]/15 pt-3">
 <h3 className="font-semibold">{label(x.channel)} · {rp(x.cost)}{t(" per use"," per pemakaian")}</h3>
 <p className="my-2">{pct(x.r)}{t(" bag recovery · "," tas kembali · ")}{n(x.uses,2)}{t(" uses · RVS "," pemakaian · RVS ")}{n(x.score,1)}</p>
 <p className="text-[#355E3B]">{t("Break-even empty fee · ","Batas biaya tas kosong · ")}{label(ceiling(x.ceiling))}</p>
 </div>)}</div>
 <p className="mt-4 text-xs leading-relaxed text-[#355E3B]">{t(`Fee limits hold recovery fixed and test only the ${rp(s.single)} cost ceiling. RVS combines cost (55%), bag recovery (30%) and use cycles (15%). Scores below 40 stay single-use. Review starts at 40 and ships single-use pending a decision. Allocation requires at least 70 and cost at or below ${rp(s.single)}.`,`Batas biaya mengasumsikan tingkat pengembalian tetap dan hanya menguji ambang ${rp(s.single)}. RVS menimbang biaya (55%), pengembalian tas (30%) dan siklus pakai (15%). Skor di bawah 40 memakai kemasan sekali pakai. Skor mulai 40 perlu ditinjau dan sementara memakai kemasan sekali pakai. Alokasi membutuhkan skor minimal 70 dan biaya maksimal ${rp(s.single)}.`)}</p>
 </div>
 <div className={TABLE_BOX}><table className="w-full whitespace-nowrap text-left text-sm">
 <thead><tr>{["Order","Value","Product return","Bag return","Channel","Cost","RVS","Decision","Reason"].map(x=><th className={TH} key={x}>{label(x)}</th>)}</tr></thead>
 <tbody>{matches.slice(page*10,page*10+10).map(o=><tr className={TR+(o.id===current.id?" bg-[#F4FBF8]":"")} key={o.id}>
 <td className={row}><button className={LINK} aria-pressed={o.id===current.id} onClick={()=>inspect(o.id)}>{o.id}</button></td>
 {[rp(o.value),pct(o.p),pct(o.r),label(o.channel),rp(o.cost),n(o.score,1)].map((x,i)=><td className={row} key={i}>{x}</td>)}
 <td className={row}><RecPill label={idLocale?label(o.decision):undefined} rec={o.decision}/></td><td className={row}>{label(o.reason)}</td></tr>)}</tbody></table></div>
 <div className="mt-4 flex flex-wrap items-center gap-3 text-sm"><button className={BTN_OUTLINE+" disabled:opacity-50"} disabled={!page} onClick={()=>{go(page-1);inspect("")}}>{t("Previous","Sebelumnya")}</button>
 {page+1} / {totalPages}<button className={BTN_OUTLINE+" disabled:opacity-50"} disabled={page+1>=totalPages} onClick={()=>{go(page+1);inspect("")}}>{t("Next","Berikutnya")}</button></div>
 </>}</Section>}
 {screen==="model"&&<Section title={t("Model evidence","Hasil uji model")} sub={t("Product returns and bag recovery are separate events.","Retur barang dan pengembalian tas merupakan dua kejadian terpisah.")}>
 <div id="model" className={CARD+" space-y-3 text-sm leading-relaxed"}>
 <p>{t("DMC replay mean ","Rata-rata uji ulang DMC ")}{pct(result.rawMean)}{t(" · Reference sample label rate "," · Proporsi label sampel acuan ")}{pct(audit.synthetic_rate)}{t(" · Current input "," · Masukan saat ini ")}{pct(result.mean)}</p>
 <p>{t("Scenario mode shifts the intercept while preserving the historical ranking. Synthetic labels are shown for context only. Bag recovery weights both conditional rates by the chance of returning or keeping the product.","Mode skenario menggeser intersep dengan mempertahankan peringkat historis. Label sintetis hanya sebagai pembanding. Peluang tas kembali memperhitungkan kedua kondisi, yaitu saat produk dikembalikan dan saat disimpan.")}</p>
 <h3 className="font-semibold">DMC 2016 · {n(audit.n)}{t(" historical test orders"," pesanan uji historis")}</h3>
 <p>{t("Training ran from January 2014 to July 2015, calibration from August to September 2015 and testing from October to December 2015. The outcome was at least one returned item. The model uses quantity, multiple sizes and voucher use.","Pelatihan menggunakan Januari 2014 hingga Juli 2015, kalibrasi Agustus–September 2015 dan pengujian Oktober–Desember 2015. Retur berarti minimal satu barang dikembalikan. Model memakai jumlah barang, variasi ukuran, dan penggunaan voucher.")}</p>
 <p>{audit.model} · AUC {audit.model_auc.toFixed(4)} · Brier {audit.model_brier.toFixed(4)}<br/>{t("Category baseline · AUC ","Acuan kategori · AUC ")}{audit.category_auc.toFixed(4)} · Brier {audit.category_brier.toFixed(4)}</p>
 <p>{t("These metrics have not been validated on Indonesian customers.","Metrik ini belum divalidasi pada pelanggan Indonesia.")}</p>
 </div></Section>}
 </>
}
