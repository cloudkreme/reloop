import {useMemo} from "react"
import {asset,compareChannels,type OrderIDR} from "@/lib/indonesia"
import {ChartCard,LineChart,Swatch,TEAL} from "./DashboardCharts"
import Section from "./Section"

const n=(x:number)=>x.toLocaleString("id-ID",{maximumFractionDigits:2})
const rp=(x:number)=>"Rp"+n(x)
export default function Sensitivity({orders,result,id}:{orders:OrderIDR[],result:ReturnType<typeof compareChannels>,id:boolean}){
 const t=(en:string,indo:string)=>id?indo:en
 const {settings:s,count,mode,policy,offset}=result
 const {prices,lines}=useMemo(()=>{
   const prices=[.8,.9,1,1.1,1.2].map(x=>x*s.single)
   const lines=[70,120].map(microns=>{
     const points=prices.map(single=>{
       const r=microns===s.microns&&single===s.single?result:compareChannels(orders,{...s,single,microns},mode,policy,offset)
       return {count:r.count,value:100*r.saved/(single*orders.length)}
     })
     return {name:microns+" µm",color:microns===70?TEAL:"#174538",points:points.map(x=>x.value),count:points[2].count}
   })
   return {prices,lines}
 },[orders,s,result,mode,policy,offset])
 const share=count/orders.length
 const cap=s.single*(1-.15/(share||1))
 return <Section title={t("Price sensitivity","Sensitivitas harga")} sub={t("Single-use prices vary by ±20%. Each point recalculates the score, cost check and allocation. These are hypothetical prices.","Harga sekali pakai divariasikan ±20%. Setiap titik menghitung ulang skor, batas biaya dan alokasi. Harga ini hanya skenario.")}>
 <ChartCard title={t("Savings across all orders","Penghematan seluruh pesanan")} sub={s.microns+" µm · "+rp(asset(s))+" · "+t("Single-use","Sekali pakai")+" "+rp(s.single)+" · "+t("Drop-off","Setor mandiri")+" "+rp(s.fee)}
 footer={<div className="flex flex-wrap gap-4">{lines.map(l=><Swatch key={l.name} color={l.color} label={l.name+" · "+n(l.points[2])+"% · "+n(l.count)+t(" approved"," disetujui")}/>)}<Swatch color="#906025" label={t("15% target","Target 15%")}/></div>}>
 <LineChart xs={prices.map(rp)} series={[...lines,{name:t("Target","Target"),color:"#906025",points:prices.map(()=>15)}]} fmt={x=>n(x)+"%"} tip={(name,x,v)=>name+" · "+x+" · "+n(v)+"%"} label={t("Savings by single-use price and bag type","Penghematan menurut harga sekali pakai dan jenis tas")}/>
 <p className="mt-3 text-sm leading-relaxed">{lines[0].points.every((x,i)=>Math.abs(x-lines[1].points[i])<.005)&&t("The two bag curves overlap. ","Kedua garis tas berimpit. ")}
 {share>.15?t("At the current allocation, the average reusable cost must be at most ","Pada alokasi saat ini, biaya rata-rata per penggunaan maksimal ")+rp(cap)+t(" to save 15%."," agar hemat 15%."):t("With positive costs, reaching 15% savings requires allocating more than 15% of all orders.","Dengan biaya positif, penghematan 15% memerlukan alokasi di atas 15% dari seluruh pesanan.")}
 {" "}{t("Both bags use the same assumed lifespan and recovery rates.","Kedua tas memakai asumsi umur dan tingkat pengembalian yang sama.")}</p>
 </ChartCard></Section>
}
