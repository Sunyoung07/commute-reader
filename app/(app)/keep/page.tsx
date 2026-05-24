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
        <h1
          className="font-bold tracking-tight text-text-primary"
          style={{ fontSize: "var(--text-display)", letterSpacing: "-0.5px" }}
        >
          Keep
        </h1>
        <p className="text-meta text-text-muted">
          평소 키핑해두면 출퇴근 길에 가볍게 비워내요.
        </p>
      </header>

      <KeepStatusCounter
        count={count}
        hardLimit={KEEP_QUEUE_HARD_LIMIT}
        softWarn={KEEP_QUEUE_SOFT_WARN}
      />

      <KeepInput limitReached={limitReached} />

      <KeepList keeps={keeps} />
    </main>
  );
}
