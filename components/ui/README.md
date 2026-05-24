# UI Components — Heureum Design System 사용 가이드

> 이 폴더는 **shadcn/ui** CLI로 복사된 컴포넌트와 우리 디자인 시스템(`components/app/heureum/`)의 base.
> 새 컴포넌트 추가 / 기존 컴포넌트 수정 시 아래 규칙을 따르세요.

---

## 🎨 토큰 사용 우선순위

```
1순위: semantic token  (--color-text-primary, --color-accent-fg 등)
2순위: shadcn token    (--background, --foreground, --primary 등 — 이미 semantic으로 매핑됨)
3순위: primitive token (--ink, --tang 등 — semantic으로 표현 불가할 때만)
❌ 금지: inline hex (#FF5A1F 같은 raw 값을 컴포넌트에 직접 박지 마세요)
```

**왜?** 토큰 한 곳만 바꿔도 전체 일관 변경. 인라인 hex가 박히면 톤 조정 시 grep으로 모든 곳을 찾아야 함.

---

## 🧩 자주 쓰는 패턴

### 배경·텍스트
```tsx
<div className="bg-surface-base text-text-primary">     {/* 페이지 */}
<div className="bg-surface-card text-text-primary">     {/* 카드 */}
<p className="text-text-secondary">                     {/* 보조 */}
<p className="text-text-muted">                         {/* caption */}
```

### 액센트 (탠저린)
```tsx
<button className="bg-accent-bg text-text-on-accent">   {/* 메인 액센트 CTA */}
<span className="text-accent-fg">                       {/* 강조 텍스트·아이콘 */}
<div className="bg-accent-bg-soft text-accent-fg">      {/* chip·highlight */}
```

### Typography
```tsx
<h1 className="text-display font-bold tracking-tight">  {/* 25px 페이지 헤드 */}
<h2 className="text-headline font-bold">                {/* 23px 카드 헤더 */}
<p className="text-lead font-semibold">                 {/* 17px TL;DR */}
<p className="text-body">                               {/* 15px 본문 */}
<span className="text-meta">                            {/* 12px 보조 */}
<span className="text-caption uppercase tracking-wider"> {/* 10px caption */}
```

### Shadow
```tsx
<button style={{ boxShadow: 'var(--shadow-strong)' }}>  {/* CTA·결과 카드 */}
<div style={{ boxShadow: 'var(--shadow-medium)' }}>     {/* 보조 강조 */}
```
> Tailwind에 `shadow-strong` arbitrary class 만들기 어려운 경우 `style` 사용 OK.

### Animation
```tsx
<div style={{ animation: 'heureumPulse 1.4s infinite' }}>          {/* 실시간 dot */}
<div style={{ animation: 'heureumResultPulse 0.35s ease-out' }}>   {/* 결과 펄스 */}
<div style={{ transition: 'all 0.4s var(--ease-flow)' }}>          {/* Track 진행 */}
```

---

## 📁 컴포넌트 위치 규칙

| 폴더 | 무엇 | 예 |
|---|---|---|
| `components/ui/` | shadcn 원본 (atomic) | `button.tsx`, `input.tsx`, `dialog.tsx` |
| `components/app/heureum/` | 도메인 무관 Heureum 전용 | `Track.tsx`, `SourceDot.tsx`, `CarriageRow.tsx` |
| `components/app/{도메인}/` | 도메인 컴포넌트 | `KeepList.tsx`, `CurateForm.tsx`, `ReaderProgress.tsx` |

**판단 기준**:
- "이 컴포넌트가 다른 도메인에서도 쓰일까?" → ⭕ → `heureum/`
- "이 컴포넌트가 한 화면·도메인에 종속?" → ⭕ → `app/{도메인}/`
- "shadcn 원본 그대로?" → `ui/`

---

## 🔍 디벨롭 워크플로

1. 새 컴포넌트 만들기 전에 **`/styles` 페이지** 한 번 보세요. 비슷한 컴포넌트가 이미 있는지.
2. 토큰만 사용해서 컴포넌트 작성.
3. 만든 후 `/styles` 페이지에 추가 (검증·인수인계용).
4. 톤 조정은 `app/globals.css` 토큰 한 곳에서만. 컴포넌트 코드 손대지 X.

---

## ⛔ Anti-patterns

```tsx
// ❌ 인라인 hex
<div style={{ background: '#FF5A1F' }}>

// ❌ Tailwind에서 임의 색
<div className="bg-[#FF5A1F]">

// ❌ shadcn token 우회
<div style={{ background: '#1a1816' }}>  /* var(--ink) 또는 bg-text-primary */

// ⭕ semantic token
<div className="bg-accent-bg text-text-on-accent">
```

---

## 📚 더 보기

- **시각 카탈로그**: `/styles` (개발 서버에서)
- **디자인 결정 anchor**: `docs/02-design/styles/heureum.design-anchor.md`
- **시안 핸드오프**: `/tmp/design/test/` (임시)
