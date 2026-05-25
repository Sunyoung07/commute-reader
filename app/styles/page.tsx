// Heureum Design System — Style Guide (개발용)
// 살아있는 토큰·컴포넌트 카탈로그. 토큰 수정 시 즉시 확인용.
// 인증 불요. robots noindex (`metadata.robots`).

import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Track } from "@/components/app/heureum/Track";
import { SourceDot } from "@/components/app/heureum/SourceDot";
import { AutoTimePill } from "@/components/app/heureum/AutoTimePill";
import { CarriageRow } from "@/components/app/heureum/CarriageRow";
import {
  tierFromTime,
  compressionFromTime,
} from "@/lib/utils/tier-from-time";

export const metadata: Metadata = {
  title: "Heureum Design System",
  robots: { index: false, follow: false },
};

// ─────────────────────────────────────────────
// Color samples
// ─────────────────────────────────────────────
const PRIMITIVE_COLORS = [
  { name: "cream", hex: "#F5F1E6", role: "페이지 배경" },
  { name: "paper", hex: "#FBF8EF", role: "카드 표면" },
  { name: "ink", hex: "#1A1816", role: "본문 텍스트" },
  { name: "ink2", hex: "#3D3833", role: "보조 텍스트" },
  { name: "line", hex: "#E5DDC9", role: "보더·구분선" },
  { name: "tang", hex: "#FF5A1F", role: "주요 액센트" },
  { name: "tang-soft", hex: "#FFE7DC", role: "액센트 soft 배경" },
  { name: "moss", hex: "#1F4A3A", role: "보조 deep" },
  { name: "moss-soft", hex: "#D8E3DA", role: "보조 soft 배경" },
];

const SEMANTIC_COLORS = [
  { name: "surface-base", var: "var(--cream)", role: "페이지 배경" },
  { name: "surface-card", var: "var(--paper)", role: "카드·패널" },
  { name: "surface-soft", var: "var(--muted)", role: "sub-section" },
  { name: "text-primary", var: "var(--ink)", role: "본문·헤드라인" },
  { name: "text-secondary", var: "var(--ink2)", role: "보조 텍스트" },
  { name: "text-muted", var: "var(--muted-foreground)", role: "caption·meta" },
  { name: "text-on-accent", var: "var(--paper)", role: "탠저린 위" },
  { name: "text-on-ink", var: "var(--paper)", role: "잉크(검정) 위" },
  { name: "accent-fg", var: "var(--tang)", role: "탠저린 전경" },
  { name: "accent-bg", var: "var(--tang)", role: "CTA·active 배경" },
  { name: "accent-bg-soft", var: "var(--tang-soft)", role: "chip·highlight" },
  { name: "success-fg", var: "var(--moss)", role: "모스 전경" },
  { name: "success-bg-soft", var: "var(--moss-soft)", role: "모스 soft" },
  { name: "divider", var: "var(--line)", role: "보더·구분선" },
];

const TYPE_SCALE = [
  { name: "hero", size: "44px", sample: "후련하죠?", weight: 700, ls: -1.5 },
  {
    name: "display",
    size: "25px",
    sample: "오늘, 얼마나 비워볼까요?",
    weight: 700,
    ls: -0.5,
  },
  { name: "headline", size: "23px", sample: "이력서의 서사", weight: 700, ls: -0.5 },
  {
    name: "lead",
    size: "17px",
    sample: "TL;DR — 모바일 이후, 콘텐츠의 길이는 더 이상 작가가 아니라 알고리즘이 결정한다.",
    weight: 600,
    ls: -0.3,
  },
  {
    name: "body",
    size: "15px",
    sample: "본문 텍스트 — 사용자는 5초 안에 결정한다. 모바일은 머무름이 아니라 통과의 매체.",
    weight: 500,
    ls: -0.2,
  },
  {
    name: "meta",
    size: "12px",
    sample: "5월 22일 · 금요일 아침 · 지하철 2호선",
    weight: 500,
    ls: 0,
  },
  {
    name: "caption",
    size: "10px",
    sample: "CAPTION · UPPERCASE",
    weight: 700,
    ls: 0.9,
  },
];

// CarriageRow demo samples — 고정 ISO (server component purity OK).
// 시간이 지나면 "X일 전"이 자연스럽게 늘어남 = 의도된 동작.
const CARRIAGE_SAMPLES: Array<{
  label: string;
  keptAt: string;
  compression: number | undefined;
}> = [
  {
    label: "좌표 미산출 — 압축률 숨김",
    keptAt: "2026-05-25T16:25:00Z",
    compression: undefined,
  },
  {
    label: "원문 그대로 (17%↓)",
    keptAt: "2026-05-25T13:00:00Z",
    compression: 0.17,
  },
  {
    label: "한 입 크기 (60%↓)",
    keptAt: "2026-05-24T16:00:00Z",
    compression: 0.6,
  },
  {
    label: "훑어보기 (85%↓)",
    keptAt: "2026-05-18T16:00:00Z",
    compression: 0.85,
  },
];

