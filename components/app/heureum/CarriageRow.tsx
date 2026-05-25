// CarriageRow — 큐 미리보기 카드. 시안 SessionSetup §477~519.
// 압축률에 따라 막대 1~4개·width 점차 축소 — "시간이 콘텐츠를 짓누른다" 메타포.
// Anchor §7.3 약속.

import { SourceDot } from "@/components/app/heureum/SourceDot";

interface CarriageRowProps {
  url: string;
  title: string;
  /** 우측 caption (예: "글 · brunch.co.kr" 또는 host) */
  meta?: string;
  /** 0~1 (compressionFromTime 결과) */
  compression: number;
  /** key용 trigger — 부모에서 변경 시 heureumRowPulse 재트리거 */
  pulse?: number;
  className?: string;
}

export function CarriageRow({
  url,
  title,
  meta,
  compression,
  pulse,
  className = "",
}: CarriageRowProps) {
  const bars =
    compression > 0.7 ? 1 : compression > 0.5 ? 2 : compression > 0.3 ? 3 : 4;
  const widthFrac = 1 - compression * 0.85;
  const compressionPct = Math.round(compression * 100);

  return (
    <div
      key={pulse}
      className={`flex items-center gap-3 rounded-2xl border border-divider bg-surface-card px-3.5 py-3 ${className}`}
      style={{ animation: "heureumRowPulse 0.35s ease-out" }}
    >
      <SourceDot url={url} size={22} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-body font-semibold text-text-primary">
          {title}
        </div>
        <div
          className="mt-1.5 flex flex-col gap-[3px]"
          aria-hidden="true"
        >
          {Array.from({ length: bars }).map((_, i) => (
            <div
              key={i}
              style={{
                height: 3,
                borderRadius: 3,
                background: "var(--line)",
                width: `${Math.max(20, widthFrac * 100 - i * 12)}%`,
                transition: "width 0.3s var(--ease-out-soft)",
              }}
            />
          ))}
        </div>
      </div>
      <div
        className="shrink-0 text-right"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {meta ? (
          <div className="text-caption font-medium text-text-muted">{meta}</div>
        ) : null}
        <div className="mt-0.5 text-meta font-bold text-accent-fg">
          {compressionPct}%↓
        </div>
      </div>
    </div>
  );
}
