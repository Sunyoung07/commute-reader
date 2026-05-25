// /curate — 큐레이션 시작 페이지. 즐겨찾기·길찾기·시간 박스 → /api/curate.
// Plan SC: FR-03, FR-04.
// Design Ref: §5.4 — Page UI Checklist.

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { countQueued, listQueuedKeeps } from "@/lib/db/queries/keeps";
import { CurateForm } from "@/components/app/curate/CurateForm";
import { MoodLabel } from "@/components/app/heureum/MoodLabel";

export const metadata = {
  title: "비우러 가기 — 흐름",
};

export default async function CuratePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  // 즐겨찾기 경로는 V1 UI 배제 (Anchor §10.1). saved_routes 백엔드는 보존.
  const [queueCount, queueKeeps] = await Promise.all([
    countQueued(user.id),
    listQueuedKeeps(user.id),
  ]);

  return (
    <main className="space-y-5">
      <header className="space-y-1">
        <MoodLabel />
        <h1
          className="font-bold tracking-tight text-text-primary"
          style={{
            fontSize: "var(--text-display)",
            letterSpacing: "-0.5px",
            textWrap: "balance",
          }}
        >
          오늘, <span className="text-accent-fg">얼마나</span> 비워볼까요?
        </h1>
        <p className="text-meta text-text-muted">
          이동 시간에 맞춰 콘텐츠를 가볍게 비웁니다.
        </p>
      </header>

      <CurateForm queueKeeps={queueKeeps} queueCount={queueCount} />
    </main>
  );
}
