// 자동 시간 pill — 검정 pill 안에 "약 NN분".
// 시안 SessionSetup §278~296. 부모가 key={minutes} 주면 mount 강제 →
// heureumResultPulse 애니메이션 매번 재트리거.

interface AutoTimePillProps {
  minutes: number;
  className?: string;
}

export function AutoTimePill({ minutes, className = "" }: AutoTimePillProps) {
  return (
    <div
      className={`inline-flex items-baseline gap-1 whitespace-nowrap rounded-full ${className}`}
      style={{
        background: "var(--ink)",
        color: "var(--paper)",
        padding: "6px 13px",
        boxShadow: "var(--shadow-strong)",
        animation: "heureumResultPulse 0.35s ease-out",
      }}
    >
      <span style={{ fontSize: 10, opacity: 0.7, fontWeight: 500 }}>약</span>
      <span
        style={{
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: "-0.5px",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {minutes}
      </span>
      <span style={{ fontSize: 11, opacity: 0.85, fontWeight: 500 }}>분</span>
    </div>
  );
}
