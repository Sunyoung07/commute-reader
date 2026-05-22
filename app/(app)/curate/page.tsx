// /curate — 큐레이션 시작 페이지. 즐겨찾기·길찾기·시간 박스 → /api/curate.
// Plan SC: FR-03, FR-04.
// Design Ref: §5.4 — Page UI Checklist.

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { countQueued } from "@/lib/db/queries/keeps";
import { listSavedRoutes } from "@/lib/db/queries/saved-routes";
import { CurateForm } from "@/components/app/curate/CurateForm";

export const metadata = {
  title: "큐레이션 — commute reader",
};

export default async function CuratePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const [queueCount, savedRoutes] = await Promise.all([
    countQueued(user.id),
    listSavedRoutes(user.id),
  ]);

  return (
    <main className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">큐레이션</h1>
        <p className="text-sm text-muted-foreground">
          이동 시간에 맞춰 큐의 콘텐츠를 동적 압축률로 요약합니다.
        </p>
      </header>

      <CurateForm savedRoutes={savedRoutes} queueCount={queueCount} />
    </main>
  );
}
