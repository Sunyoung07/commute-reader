// /keep — URL 키핑 메인 페이지.
// Plan SC: FR-02, FR-07, FR-09.
// Design Ref: §5.4 — Page UI Checklist.

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { listQueuedKeeps, countQueued } from "@/lib/db/queries/keeps";
import {
  KEEP_QUEUE_HARD_LIMIT,
  KEEP_QUEUE_SOFT_WARN,
} from "@/lib/constants";
import { KeepInput } from "@/components/app/keep/KeepInput";
import { KeepList } from "@/components/app/keep/KeepList";
import { KeepStatusCounter } from "@/components/app/keep/KeepStatusCounter";
import { MoodLabel } from "@/components/app/heureum/MoodLabel";

export const metadata = {
  title: "Keep — 흐름",
};

export default async function KeepPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const [keeps, count] = await Promise.all([
    listQueuedKeeps(user.id),
    countQueued(user.id),
  ]);

  const limitReached = count >= KEEP_QUEUE_HARD_LIMIT;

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
          {count === 0 ? (
            "오늘 키핑한 게 없어요."
          ) : (
            <>
              <span className="text-accent-fg">{count}개</span>가 쌓여 있어요.
            </>
          )}
        </h1>
        <p className="text-meta text-text-muted">
          {count === 0
            ? "이동 시간 전에 가볍게 쌓아둘까요?"
            : "이번 출근길에 가볍게?"}
        </p>
      </header>

      <KeepStatusCounter
        count={count}
        hardLimit={KEEP_QUEUE_HARD_LIMIT}
        softWarn={KEEP_QUEUE_SOFT_WARN}
      />

      <KeepInput limitReached={limitReached} />

      <section className="space-y-2">
        {keeps.length > 0 && (
          <h2 className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
            전체 큐 · 가장 오래된 것부터
          </h2>
        )}
        <KeepList keeps={keeps} />
      </section>
    </main>
  );
}