const RADII = [
  { name: "sm", calc: "× 0.6", value: "8.4px" },
  { name: "md", calc: "× 0.8", value: "11.2px" },
  { name: "lg (base)", calc: "× 1.0", value: "14px" },
  { name: "xl", calc: "× 1.4", value: "19.6px" },
  { name: "2xl", calc: "× 1.8", value: "25.2px" },
  { name: "3xl", calc: "× 2.6", value: "36.4px" },
];

const SHADOWS = [
  { name: "soft", desc: "미세한 elevation", token: "shadow-soft" },
  { name: "medium", desc: "보조 강조", token: "shadow-medium" },
  { name: "strong", desc: "CTA·결과 카드", token: "shadow-strong" },
];

export default function StylesPage() {
  return (
    <main className="min-h-screen bg-surface-base px-5 py-8 font-sans text-text-primary md:px-10">
      {/* Header */}
      <header className="mb-10 border-b border-divider pb-6">
        <div className="mb-1 text-caption font-bold uppercase tracking-[0.9px] text-accent-fg">
          Heureum
        </div>
        <h1 className="text-display font-bold tracking-tight">
          Design System · v1
        </h1>
        <p className="mt-2 text-meta text-text-muted">
          docs/02-design/styles/heureum.design-anchor.md · 살아있는 토큰
          카탈로그. 토큰 수정 시 이 페이지로 즉시 확인.
        </p>
      </header>

      {/* SECTION: Primitive Colors */}
      <Section number="01" title="Primitive Colors" sub="raw 값. 직접 사용보다는 semantic 통해서 참조 권장.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {PRIMITIVE_COLORS.map((c) => (
            <div
              key={c.name}
              className="overflow-hidden rounded-lg border border-divider bg-surface-card"
            >
              <div
                className="h-20 w-full border-b border-divider"
                style={{ background: c.hex }}
              />
              <div className="space-y-0.5 px-3 py-2.5">
                <div className="text-body font-semibold">--{c.name}</div>
                <div className="text-meta font-mono text-text-muted">{c.hex}</div>
                <div className="text-meta text-text-secondary">{c.role}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* SECTION: Semantic Colors */}
      <Section
        number="02"
        title="Semantic Colors"
        sub="역할 기반. 컴포넌트는 이걸 우선 참조 — 추후 primitive 값만 바꿔도 일관 변경."
      >
        <div className="overflow-hidden rounded-xl border border-divider bg-surface-card">
          <table className="w-full text-meta">
            <thead className="bg-surface-soft">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">Token</th>
                <th className="px-3 py-2 text-left font-semibold">참조</th>
                <th className="px-3 py-2 text-left font-semibold">역할</th>
                <th className="px-3 py-2 text-left font-semibold">색</th>
              </tr>
            </thead>
            <tbody>
              {SEMANTIC_COLORS.map((c) => (
                <tr key={c.name} className="border-t border-divider">
                  <td className="px-3 py-2 font-mono">--color-{c.name}</td>
                  <td className="px-3 py-2 font-mono text-text-muted">
                    {c.var}
                  </td>
                  <td className="px-3 py-2 text-text-secondary">{c.role}</td>
                  <td className="px-3 py-2">
                    <span
                      className="inline-block h-5 w-10 rounded border border-divider align-middle"
                      style={{ background: c.var }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* SECTION: Typography */}
      <Section
        number="03"
        title="Typography"
        sub="Pretendard Variable. Tailwind: text-hero / text-display / text-headline / text-lead / text-body / text-meta / text-caption."
      >
        <div className="space-y-5 rounded-xl border border-divider bg-surface-card p-5">
          {TYPE_SCALE.map((t) => (
            <div
              key={t.name}
              className="flex flex-col gap-2 border-b border-divider pb-4 last:border-b-0 last:pb-0 md:flex-row md:items-baseline md:gap-6"
            >
              <div className="w-32 shrink-0">
                <div className="text-meta font-mono text-accent-fg">
                  text-{t.name}
                </div>
                <div className="text-caption text-text-muted">
                  {t.size} · w{t.weight}
                </div>
              </div>
              <div
                className={`flex-1 text-text-primary`}
                style={{
                  fontSize: t.size,
                  fontWeight: t.weight,
                  letterSpacing: `${t.ls}px`,
                  textTransform: t.name === "caption" ? "uppercase" : undefined,
                  lineHeight: 1.3,
                }}
              >
                {t.sample}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* SECTION: Radius */}
      <Section
        number="04"
        title="Radius"
        sub="base = 0.875rem (14px). 시안의 카드 16~22px 평균에 맞춤."
      >
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {RADII.map((r) => (
            <div key={r.name} className="text-center">
              <div
                className="mx-auto mb-2 h-16 w-16 border border-divider bg-accent-bg-soft"
                style={{
                  borderRadius: `calc(0.875rem ${r.calc.replace("× ", "* ")})`,
                }}
              />
              <div className="text-meta font-mono">{r.name}</div>
              <div className="text-caption text-text-muted">{r.value}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* SECTION: Shadow */}
      <Section
        number="05"
        title="Shadow / Elevation"
        sub="강한 elevation은 CTA·결과 카드에만. 일반 카드는 border만."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {SHADOWS.map((s) => (
            <div
              key={s.name}
              className="flex h-28 flex-col items-center justify-center rounded-xl bg-surface-card"
              style={{ boxShadow: `var(--${s.token})` }}
            >
              <div className="text-body font-semibold">{s.name}</div>
              <div className="text-meta text-text-muted">{s.desc}</div>
              <div className="mt-1 text-caption font-mono text-accent-fg">
                --{s.token}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* SECTION: Animation */}
      <Section
        number="06"
        title="Animation"
        sub="3 keyframes + duration/easing 토큰. 모든 motion은 var(--ease-flow) 사용."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DemoBox
            title="heureumPulse"
            sub="실시간 dot · 1.4s infinite"
            tokenInfo="--duration-pulse 350ms"
          >
            <div
              className="h-4 w-4 rounded-full bg-accent-fg"
              style={{ animation: "heureumPulse 1.4s infinite" }}
            />
          </DemoBox>
          <DemoBox
            title="heureumResultPulse"
            sub="결과 카드 · 0.35s ease-out"
            tokenInfo="--duration-track 400ms"
          >
            <div
              className="rounded-lg bg-ink px-4 py-2 text-text-on-ink"
              style={{
                animation: "heureumResultPulse 0.35s ease-out infinite alternate",
              }}
            >
              결과
            </div>
          </DemoBox>
          <DemoBox
            title="heureumRowPulse"
            sub="행 배경 fade · 0.35s"
            tokenInfo="--ease-flow"
          >
            <div
              className="rounded-lg border border-divider px-4 py-2 text-text-primary"
              style={{
                animation: "heureumRowPulse 1.4s ease-out infinite",
              }}
            >
              row
            </div>
          </DemoBox>
        </div>
        <div className="mt-3 rounded-lg border border-divider bg-surface-card px-4 py-3 text-meta text-text-secondary">
          <span className="font-mono text-accent-fg">--ease-flow</span>:
          cubic-bezier(.2,.7,.3,1) — Track·결과 transition · 진행감
        </div>
      </Section>

      {/* SECTION: Buttons */}
      <Section
        number="07"
        title="Buttons (shadcn 토큰 자동 적용)"
        sub="컴포넌트 추가 시 새 variant 적용 권장. 현재는 shadcn 기본."
      >
        <div className="space-y-3 rounded-xl border border-divider bg-surface-card p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Button>비우러 가기</Button>
            <Button variant="secondary">수정해서</Button>
            <Button variant="outline">건너뛰기</Button>
            <Button variant="ghost">취소</Button>
            <Button variant="destructive">삭제</Button>
            <Button size="sm">작게</Button>
          </div>
          <div className="text-meta text-text-muted">
            primary = `--primary` (ink 검정) · secondary = `--secondary`
            (tang-soft) · ring focus = `--ring` (tang)
          </div>
        </div>
      </Section>

      {/* SECTION: Cards */}
      <Section
        number="08"
        title="Cards"
        sub="페이퍼 카드·잉크 카드·액센트 chip."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Paper card */}
          <div className="space-y-2 rounded-xl border border-divider bg-surface-card p-4">
            <div className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
              Paper Card
            </div>
            <div className="text-body font-semibold">표준 카드</div>
            <div className="text-meta text-text-muted">
              bg-surface-card · border-divider
            </div>
          </div>
          {/* Ink card */}
          <div
            className="space-y-2 rounded-xl bg-ink p-4 text-text-on-ink"
            style={{ boxShadow: "var(--shadow-strong)" }}
          >
            <div className="text-caption font-bold uppercase tracking-[0.9px] text-accent-fg">
              Ink Card
            </div>
            <div className="text-body font-semibold">결과 인디케이터·CTA</div>
            <div className="text-meta opacity-70">
              bg-ink · shadow-strong · 강조 카드
            </div>
          </div>
          {/* Accent chip */}
          <div className="space-y-2 rounded-xl bg-accent-bg-soft p-4">
            <div className="text-caption font-bold uppercase tracking-[0.9px] text-accent-fg">
              Accent Soft
            </div>
            <div className="text-body font-semibold text-text-primary">
              chip · highlight 배경
            </div>
            <div className="text-meta text-text-secondary">
              bg-accent-bg-soft
            </div>
          </div>
        </div>
      </Section>

      {/* SECTION: Chips */}
      <Section number="09" title="Chips · Pills" sub="실시간·tier·뱃지 등.">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-divider bg-surface-card p-5">
          <Chip variant="tang">한 입 크기</Chip>
          <Chip variant="tang-soft">시스템 추천</Chip>
          <Chip variant="moss">출근길</Chip>
          <Chip variant="moss-soft">고정</Chip>
          <Chip variant="ink">약 35분</Chip>
          <Chip variant="outline">건너뛰기</Chip>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-card px-2.5 py-1 text-caption font-bold uppercase tracking-[0.9px] text-accent-fg">
            <span
              className="h-1.5 w-1.5 rounded-full bg-accent-fg"
              style={{ animation: "heureumPulse 1.4s infinite" }}
            />
            실시간
          </span>
        </div>
      </Section>

      {/* SECTION: Track */}
      <Section
        number="10"
        title="Track — 지하철 트랙"
        sub="components/app/heureum/Track.tsx · items + current props. 0.4s var(--ease-flow) transition."
      >
        <div className="space-y-5 rounded-xl border border-divider bg-surface-card p-5">
          {[
            { label: "시작 전 (current=-1)", current: -1 },
            { label: "첫 정거장 (current=0)", current: 0 },
            { label: "두 번째 (current=1)", current: 1 },
            { label: "거의 끝 (current=2)", current: 2 },
            { label: "완료 (current=3)", current: 3 },
          ].map((s) => (
            <div key={s.label} className="space-y-2">
              <div className="text-meta text-text-muted">{s.label}</div>
              <Track items={3} current={s.current} height={16} />
            </div>
          ))}
        </div>
      </Section>

      {/* SECTION: SourceDot */}
      <Section
        number="11"
        title="SourceDot — favicon 하이브리드"
        sub="components/app/heureum/SourceDot.tsx · youtube 글리프 + Google favicon + tang fallback."
      >
        <div className="rounded-xl border border-divider bg-surface-card p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {[
              { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", note: "youtube" },
              { url: "https://brunch.co.kr/@imagineer/281", note: "brunch" },
              { url: "https://jojoldu.tistory.com/879", note: "tistory" },
              { url: "https://www.notion.so/", note: "notion" },
              { url: "https://github.com/", note: "github" },
              { url: "https://medium.com/", note: "medium" },
              { url: "https://theladylearner.com/", note: "fallback?" },
              { url: "invalid-url", note: "invalid → fallback" },
            ].map((s) => (
              <div key={s.url} className="flex flex-col items-center gap-1">
                <SourceDot url={s.url} size={32} />
                <span className="text-caption font-mono text-text-muted">
                  {s.note}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-1 text-meta text-text-secondary">
            <div>
              <strong className="text-text-primary">size prop</strong>: default
              22. KeepList = 26, Reading 헤더 = 20.
            </div>
            <div>
              <strong className="text-text-primary">실패 시</strong>: img
              onError → tang ↗ glyph. 항상 fallback 보장.
            </div>
          </div>
        </div>
      </Section>

      {/* SECTION: AutoTimePill */}
      <Section
        number="12"
        title="AutoTimePill — 자동 시간 pill"
        sub="components/app/heureum/AutoTimePill.tsx · 검정 pill · 부모 key={minutes} 변경 시 heureumResultPulse 재트리거."
      >
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-divider bg-surface-card p-5">
          {[15, 25, 35, 55].map((m) => (
            <div key={m} className="flex flex-col items-center gap-2">
              <AutoTimePill minutes={m} />
              <span className="text-caption font-mono text-text-muted">
                minutes={m}
              </span>
            </div>
          ))}
        </div>
      </Section>

      {/* SECTION: CarriageRow */}
      <Section
        number="13"
        title="CarriageRow — 큐 미리보기 카드"
        sub="components/app/heureum/CarriageRow.tsx · SourceDot + title + (source · 키핑 날짜) + 압축률(선택). v2에서 막대 시각화 제거 — 직관 약함."
      >
        <div className="space-y-3 rounded-xl border border-divider bg-surface-card p-5">
          {CARRIAGE_SAMPLES.map((s) => (
            <div key={s.label} className="space-y-1.5">
              <span className="block text-caption font-mono text-text-muted">
                {s.label}
              </span>
              <CarriageRow
                url="https://brunch.co.kr/@brunch/1"
                title="제품 전략 미팅 노트"
                source="글 · brunch.co.kr"
                keptAt={s.keptAt}
                compression={s.compression}
              />
            </div>
          ))}
        </div>
      </Section>

      {/* SECTION: Tier from Time */}
      <Section
        number="14"
        title="Tier from Time"
        sub="lib/utils/tier-from-time.ts · perCardSec → {label, blurb} + compression%. ResultIndicator에 사용."
      >
        <div className="overflow-hidden rounded-xl border border-divider bg-surface-card">
          <table className="w-full text-meta">
            <thead className="bg-surface-soft text-left">
              <tr>
                <th className="px-3 py-2 font-semibold">perCardSec</th>
                <th className="px-3 py-2 font-semibold">Tier label</th>
                <th className="px-3 py-2 font-semibold">Blurb</th>
                <th className="px-3 py-2 text-right font-semibold">
                  Compression%
                </th>
              </tr>
            </thead>
            <tbody>
              {[540, 360, 240, 120, 60].map((sec) => {
                const tier = tierFromTime(sec);
                const pct = Math.round(compressionFromTime(sec) * 100);
                return (
                  <tr key={sec} className="border-t border-divider">
                    <td
                      className="px-3 py-2 font-mono text-text-muted"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {sec}s ({(sec / 60).toFixed(1)}분)
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex rounded-full bg-accent-bg-soft px-2.5 py-0.5 text-caption font-bold text-accent-fg">
                        {tier.label}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-text-secondary">
                      {tier.blurb}
                    </td>
                    <td
                      className="px-3 py-2 text-right font-bold text-accent-fg"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {pct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      {/* SECTION: Next */}
      <Section
        number="15"
        title="Coming Next"
        sub="다음 작업에서 이 페이지에 추가될 컴포넌트."
      >
        <ul className="space-y-1.5 rounded-xl border border-divider bg-surface-card p-5 text-body text-text-secondary">
          <li>• TL;DR / 핵심 ①②③ / 인용 박스 (리딩 — markdown prose 자동 적용) — Task #10 (prompt 가이드 분기)</li>
        </ul>
      </Section>

      <footer className="mt-12 border-t border-divider pt-5 text-meta text-text-muted">
        Heureum Design System · 출처 claude.ai/design 핸드오프 번들 v3 ·{" "}
        <span className="font-mono">docs/02-design/styles/heureum.design-anchor.md</span>
      </footer>
    </main>
  );
}

// ─────────────────────────────────────────────
// Building blocks
// ─────────────────────────────────────────────

function Section({
  number,
  title,
  sub,
  children,
}: {
  number: string;
  title: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <div className="mb-3">
        <div className="text-caption font-bold uppercase tracking-[0.9px] text-accent-fg">
          {number}
        </div>
        <h2 className="text-headline font-bold tracking-tight">{title}</h2>
        {sub ? (
          <p className="mt-1 text-meta text-text-muted">{sub}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function DemoBox({
  title,
  sub,
  tokenInfo,
  children,
}: {
  title: string;
  sub: string;
  tokenInfo: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-divider bg-surface-card px-4 py-6">
      <div className="flex h-12 items-center">{children}</div>
      <div className="text-body font-semibold">{title}</div>
      <div className="text-meta text-text-muted">{sub}</div>
      <div className="text-caption font-mono text-accent-fg">{tokenInfo}</div>
    </div>
  );
}

function Chip({
  variant,
  children,
}: {
  variant: "tang" | "tang-soft" | "moss" | "moss-soft" | "ink" | "outline";
  children: React.ReactNode;
}) {
  const styles: Record<typeof variant, string> = {
    tang: "bg-tang text-text-on-accent",
    "tang-soft": "bg-tang-soft text-accent-fg",
    moss: "bg-moss text-paper",
    "moss-soft": "bg-moss-soft text-moss",
    ink: "bg-ink text-text-on-ink",
    outline: "border border-divider text-text-secondary",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-caption font-bold uppercase tracking-[0.4px] ${styles[variant]}`}
    >
      {children}
    </span>
  );
}
