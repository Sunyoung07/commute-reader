// /reader/[id] — 큐레이션 결과 reader (chapter 모드).
// Plan SC: FR-06 (다 읽음/스킵 마킹, 진행도, 원문 lock-in).
// Design Ref: §14 — chapter 형태 (사용자 후속 선택). V2에서 카드 스와이프로 디벨롭 가능.

import { notFound, redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { findCuration } from "@/lib/db/queries/curations";
import { listCurationItems } from "@/lib/db/queries/curation-items";
import { ReaderProgress } from "@/components/app/reader/ReaderProgress";
import { ReadActionBar } from "@/components/app/reader/ReadActionBar";
import { ReaderEndScreen } from "@/components/app/reader/ReaderEndScreen";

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
        />
      ) : (
        <ul className="space-y-4">
          {items.map((item) => {
            const isDone = item.read_status !== "unread";
            return (
              <li
                key={item.id}
                className={`space-y-3 rounded-lg border bg-card px-4 py-4 transition-opacity ${
                  isDone ? "opacity-50" : ""
                }`}
              >
                <header className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{item.estimated_read_minutes}분</span>
                  <a
                    href={item.keep_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate underline-offset-2 hover:underline"
                  >
                    원문 보기
                  </a>
                </header>
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                    {item.summary_markdown}
                  </ReactMarkdown>
                </div>
                <footer className="flex items-center justify-end border-t pt-3">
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
