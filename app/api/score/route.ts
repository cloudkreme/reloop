import { NextResponse } from "next/server"
import { asset, compareChannels, demoDefaults, defaultMode, readOrders } from "@/lib/indonesia"

export async function GET() {
  return NextResponse.json({
    usage:"POST JSON to /api/score. Use the full batch to reproduce the scenario mean and allocation cap.",
    example:{mode:defaultMode,policy:"Lowest viable cost",settings:demoDefaults,
      orders:[{order_id:"A1",value_idr:125000,quantity:2,multi_size:1,voucher:0}]}
  })
}

export async function POST(req:Request){
  const invalid=(error:string)=>NextResponse.json({error},{status:400})
  const body=await req.json().catch(()=>null)
  if(!Array.isArray(body?.orders)||!body.orders.length||body.orders.length>10000)return invalid("Supply 1 to 10,000 orders.")
  const {mode=defaultMode,policy="Lowest viable cost",settings={}}=body
  if(![15,20,25,"raw"].includes(mode)||!["Lowest viable cost","Drop-off","Pickup"].includes(policy))return invalid("Invalid return mode or policy.")
  if(!settings||typeof settings!=="object"||Array.isArray(settings))return invalid("Invalid settings.")
  for(const [key,v] of Object.entries(settings)){
    if(!Object.hasOwn(demoDefaults,key))return invalid("Unknown setting "+key)
    if(key==="pouch"&&typeof v==="boolean")continue
    const min=["grams","batch","capacity","single","life"].includes(key)?1:0
    const max=["life","target","damage","withReturn","empty","pickupEmpty","pickupJoint"].includes(key)?100:key==="grams"?1000:1000000
    if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max||key==="pouch"||
       (key==="microns"&&![70,120].includes(v))||(key==="consolidate"&&![0,1].includes(v))||
       (["life","batch"].includes(key)&&!Number.isInteger(v)))return invalid("Invalid "+key)
  }
  const lines=["order_id,value_idr,quantity,multi_size,voucher"]
  for(const o of body.orders){
    if(typeof o?.order_id!=="string"||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,49}$/.test(o.order_id))return invalid("Invalid order ID.")
    const numbers=[o.value_idr,o.quantity??o.quantity_of_item,o.multi_size??0,o.voucher??o.voucher_used??0]
    if(!numbers.every(Number.isSafeInteger))return invalid("Use integer IDR, quantity and binary flags.")
    lines.push([o.order_id,...numbers].join(","))
  }
  let orders
  try{orders=readOrders(lines.join("\n"))}catch{return invalid("Check duplicate IDs, values, quantities and flags.")}
  const r=compareChannels(orders,{...demoDefaults,...settings},mode,policy)
  return NextResponse.json({currency:"IDR",model:"DMC-portable-v1",mode,policy,settings:r.settings,
    asset_idr:asset(r.settings),savings_idr:r.saved,allocated:r.count,
    results:r.rows.map(o=>({order_id:o.id,recommendation:o.decision,rvs:o.score,return_probability:o.p,
      channel:o.channel,bag_recovery:o.r,expected_cost_single_use_idr:r.settings.single,
      expected_cost_reusable_idr:o.cost,reason:o.reason}))})
}
