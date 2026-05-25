// 인증 후 진입 가능한 메인 레이아웃 — auth guard 포함.
// Plan SC: FR-01 (auth) — 미인증 시 /signin redirect.

import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { signOutAction } from "@/app/(auth)/signin/actions";
import { Button } from "@/components/ui/button";
import { AppNav } from "@/components/app/AppNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signin");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("nickname")
    .eq("id", user.id)
    .single();

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto max-w-md px-4">
          <div className="flex items-center justify-between py-3">
            <Link
              href="/keep"
              className="text-caption font-bold uppercase tracking-[1.5px] text-text-primary hover:opacity-80"
            >
              흐름 ↗
            </Link>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">
                {profile?.nickname ?? user.email}
              </span>
              <form action={signOutAction}>
                <Button type="submit" variant="ghost" size="sm">
                  로그아웃
                </Button>
              </form>
            </div>
          </div>
          <div className="flex justify-center border-t py-2">
            <AppNav />
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-md px-4 py-6">{children}</div>
    </div>
  );
}
