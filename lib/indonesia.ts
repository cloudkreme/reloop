import model from "../data/dmc-portable.json" with { type: "json" };
export type OrderIDR = {id:string, value:number, qty:number, multi:number, voucher:number}
export const initial = {single:270,microns:70,target:40,life:10,withReturn:90,empty:50,damage:5,fee:300,joint:0,handling:225.99,pouch:false}
export function decision(cost:number,score:number,single=270){
  if(!Number.isFinite(cost) || cost>single || score<40) return "SINGLE-USE"
  return score>=70?"REUSABLE":"REVIEW"
}

export function asset(s:typeof initial){
  return (s.microns===120?1598:840)+(s.pouch?618:0)
}
export function freightQuote(s:typeof demoDefaults){
  const perLoad=Math.floor(s.capacity*1000/s.grams)
  const loads=Math.ceil(s.batch/perLoad)
  return {perLoad,loads,fee:loads*s.freight/s.batch}
}

// Compare both routes before applying one shared capacity limit.
export type Policy = "Lowest viable cost" | "Drop-off" | "Pickup"
export const demoDefaults = {...initial, batch:100,grams:100,freight:30000,capacity:10,consolidate:0, pickupFee:10000, pickupEmpty:50, pickupJoint:90}

export function compareChannels(orders:OrderIDR[], settings:typeof demoDefaults, mode:ReturnMode, policy:Policy,knownOffset?:number) {
  settings={...demoDefaults,...settings}
 if(settings.consolidate)settings={...settings,fee:freightQuote(settings).fee}
 const single=settings.single
 const drop = allocate(orders,{...settings,target:100},mode,knownOffset)
  const pickup = allocate(orders,{...settings,target:100,fee:settings.pickupFee,
    empty:settings.pickupEmpty,withReturn:settings.pickupJoint},mode,drop.offset)
  function option(row:typeof drop.rows[number],channel:string,fee:number,rate:number) {
    const weight=(1-row.p)*rate/100
    const fixed=row.cost-weight*fee
    const ceiling=weight>0?(single-fixed)/weight:null
    return {...row,channel,ceiling}
  }
  const byId=new Map(pickup.rows.map(o=>[o.id,o]))
  const rows=drop.rows.map(o=>{
    const a=option(o,"Drop-off",settings.fee,settings.empty)
    const b=option(byId.get(o.id)!,"Pickup",settings.pickupFee,settings.pickupEmpty)
    const viable=[a,b].filter(x=>x.decision==="REUSABLE")
    const pool=viable.length?viable:[a,b]
    const best=policy==="Drop-off"?a:policy==="Pickup"?b:pool.reduce((x,y)=>y.cost<x.cost?y:x)
    return {...best,drop:a,pickup:b,eligible:best.decision==="REUSABLE",reason:""}
  }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
  const goal=Math.round(orders.length*settings.target/100)
  const pool=rows.filter(x=>x.eligible)
  const count=Math.min(pool.length,goal)
  let used=0,saved=0,recovered=0
  for(const o of rows){
    if(o.eligible && used<count){
      used++
      saved+=single-o.cost
      recovered+=o.r
      o.reason="Allocated"
    }else{
      if(o.eligible)o.decision="SINGLE-USE"
      o.reason=o.eligible?"Capacity reached":o.cost>single?"Above cost limit":o.score<40?"Below 40":"Supervisor review"
    }
  }
  const randomSaving=pool.length?pool.reduce((s,x)=>s+single-x.cost,0)*count/pool.length:0
  return {rows,count,goal,saved,recovered,eligible:pool.length,randomSaving,mode,mean:drop.mean,
    rawMean:drop.rawMean,offset:drop.offset,settings,policy}
}

export function channelCSV(result:ReturnType<typeof compareChannels>,source="synthetic"){
  const {settings:s,policy}=result
  const header="order_id,value_idr,quantity,multi_size,voucher,p_dmc_raw,p_product,policy,channel,r_bag,expected_uses,single_idr,reusable_idr,score,decision,reason,drop_cost,drop_r,drop_score,drop_fee_ceiling,pickup_cost,pickup_r,pickup_score,pickup_fee_ceiling,target_pct,life,damage_pct,joint_idr,handling_idr,pouch,drop_q1_pct,drop_qc_pct,drop_fee,pickup_q1_pct,pickup_qc_pct,pickup_fee,model,source,return_mode,logit_offset,material_microns,asset_idr,consolidated,bags_per_batch,grams_per_bag,kg_per_load,freight_per_load_idr"
  return [header,...result.rows.map(o=>[o.id,o.value,o.qty,o.multi,o.voucher,o.raw,o.p,policy,o.channel,o.r,o.uses,s.single,o.cost,o.score,o.decision,o.reason,
    ...[o.drop,o.pickup].flatMap(x=>[x.cost,x.r,x.score,x.ceiling]),s.target,s.life,s.damage,s.joint,s.handling,s.pouch,
    s.withReturn,s.empty,s.fee,s.pickupJoint,s.pickupEmpty,s.pickupFee,model.version,source,result.mode,result.offset,s.microns,asset(s),s.consolidate,s.batch,s.grams,s.capacity,s.freight].join(","))].join("\r\n")
}
export type ReturnMode = 15 | 20 | 25 | "raw"
export const defaultMode: ReturnMode = 20
const sigmoid = (x:number) => 1/(1+Math.exp(-x))

// A scenario offset preserves the DMC ordering. No local outcome labels are fitted.
function scenarioOffset(logits:number[], mode:ReturnMode) {
  if (mode === "raw" || !logits.length) return 0
  if (![15,20,25].includes(mode)) throw new RangeError("Invalid return scenario")
  let lo = -60, hi = 60
  for (let i=0; i<50; i++) {
    const mid = (lo+hi)/2
    const mean = logits.reduce((sum,z)=>sum+sigmoid(z+mid),0)/logits.length
    if (mean < mode/100) lo=mid
    else hi=mid
  }
  return (lo+hi)/2
}

// Two-argument calls replay the original research scripts. UI always passes a mode.
export function allocate(orders:OrderIDR[],s:typeof initial, mode:ReturnMode="raw",knownOffset?:number){
 s={...initial,...s}
 const w=model.coefficients
 const logits=orders.map(o=>model.intercept+w.items*Math.log1p(o.qty)+w.multi*o.multi+w.voucher*o.voucher)
 const offset=knownOffset??scenarioOffset(logits,mode)
 const rows=orders.map((o,i)=>{
  const raw=sigmoid(logits[i])
  const p=sigmoid(logits[i]+offset)
  const joint=p*s.withReturn/100,empty=(1-p)*s.empty/100,r=joint+empty,q=r*(1-s.damage/100)
  let uses=1
  for(let i=1;i<s.life;i++) uses=1+q*uses
  const cost=asset(s)/uses+44.6+joint*s.joint+empty*s.fee+s.handling*(uses-1)/uses
  const score=.55*Math.min(100,Math.max(0,50+50*(s.single-cost)/(cost<=s.single?s.single/4:s.single)))+30*r+15*uses/s.life
  return {...o,raw,p,r,uses,cost,score,decision:decision(cost,score,s.single)}
 }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
 const goal=Math.round(rows.length*s.target/100)
 let count=0,saved=0
 for(const row of rows)if(row.decision==='REUSABLE'){
   if(count>=goal) row.decision='SINGLE-USE'
   else {count++;saved+=s.single-row.cost}
 }
 const n = rows.length || 1
 const rawMean = rows.reduce((total,o)=>total+o.raw,0)/n
 const mean = rows.reduce((total,o)=>total+o.p,0)/n
 return {rows,count,goal,saved,mode,offset,mean,rawMean}
}


export function exportIDR(result: ReturnType<typeof allocate>, s: typeof initial, channel: string) {
 const header = "order_id,value_idr,quantity,multi_size,voucher,channel,p_product,r_bag,expected_uses,single_idr,reusable_idr,score,decision,target_pct,life,q1_pct,qc_pct,damage_pct,empty_idr,joint_idr,handling_idr,pouch,model,source,p_dmc_raw,return_mode,target_return_pct,logit_offset"
 const lines=result.rows.map(o=>[
  o.id,o.value,o.qty,o.multi,o.voucher,channel,o.p,o.r,o.uses,s.single,o.cost,o.score,o.decision,
  s.target,s.life,s.withReturn,s.empty,s.damage,s.fee,s.joint,s.handling,s.pouch,
  model.version,'synthetic',o.raw,result.mode==='raw'?'historical_replay':'scenario_offset_v1',
  result.mode==='raw'?'':result.mode,result.offset
 ].join(','))
 return [header,...lines].join('\r\n')
}


export function benchmarks(result:ReturnType<typeof compareChannels>){
  const {rows,count,goal,saved,randomSaving}=result
  const single=result.settings.single
  const ranked=[...rows].sort((a,b)=>b.p-a.p||a.id.localeCompare(b.id))
  const eligible=ranked.filter(o=>o.eligible)
  const savings=(list:typeof rows)=>list.reduce((sum,o)=>sum+(single-o.cost),0)
  const forced=ranked.slice(0,goal)
  return {
    forced:savings(forced),
    unsafe:forced.filter(o=>o.cost>single).length,
    matched:[
      {label:"RVS",value:saved},
      {label:"Product return probability",value:savings(eligible.slice(0,count))},
      {label:"Random selection (expected)",value:randomSaving},
      {label:"Lowest cost first",value:savings(eligible.sort((a,b)=>a.cost-b.cost).slice(0,count))}
    ]
  }
}
export function readOrders(text:string):OrderIDR[]{
  const [header,...lines]=text.trim().split(/\r?\n/)
  if(header!=="order_id,value_idr,quantity,multi_size,voucher" || !lines.length || lines.length>10000)
    throw Error("Use the template header and 1 to 10,000 rows.")
  const ids=new Set<string>()
  return lines.map((line,i)=>{
    const [id,v,q,m,b,...extra]=line.split(",").map(x=>x.trim())
    if(extra.length || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,49}$/.test(id)||ids.has(id)||
      !/^\d{1,12}$/.test(v)||!/^\d{1,4}$/.test(q)||Number(q)<1||
      !/^[01]$/.test(m)||!/^[01]$/.test(b)||Number(q)<=Number(m))
      throw Error("Check row "+(i+2)+". Use a unique ID, integer rupiah, positive quantity and 0 or 1 flags. Multiple sizes require at least two items.")
    ids.add(id)
    return {id,value:Number(v),qty:Number(q),multi:Number(m),voucher:Number(b)}
  })
}
