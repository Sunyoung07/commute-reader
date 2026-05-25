// /reader/[id] — 큐레이션 결과 reader (chapter 모드).
// Plan SC: FR-06 (다 읽음/스킵 마킹, 진행도, 원문 lock-in).
// Design Ref: §14 — chapter 형태 (사용자 후속 선택). V2에서 카드 스와이프로 디벨롭 가능.

import { notFound, redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { findCuration } from "@/lib/db/queries/curations";
import { listCurationItems } from "@/lib/db/queries/curation-items";
import { countQueued } from "@/lib/db/queries/keeps";
import { getHostname } from "@/lib/utils/url";
import { compressionStrip } from "@/lib/utils/format-chars";
import { ReaderProgress } from "@/components/app/reader/ReaderProgress";
import { ReadActionBar } from "@/components/app/reader/ReadActionBar";
import { ReaderEndScreen } from "@/components/app/reader/ReaderEndScreen";
import { SourceDot } from "@/components/app/heureum/SourceDot";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata = {
  title: "Reader — commute reader",
};

export default async function ReaderPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const curation = await findCuration(id, user.id);
  if (!curation) notFound();

  const items = await listCurationItems(curation.id);

  const readCount = items.filter((i) => i.read_status === "read").length;
  const skippedCount = items.filter((i) => i.read_status === "skipped").length;
  const done = readCount + skippedCount;
  const remainingMin = items
    .filter((i) => i.read_status === "unread")
    .reduce((s, i) => s + i.estimated_read_minutes, 0);

  const allDone = items.length > 0 && done === items.length;

  // 완료 시점 큐 카운트 — "12 → 9" 변화 표현 (Heureum 시안)
  const queueCountAfter = allDone ? await countQueued(user.id) : 0;
  const queueCountBefore =
    queueCountAfter + readCount + skippedCount;

  return (
    <main className="space-y-5">
      <ReaderProgress
        total={items.length}
        done={done}
        remainingMinutes={remainingMin}
      />

      {allDone ? (
        <ReaderEndScreen
          total={items.length}
          readCount={readCount}
          skippedCount={skippedCount}
          timeBoxMinutes={curation.time_box_minutes}
          queueCountBefore={queueCountBefore}
          queueCountAfter={queueCountAfter}
        />
      ) : (
        <ul className="space-y-5">
          {items.map((item) => {
            const isDone = item.read_status !== "unread";
            const displayTitle =
              item.keep_title ?? getHostname(item.keep_url);
            return (
              <li
                key={item.id}
                className={`space-y-4 rounded-2xl border border-divider bg-surface-card px-5 py-5 transition-opacity ${
                  isDone ? "opacity-50" : ""
                }`}
              >
                {/* 카드 헤더 — SourceDot + hostname + 분 · 원문 */}
                <header className="flex items-center justify-between gap-3 text-meta">
                  <div className="flex min-w-0 items-center gap-2">
                    <SourceDot url={item.keep_url} size={20} />
                    <span className="truncate text-text-muted">
                      {getHostname(item.keep_url)}
                    </span>
                  </div>
                  <a
                    href={item.keep_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-text-secondary underline-offset-2 hover:underline"
                  >
                    {item.estimated_read_minutes}분 · 원문 ↗
                  </a>
                </header>

                {/* 진짜 콘텐츠 제목 */}
                {displayTitle ? (
                  <h2
                    className="text-headline font-bold leading-tight tracking-tight text-text-primary"
                    style={{ textWrap: "balance" }}
                  >
                    {displayTitle}
                  </h2>
                ) : null}

                {/* 압축 strip — "8,400자 → 2,100자 · 75%↓" */}
                {(() => {
                  const strip = compressionStrip(
                    item.original_chars,
                    item.summary_markdown.length,
                  );
                  if (!strip) return null;
                  return (
                    <div
                      className="inline-flex items-center gap-1 rounded-full bg-accent-bg-soft px-2.5 py-0.5 text-caption font-bold text-accent-fg"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {strip}
                    </div>
                  );
                })()}

                {/* 요약 본문 — Heureum prose */}
                <div className="prose-heureum max-w-none">
                  <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                    {item.summary_markdown}
                  </ReactMarkdown>
                </div>

                <footer className="flex items-center justify-end border-t border-divider pt-3">
                  <ReadActionBar
                    itemId={item.id}
                    keepId={item.keep_id}
                    readStatus={item.read_status}
                  />
                </footer>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
