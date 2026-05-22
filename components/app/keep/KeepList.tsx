// 큐된 keep 목록 — title 없으면 hostname fallback. 각 카드에 삭제(X) 버튼.

import type { KeepRow } from "@/lib/db/types";
import { getHostname } from "@/lib/utils/url";
import { KeepDeleteButton } from "@/components/app/keep/KeepDeleteButton";

interface KeepListProps {
  keeps: KeepRow[];
}

export function KeepList({ keeps }: KeepListProps) {
  if (keeps.length === 0) {
    return (
      <div className="rounded-md border border-dashed py-10 text-center text-sm text-muted-foreground">
        키핑된 콘텐츠가 없어요. 위에 URL을 붙여넣어 시작해보세요.
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {keeps.map((keep, i) => (
        <li
          key={keep.id}
          className="rounded-md border bg-card px-3 py-2.5 text-sm"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-mono text-muted-foreground">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate font-medium">
                {keep.title ?? getHostname(keep.url)}
              </p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className={
                    keep.content_type === "youtube"
                      ? "rounded bg-red-100 px-1.5 py-0.5 text-red-700 dark:bg-red-950 dark:text-red-300"
                      : "rounded bg-blue-100 px-1.5 py-0.5 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  }
                >
                  {keep.content_type === "youtube" ? "YouTube" : "글"}
                </span>
                <a
                  href={keep.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate underline-offset-2 hover:underline"
                >
                  {getHostname(keep.url)}
                </a>
              </div>
            </div>
            <KeepDeleteButton keepId={keep.id} />
          </div>
        </li>
      ))}
    </ul>
  );
}
