// CarriageRow — 큐 미리보기 카드.
// v2: 막대 시각화 제거 (V1엔 직관적이지 않음). 키핑 날짜 + 압축률(선택)로 단순화.
// Anchor §7.3.

import { SourceDot } from "@/components/app/heureum/SourceDot";
import { relativeTimeFromNow } from "@/lib/utils/relative-time";

interface CarriageRowProps {
  url: string;
  title: string;
  /** host 또는 "글"/"YouTube" 같은 출처 라벨 */
  source?: string;
  /** ISO datetime — 키핑 시점 (`keeps.created_at`) */
  keptAt?: string;
  /** 0~1 압축률. undefined면 우측 압축률 표시 숨김 (좌표 미산출 상태) */
  compression?: number;
  className?: string;
}

export function CarriageRow({
  url,
  title,
  source,
  keptAt,
  compression,
  className = "",
}: CarriageRowProps) {
  const age = keptAt ? relativeTimeFromNow(keptAt) : "";
  const showCompression = typeof compression === "number";
  const compressionPct = showCompression
    ? Math.round((compression as number) * 100)
    : null;

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border border-divider bg-surface-card px-3.5 py-3 ${className}`}
    >
      <SourceDot url={url} size={26} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-body font-semibold text-text-primary">
          {title}
        </div>
        {(source || age) && (
          <div
            className="mt-0.5 flex items-center gap-1.5 text-meta text-text-muted"
            suppressHydrationWarning
          >
            {source && <span className="truncate">{source}</span>}
            {source && age && (
              <span
                className="h-[3px] w-[3px] shrink-0 rounded-full bg-divider"
                aria-hidden
              />
            )}
            {age && <span>{age}</span>}
          </div>
        )}
      </div>
      {showCompression && (
        <div
          className="shrink-0 text-right text-meta font-bold text-accent-fg"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {compressionPct}%↓
        </div>
      )}
    </div>
  );
}
