// 큐된 keep 목록 — title 없으면 hostname fallback. SourceDot으로 출처 시각화.
// Heureum 톤: paper card + divider + radius-2xl.

import type { KeepRow } from "@/lib/db/types";
import { getHostname } from "@/lib/utils/url";
import { KeepDeleteButton } from "@/components/app/keep/KeepDeleteButton";
import { SourceDot } from "@/components/app/heureum/SourceDot";

interface KeepListProps {
  keeps: KeepRow[];
}

export function KeepList({ keeps }: KeepListProps) {
  if (keeps.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-divider py-10 text-center text-meta text-text-muted">
        아직 키핑된 게 없어요. 위에 URL을 붙여넣어 시작해보세요.
      </div>
    );
  }

  return (
    <ul className="space-y-2.5">
      {keeps.map((keep) => (
        <li
          key={keep.id}
          className="rounded-2xl border border-divider bg-surface-card px-4 py-3.5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <SourceDot url={keep.url} size={28} />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-body font-semibold text-text-primary">
                {keep.title ?? getHostname(keep.url)}
              </p>
              <a
                href={keep.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate text-meta text-text-muted underline-offset-2 hover:underline"
              >
                {getHostname(keep.url)}
              </a>
            </div>
            <KeepDeleteButton keepId={keep.id} />
          </div>
        </li>
      ))}
    </ul>
  );
}
