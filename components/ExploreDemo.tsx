"use client";

import { useActionState } from "react";
import { exploreDemo, type AuthState } from "@/app/login/actions";

export default function ExploreDemo({ className,id }: {id?:boolean; className: string }) {
  const [state, start, pending] = useActionState<AuthState>(exploreDemo, null);
  return (
    <form action={start}>
      <button className={className} type="submit" disabled={pending} aria-busy={pending}>
        {pending ? (id?"Membuka dasbor…":"Opening dashboard…") : (id?"Eksplor Demo →":"Explore Demo →")}
      </button>
      {state && <p role="alert" className="mt-2 max-w-xs text-sm">{state.error}</p>}
    </form>
  );
}
