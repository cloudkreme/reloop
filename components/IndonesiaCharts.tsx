import charts from "@/data/idr-charts.json"
import type { compareChannels } from "@/lib/indonesia"
import { ChartCard, DotPlot, LineChart, MethodCompare, MonthlyCharts, Swatch, TEAL, TEAL_LIGHT, BAND, TRACK_COLOR } from "./DashboardCharts"
import Section from "./Section"

type Props = {
  result: ReturnType<typeof compareChannels>
  fixed: {channel:string,count:number,saved:number}[]
  custom:boolean
  id:boolean
  label:(key:string)=>string
}
const meta: Record<string,{month:string,category:string,label:number}> = charts.meta
const n=(x:number)=>x.toLocaleString("id-ID",{maximumFractionDigits:2})
const pct=(x:number)=>n(x*100)+"%"
const rp=(x:number)=>"Rp"+n(x)

export default function IndonesiaCharts({result,fixed,custom,id,label}:Props){
  const t=(en:string,indo:string)=>id?indo:en
  const {rows,policy}=result
  const total=rows.length
  const pool=rows.filter(o=>o.eligible)
  const perThousand=1000/total
  const average=(list:typeof rows)=>list.reduce((a,o)=>a+o.cost-result.settings.single,0)/(list.length||1)
  const eligibleMean=average(pool), unrestrictedMean=average(rows)
  const shares=[0,10,20,30,40]
  const points=shares.map(share=>{
    const goal=Math.round(total*share/100)
    const count=Math.min(goal,pool.length)
    return {
      count, ranked:pool.slice(0,count).reduce((sum,o)=>sum+(o.cost-result.settings.single),0)*perThousand,
      random:count*eligibleMean*perThousand, forced:goal*unrestrictedMean*perThousand
    }
  })
  const series=[
    {name:t("RVS first","Urutan RVS"),color:"#174538",points:points.map(x=>x.ranked)},
    {name:t("Random eligible","Acak yang layak"),color:TEAL,points:points.map(x=>x.random)},
    {name:t("Random without limits","Acak tanpa batas biaya atau skor"),color:TEAL_LIGHT,points:points.map(x=>x.forced)}
  ]
  const categories=new Map<string,typeof rows>()
  const dates=new Map<string,typeof rows>()
  for(const row of rows){
    // Uploaded IDs never inherit synthetic outcomes, even if they match a demo ID.
    const detail=custom?null:meta[row.id]
    const group=detail?.category??(row.multi?t("Multiple sizes","Beberapa ukuran"):row.qty>1?t("Several items","Beberapa barang"):t("One item","Satu barang"))
    if(!categories.has(group))categories.set(group,[])
    categories.get(group)!.push(row)
    if(detail){
      if(!dates.has(detail.month))dates.set(detail.month,[])
      dates.get(detail.month)!.push(row)
    }
  }
  function summarize(list:typeof rows){
    return {orders:list.length,reusable:list.filter(o=>o.decision==="REUSABLE").length,predicted:list.reduce((a,o)=>a+o.p,0)/list.length}
  }
  const months=Array.from(dates).sort(([a],[b])=>a.localeCompare(b)).map(([key,list])=>({key,...summarize(list)}))
  const dots=Array.from(categories).map(([key,list])=>{
    const {orders,reusable,predicted}=summarize(list)
    const review=list.filter(o=>o.decision==="REVIEW").length
    const actual=custom?undefined:list.reduce((a,o)=>a+meta[o.id].label,0)/orders
    const name=label(key)
    return {name,orders,predicted,actual,mix:{reusable,review,single:orders-review-reusable},
      tip:[name,n(orders)+" "+t("orders","pesanan"),pct(predicted)+" "+t("predicted","prediksi"),actual===undefined?"":pct(actual)+" "+t("synthetic","sintetis"),n(reusable)+" "+t("reusable","pakai ulang")].filter(Boolean).join(" · ")}
  }).sort((a,b)=>b.orders-a.orders)
  const history=charts.history
  const historicalSeries=[
    {name:t("Predicted","Prediksi"),color:TEAL,points:history.map(x=>x.predicted)},
    {name:t("Observed","Aktual"),color:"#174538",points:history.map(x=>x.actual)}
  ]
  const legend=(lines:typeof series)=><div className="flex flex-wrap gap-4">{lines.map(l=><Swatch key={l.name} color={l.color} label={l.name}/>)}</div>
  return <>
   <Section title={t("Scenarios","Skenario")} sub={t("Change the allocation target from 0% to 40% while holding all other inputs fixed.","Target alokasi berubah dari 0% hingga 40%. Asumsi lain tetap sama.")}>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
     <ChartCard title={t("Cost change as more orders switch to reusable","Perubahan biaya saat target pakai ulang naik")}
      sub={t("Rupiah per 1,000 orders against all single-use. Negative values mean savings.","Rupiah per 1.000 pesanan dibandingkan kemasan sekali pakai. Nilai negatif berarti penghematan.")}
      footer={<>{legend(series)}<p className="mt-3">{t("The first two lines use equal eligible counts. The third fills the target from all orders. Random values are expectations.","Dua garis pertama memakai jumlah pesanan layak yang sama. Garis ketiga memenuhi target dari semua pesanan. Nilai acak adalah nilai harapan.")} {points.every(x=>Math.abs(x.ranked-x.random)<.005)&&t("The first two lines overlap.","Dua garis pertama berimpit.")}</p></>}>
      <LineChart xs={shares.map(x=>x+"%")} series={series} fmt={x=>Math.abs(x)>=1000?n(x/1000)+t("k"," rb"):n(x)} tip={(name,x,v)=>name+" · "+x+" · "+rp(v)} label={t("Cost change per 1,000 orders","Perubahan biaya per 1.000 pesanan")}/>
     </ChartCard>
     <ChartCard title={t("Courier pickup vs drop-off","Penjemputan vs setor mandiri")} sub={t("Same orders and current allocation target.","Pesanan dan target alokasi saat ini sama untuk semua opsi.")}>
      <MethodCompare items={fixed.map(x=>({name:label(x.channel),selected:policy===x.channel,reusable:x.count,share:x.count/total,diffPer1000:x.saved*perThousand}))} fmtN={n} fmtPct={pct} fmtVnd={rp}
       text={{reusable:t("Reusable orders","Pesanan pakai ulang"),cost:t("Change per 1,000 orders","Selisih per 1.000 pesanan"),selected:t("Active","Aktif"),saved:t("saved","hemat"),more:t("extra","tambahan"),none:"Rp0"}}/>
     </ChartCard>
    </div>
   </Section>
   <Section title={custom?t("By order type","Menurut jenis pesanan"):t("By category","Menurut kategori")}
    sub={custom?t("The import has no category, date or outcome columns. Groups use item count and size variety.","CSV tidak memuat kategori, tanggal atau hasil retur. Kelompok mengikuti jumlah barang dan variasi ukuran."):t("Return predictions compared with synthetic product return labels. These labels do not affect the allocation.","Prediksi dibandingkan dengan label retur produk sintetis. Label ini tidak memengaruhi alokasi.")}>
    <div className="rounded-[9px] border border-[#174538]/15 bg-white p-5">
     <DotPlot rows={dots} fmtN={n} fmtPct={pct} labels={{orders:t("orders","pesanan"),predicted:t("Predicted","Prediksi"),actual:custom?"":t("Label","Label"),mix:t("Recommendations","Rekomendasi"),legendPredicted:t("Predicted return rate","Prediksi retur"),legendActual:custom?"":t("Synthetic label rate","Proporsi label sintetis"),reusable:t("Reusable","Ulang"),review:t("Review","Tinjau"),single:t("Single-use","Sekali pakai")}}/>
    </div>
   </Section>
   {months.length>0&&<Section title={t("Over time","Tren bulanan")}>
    <ChartCard title={t("Orders and predicted returns by month","Pesanan dan prediksi retur per bulan")} sub={<div className="flex flex-wrap gap-4"><Swatch color={BAND.reusable} label={t("Reusable orders","Pesanan pakai ulang")}/><Swatch color={TRACK_COLOR} label={t("Other orders","Pesanan lain")}/></div>}>
     <MonthlyCharts months={months} fmtN={n} fmtPct={pct} tipOrders={m=>m.key+" · "+n(m.orders)+" "+t("orders","pesanan")+" · "+n(m.reusable)+" "+t("reusable","pakai ulang")} tipReturn={m=>m.key+" · "+pct(m.predicted)}
      labels={{orders:t("Synthetic orders","Pesanan sintetis"),returns:t("Mean predicted product returns","Rata-rata prediksi retur produk")}}/>
    </ChartCard>
   </Section>}
   <Section title={t("Historical model check","Uji model historis")} sub={t("DMC 2016 · 110,487 test orders, separate from this Indonesia scenario. Each group covers a range of predicted product return probabilities.","DMC 2016 · 110.487 pesanan uji di luar skenario Indonesia. Pengelompokan berdasarkan rentang probabilitas retur produk.")}>
    <ChartCard title={t("Predicted vs observed product returns","Prediksi dan realisasi retur produk")} footer={legend(historicalSeries)}>
     <LineChart xs={history.map(g=>g.low+"–"+(g.low+20)+"%")} series={historicalSeries} fmt={x=>Math.round(x*100)+"%"} tip={(name,x,v)=>name+" · "+x+" · "+pct(v)} label={t("DMC predicted and observed rates","Prediksi dan realisasi DMC")}/>
    </ChartCard>
   </Section>
  </>
}
