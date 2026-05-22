// /reader/[id] — 큐레이션 결과 표시 (module-4 검증용 간단 버전).
// 본격 UI(카드/챕터·진행도·다 읽음 마킹)는 module-5에서 작성.

import { notFound, redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { findCuration } from "@/lib/db/queries/curations";
import { listCurationItems } from "@/lib/db/queries/curation-items";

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

  const totalEstimated = items.reduce(
    (sum, it) => sum + it.estimated_read_minutes,
    0
  );

  return (
    <main className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Reader</h1>
        <p className="text-sm text-muted-foreground">
          {curation.time_box_minutes}분 · {items.length}개 카드 · 예상 소비
          시간 {totalEstimated}분
        </p>
      </header>

      <ul className="space-y-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="space-y-2 rounded-lg border bg-card px-4 py-4"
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
          </li>
        ))}
      </ul>

      <p className="text-center text-xs text-muted-foreground">
        다 읽음 · 스킵 마킹 UI는 module-5에서 추가됩니다.
      </p>
    </main>
  );
}
