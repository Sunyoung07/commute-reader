// 루트 — 인증 상태에 따라 분기 redirect.

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/db/supabase";

export default async function HomePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/keep");
  }
  redirect("/signin");
}
