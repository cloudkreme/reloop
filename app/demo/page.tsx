import { redirect } from "next/navigation";

// Old bookmarks never create an account on GET.
export default function Demo() {
  redirect("/dashboard?view=indonesia");
}
