import assert from 'node:assert/strict'
import {compareChannels,channelCSV,demoDefaults} from './lib/indonesia.ts'
import {allocate,decision,initial} from './lib/indonesia.ts'
import rows from './data/idr.json' with {type:'json'}
import {simulate} from './lib/simulate.ts'
assert.equal(rows.length,5000)
const optimistic={...demoDefaults,life:20,handling:90.04,damage:0,withReturn:100,empty:100,fee:0}
for(const [cfg,expected,route] of [
 [demoDefaults,0,"Drop-off"],
 [optimistic,2000,"Drop-off"],
 [{...optimistic,fee:300,pickupFee:0,pickupJoint:100,pickupEmpty:100},2000,"Pickup"]
]){
 const report=compareChannels(rows,cfg,20,"Lowest viable cost")
 assert.equal(report.count,expected)
 const [names,...lines]=channelCSV(report).split("\r\n")
 assert.equal(lines.length,rows.length)
 const keys=names.split(",")
 report.rows.forEach((o,i)=>{
  const values=lines[i].split(",")
  assert.equal(values.length,keys.length)
  assert.equal(values[keys.indexOf("decision")],o.decision)
  assert.equal(values[keys.indexOf("order_id")],o.id)
  assert.equal(o.drop.p,o.pickup.p)
  if(o.decision==="REUSABLE"){
   assert.equal(o.channel,route)
   assert(o.cost<=270 && o.score>=70)
   assert(Math.abs(o.cost+(o.ceiling-(route==="Pickup"?cfg.pickupFee:cfg.fee))*(1-o.p)-270)<1e-6)
  }
 })
 console.log("Channel test",route,report.count,report.saved,report.randomSaving)
}
assert.equal(compareChannels(rows,optimistic,20,"Pickup").count,0)
assert.equal(new Set(rows.map(o=>o.id)).size,5000)
assert.equal(decision(271,100),'SINGLE-USE')
assert.equal(decision(269,40),'REVIEW')
assert.equal(decision(269,70),'REUSABLE')
for(const [s,n] of [[initial,0],[{...initial,life:20,withReturn:100,empty:100,damage:0,fee:0,handling:90.04},2000]]){
 const z=allocate(rows,s)
 console.log(z.count,z.saved,z.rows[0])
 assert.equal(z.count,n)
 assert(z.rows.every(o=>Number.isFinite(o.cost)&&o.p>0&&o.p<1&&(o.cost<=270||o.decision==='SINGLE-USE')))
}
const fake=Array.from({length:100},(_,i)=>({r:{recommendation:'REUSABLE',rvs:90,expCostSingleVnd:270,expCostReusableVnd:i<12?200:300},lostProb:0}))
const [z]=simulate(fake,[40])
assert.equal(z.switched,12)
assert.equal(z.totalCost,27000-12*70)

import {exportIDR,defaultMode} from './lib/indonesia.ts'
import audit from './data/dmc-audit.json' with {type:'json'}
assert.equal(defaultMode,20)
assert.equal(rows.length,audit.demo_n)
assert.equal(audit.n,110487)
const replay=allocate(rows,initial)
assert(Math.abs(replay.mean-.5074677861423937)<1e-10)
const scenario={...initial,life:20,handling:90.04,damage:0,withReturn:100,empty:80}
for(const mode of [15,20,25,'raw']){
 const z=allocate(rows,scenario,mode)
 const target=mode==='raw'?replay.mean:mode/100
 assert(Math.abs(z.mean-target)<1e-10)
 assert.equal(z.rawMean,replay.rawMean)
 const pairs=[...z.rows].sort((a,b)=>a.raw-b.raw)
 assert(pairs.every((o,i)=>!i||o.p>=pairs[i-1].p))
 const [header,...lines]=exportIDR(z,scenario,'Konsolidasi').split('\r\n')
 assert.equal(lines.length,5000)
 const keys=header.split(',')
 lines.forEach((line,i)=>{
   const values=line.split(',')
   assert.equal(values.length,keys.length)
   const get=k=>values[keys.indexOf(k)]
   const o=z.rows[i]
   assert.equal(+get('p_product'),o.p)
   assert.equal(+get('p_dmc_raw'),o.raw)
   assert.equal(get('target_return_pct'),mode==='raw'?'':String(mode))
   assert.equal(get('decision'),o.decision)
   assert.equal(+get('reusable_idr'),o.cost)
   assert(Math.abs(o.r-(o.p+(1-o.p)*.8))<1e-10)
   if(o.cost>270)assert.equal(o.decision,'SINGLE-USE')
 })
 if(mode==='raw')assert.equal(z.count,539)
 console.log('scenario',mode,z.mean,z.count,z.saved)
}



import {benchmarks,readOrders} from './lib/indonesia.ts'
const demo=compareChannels(rows,demoDefaults,20,"Lowest viable cost")
const limit=compareChannels(rows,optimistic,20,"Lowest viable cost")
assert.equal(demo.count,0)
assert.equal(Math.round(benchmarks(demo).forced),-689277)
assert.equal(Math.round(limit.saved),195724)
for(const x of benchmarks(limit).matched) assert.equal(Math.round(x.value),195724)
const csv="order_id,value_idr,quantity,multi_size,voucher\nA,125000,2,1,0"
assert.equal(readOrders(csv).length,1)
for(const bad of [csv+"\nA,2,1,0,0",csv.replace("A,","=A,"),csv.replace(",2,",",1,")]) assert.throws(()=>readOrders(bad))
console.log("IDR benchmarks and import passed")

import {asset,freightQuote} from './lib/indonesia.ts'
const heavy={...optimistic,microns:120}
assert.equal(asset(heavy),1598)
assert.equal(asset({...heavy,pouch:true}),2216)
assert.equal(freightQuote(demoDefaults).fee,300)
assert.equal(freightQuote({...demoDefaults,batch:25}).fee,1200)
assert.equal(freightQuote({...demoDefaults,batch:101}).loads,2)
assert.equal(freightQuote({...demoDefaults,grams:14}).perLoad,714)
for(const microns of [70,120]) for(const single of [215,270,426]){
 const r=compareChannels(rows,{...optimistic,single,microns},20,"Lowest viable cost")
 const expected=(microns===70?840:1598)/20+90.04*19/20+44.6
 assert.ok(Math.abs(r.rows[0].drop.cost-expected)<1e-8)
 assert.ok(Math.abs(r.saved-(single-expected)*r.count)<.001)
 const [h,line]=channelCSV(r).split("\r\n")
 const get=k=>line.split(",")[h.split(",").indexOf(k)]
 assert.equal(+get("single_idr"),single)
 assert.equal(+get("asset_idr"),asset(r.settings))
 console.log(microns,single,r.count,r.saved/(single*50))
}

