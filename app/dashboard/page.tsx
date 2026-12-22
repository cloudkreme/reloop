import { getLocale } from "@/lib/i18n"
import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { getSessionUser } from "@/lib/context"
import AppShell from "@/components/AppShell"
import Indonesia from "@/components/Indonesia"
import { isDemoEmail } from "@/lib/demo"

type Props = {searchParams:Promise<{screen?:string}>}
export default function Dashboard(props:Props){
  return <Suspense fallback={<p className="p-6">Loading dashboard…</p>}><Content {...props}/></Suspense>
}
async function Content({searchParams}:Props){
  await connection()
  const viewer=await getSessionUser()
  if(!viewer) redirect("/login")
  const {screen}=await searchParams
  const guest=isDemoEmail(viewer.email)
  const active=["orders","simulator","report","model","recovery","pilot",...guest?[]:["upload"]].find(x=>x===screen)??"dashboard"
  return <AppShell indonesia email={viewer.email} qs={active==="dashboard"?"":"?screen="+active}>
    <Indonesia idLocale={(await getLocale())==="id"} key={viewer.id+active} screen={active} account={viewer.id} guest={guest}/>
  </AppShell>
}
