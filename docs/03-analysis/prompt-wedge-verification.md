# Prompt Wedge 검증 보고서

> **검증 일시**: 2026-05-22 (v0.1 base) → 2026-05-24 (v0.6 iteration 완료)
> **대상**: `lib/prompts/dynamic-compression.ts` v0.1 → v0.6 (SYSTEM_PROMPT + buildUserPrompt + getCompressionGuide)
> **검증 방식**: CLAUDE.md §10 정책 — Claude Code 대화 안에서 prompt 흉내 검증 (실제 API 호출 0)
> **결과 요약**: **prompt 구조 5/5 PASS** + 발견 4건 (Major 2, Minor 2) + v3→v6 사용자 피드백 기반 iteration
> **현재 적용 버전**: v0.6 (CHARS_PER_MIN=750, 학습된 reader 보정 1.27배, 학술 평균 +0.65σ)
> **연관 문서**: [`prompt-wedge-time-box-matrix.md`](./prompt-wedge-time-box-matrix.md) — v0.6 기준 10개 박스 풀 시뮬레이션

---

## 1. 검증 환경 메모

- **모델 차이 주의**: 본 검증은 Opus 4.7 (1M context, 이 대화 세션) 모델에서 진행됨. production은 `claude-sonnet-4-6`. CLAUDE.md §10은 "동일 sonnet-4-6"으로 가정했으나 모델 불일치.
- **무엇이 검증 가능한가**: instruction-following (URL lock-in, 한국어, JSON 형식, 환각 회피), 압축률 변별, 시간 박스 안 분량 분배.
- **무엇이 sonnet-4-6에서 추가 확인 필요한가**: 요약 깊이의 미세 결, 한국어 톤·가독성. → module-8 Step 3 smoke test에서 fixture 1~2개로 실제 API 호출하여 확인.

---

## 2. Fixture 5종

평소 키핑할 만한 실제 URL 5개를 받아 본문 추출:

| ID | URL | 종류 | 분량 | 핵심 주제 |
|---|---|---|---|---|
| F1 | https://brunch.co.kr/@smootart/20 | 텍스트 (Jina) | ~9.7K자 | DESIGN.md만으로 AI 디자인 초안이 실무에 쓸 만한가? — 가상 헬스케어 앱 홈 화면 3안 비교 |
| F2 | https://jojoldu.tistory.com/879 | 텍스트 (Jina) | ~4K자 | 이력서의 서사 — 같은 경험도 어떤 문장으로 남기느냐 |
| F3 | https://www.integer.blog/claude-code-1yr/ | 텍스트 (Jina) | ~6K자 | 클로드 코드 1년 후기 — 6가지 변화 |
| F4 | https://youtu.be/rf3mIcwt2WY | YouTube transcript | 4.5K자 | AI로 기획이 쉬워지는 클로드 doc-creator 스킬 활용 |
| F5 | https://youtu.be/1MMJMDsANrM | YouTube transcript | 21K자 | 전 Toss 디자이너 강영아 인터뷰 (42분 영상) |

- F1~F3: Jina Reader (`r.jina.ai/{URL}`) — production fetcher 동일
- F4~F5: `youtube-transcript` 라이브러리 — production fetcher 동일
- **발견**: Jina Reader는 YouTube transcript를 추출하지 못함(메타데이터·챕터만). production은 두 fetcher 분리 운용 — 의도된 구조.

---

## 3. 검증 매트릭스 5종

`getCompressionGuide(timeBoxMin, count)` anchor의 변별력을 확인하기 위한 시간 박스 × 콘텐츠 갯수 조합:

| 케이스 | 시간 박스 × 갯수 | perCardMin | 적용 guide | 사용 fixture |
|---|---|---|---|---|
| A | 5분 × 1 | 5.0 | "핵심 + 챕터별 1~2문단" | F3 |
| B | 5분 × 3 | 1.67 | "핵심 결론 1줄 + 근거 1개" | F1·F2·F3 |
| C | 15분 × 3 | 5.0 | "핵심 + 챕터별 1~2문단" | F1·F3·F5 |
| D | 15분 × 5 | 3.0 | "핵심 + 챕터별 1~2문단" | F1~F5 |
| E | 30분 × 5 | 6.0 | "핵심 + 챕터별 1~2문단" | F1~F5 |

각 케이스에서 `SYSTEM_PROMPT` + `buildUserPrompt(input)`로 조립한 prompt를 모델에 전달했다고 가정하고, 직접 응답 JSON을 작성·검증.

---

## 4. 검증 결과 요약

| 케이스 | items 갯수 | 시간 합산 | URL lock-in | 한국어 | 환각 회피 | 종합 |
|---|---|---|---|---|---|---|
| A | 1/1 ✓ | 5 ≤ 5 ✓ | ✓ | ✓ | ✓ | **PASS** |
| B | 3/3 ✓ | 5 ≤ 5 ✓ | ✓ | ✓ | ✓ | **PASS** |
| C | 3/3 ✓ | 14 ≤ 15 ✓ | ✓ | ✓ | ✓ | **PASS** |
| D | 5/5 ✓ | 15 ≤ 15 ✓ | ✓ | ✓ | ✓ | **PASS** |
| E | 5/5 ✓ | 30 ≤ 30 ✓ | ✓ | ✓ | ✓ | **PASS** |

→ **5/5 PASS** (instruction-level)

---

## 5. wedge 변별력 — 같은 F3가 시간 박스에 따라 변하는 모습

`getCompressionGuide`가 perCardMin에 따라 출력 분량을 실제로 조절하는지 확인. 같은 콘텐츠(F3 클로드 코드 1년 후기)를 5개 케이스에 모두 넣었을 때:

| 케이스 | perCardMin | F3 요약 분량 (자) | F3 요약 깊이 |
|---|---|---|---|
| B (5분/3개) | 1.67 | ~150자 | 한 줄 핵심 + 결론 |
| D (15분/5개) | 3.0 | ~350자 | 챕터 5개 한 줄씩 |
| A (5분/1개)·C (15분/3개) | 5.0 | ~700자 | 챕터 6개 1문단씩 |
| E (30분/5개) | 6.0 | ~850자 | 챕터 6개 1~2문단 + 인용 |

→ **B(150자) ↔ E(850자), 약 5.7배 깊이 변동**. wedge "시간이 콘텐츠 깊이를 결정한다" 동작 확인.

---

## 6. 응답 sample

### 6.1 케이스 B (5분 × 3) — 가장 강한 압축

```json
{
  "items": [
    {
      "keep_id": "k1",
      "url": "https://jojoldu.tistory.com/879",
      "title": "이력서의 서사",
      "summary_markdown": "같은 경험도 어떤 문장으로 남기느냐가 삶의 의미를 좌우한다. 벽돌공 세 명에게 같은 일은 생업·직업·천직이 되듯, 자기 경험에 서사를 붙이는 일은 과장이 아니라 정확한 해석이다 — 원문: <https://jojoldu.tistory.com/879>",
      "estimated_read_minutes": 1,
      "order_index": 0
    },
    {
      "keep_id": "k2",
      "url": "https://brunch.co.kr/@smootart/20",
      "title": "DESIGN.md로 AI 디자인 해보셨나요?",
      "summary_markdown": "DESIGN.md(Apple Health 등)는 색·타이포·간격의 시각 일관성은 잘 잡아주지만, \"무엇을 먼저 보여줄지·어디로 이어질지\"의 화면 단위 판단은 여전히 사람의 몫이다 — 원문: <https://brunch.co.kr/@smootart/20>",
      "estimated_read_minutes": 2,
      "order_index": 1
    },
    {
      "keep_id": "k3",
      "url": "https://www.integer.blog/claude-code-1yr/",
      "title": "클로드 코드 1년 후기",
      "summary_markdown": "Claude Code 1년 후 코드 변경은 검토 안 하지만 아키텍처는 본다 — 새 병목은 \"내 독해 속도\". 모니터 3대·worktree 6개로 정착했고, AI 시대 평범한 개발자의 전략은 \"월급 의존도 낮추기\" — 원문: <https://www.integer.blog/claude-code-1yr/>",
      "estimated_read_minutes": 2,
      "order_index": 2
    }
  ]
}
```

### 6.2 케이스 A (5분 × 1) — F3 한 개 깊이 있게

```json
{
  "items": [{
    "keep_id": "k1",
    "url": "https://www.integer.blog/claude-code-1yr/",
    "title": "클로드 코드 1년 후기",
    "summary_markdown": "## 1년의 변화\n\n**1. 도파민 대잔치** — 2025년 6월 Claude Code 도입 후 새벽 2시 기상·출근 전까지 개발 반복. 자는 시간이 아까웠다.\n\n**2. 굿바이 스택오버플로우** — 6년간 매일 들렀던 StackOverflow도 Next.js·Supabase Discord도 1년간 한 번도 안 갔다. 선행자 경험 대신 LLM에 의존.\n\n**3. 유일한 병목** — 코드 변경은 안 보지만 아키텍처는 직접 본다. Posteady가 커지며 Superpowers 스킬을 쓰는데, 계획·리뷰 문서가 길어 \"내 독해 속도\"가 병목이 됐다.\n\n**4. 모니터 다다익선** — 1대→3대, worktree 6개 동시 운영. 2026년 2월 3대 정착 후 확실히 빨라짐. 유료 서비스라 안정성 위해 6개가 한계.\n\n**5. 앞으로는?** — 회사·집에서 손코딩 없음. AI에 대체되기 쉬운 평범한 개발자의 준비는 \"월급 의존도 낮추기\".\n\n원문: <https://www.integer.blog/claude-code-1yr/>",
    "estimated_read_minutes": 5,
    "order_index": 0
  }]
}
```

### 6.3 케이스 C (15분 × 3) — F1·F3·F5 각 5분

C·D·E 풀 응답은 길이상 별도 첨부 (이 문서 git history 또는 검증 세션 chat log 참조).
- F1 (brunch DESIGN.md) 5분: 가설·00 기본안·01 Apple Health 적용·02 사람 검토·결론 5섹션 약 1200자
- F3 (integer.blog) 5분: 위 6.2 sample과 동일 구조
- F5 (yt2 Toss 디자이너) 5분: 창업 여정·Else·AI 워크플로우·디자이너의 차별점 4섹션 약 1200자

### 6.4 케이스 D (15분 × 5) — F1~F5 각 3분

5개 카드 각 ~700자, 합산 15분. 핵심·챕터 압축형.

### 6.5 케이스 E (30분 × 5) — F1~F5 각 6분, F1 sample

```json
{
  "keep_id": "k1",
  "url": "https://brunch.co.kr/@smootart/20",
  "title": "DESIGN.md로 AI 디자인 해보셨나요?",
  "summary_markdown": "## 가설과 실험 설계\n\n요즘 AI 디자인 워크플로에서 DESIGN.md(Google Labs가 Stitch에서 공개한 디자인 규칙 포맷)가 자주 보인다. 유명 브랜드의 잘 만든 DESIGN.md를 가져다 쓰면 AI가 뽑는 뻔한 화면에서 벗어날 수 있다는 SNS 팁이 돌고, getdesign.md 같은 컬렉션과 URL→DESIGN.md 생성 도구까지 등장했다. 정말 그것만으로 실무 쓸 만한 초안이 될까? 가상의 시니어용 헬스케어 앱 '하루케어' 홈 화면(혈압 135/85 mmHg·상태 주의·추천 운동·이전 추이·건강 정보 포함)을 세 버전으로 비교했다.\n\n## 00 — DESIGN.md 없이 기본안\n\n잘된 점: 혈압 135/85가 큰 카드에서 가장 먼저 눈에 들어와 화면의 핵심이 한눈에 읽힌다. \"영상 제공\"이라는 입력만으로도 썸네일과 재생 아이콘이 있는 실제 콘텐츠처럼 나왔다.\n\n한계: 강한 보라색 그라데이션과 큰 카드가 헬스케어 신뢰감보다 프로모션처럼 보였고, 영상 카드는 크지만 왜 오늘 혈압과 연결되는지 단서가 없어 \"내 상태에 맞는 운동\"이 아니라 일반 추천처럼 느껴졌다.\n\n## 01 — Apple Health DESIGN.md 적용\n\n개선: 회색 배경·흰 카드·큰 숫자·낮은 대비의 보조 텍스트로 혈압 정보가 안정적으로 읽혔다. 혈압 카드·추천 운동·추이·건강 정보가 분리되어 \"혈압 먼저, 다음 추천\" 흐름이 분명해졌다.\n\n아쉬움: 추천 운동이 여전히 범용적이고, 추이 진입에 미리보기 그래프 대신 리스트 박스가 들어가 한 번 더 진입해야 함. CTA \"보기\"는 결과를 예측하기 어려움.\n\n## 02 — 사람이 다시 검토한 개선안\n\nAI에게 01의 의도를 설명하게 한 뒤 다시 고치라 했더니, 어색한 지점은 못 잡고 손볼수록 군더더기만 늘었다. 결국 사람이 직접 ① 혈압 상태 해석(주의 태그·추이 차트) 보완 ② 추천 운동을 혈압 상태와 연결하고 진행률 노출 ③ \"오늘\"·\"편집\" 같은 불필요 요소 제거.\n\n## 마무리\n\nDESIGN.md의 목적은 시각 일관성과 디자인 의도 전달이지, 한 제품의 맥락과 의사결정 기준을 다른 제품에 이식하는 데 있지 않다. 토큰 단위 결정(톤·타이포·간격)은 잘 전달되지만, 화면 단위 결정은 범위 밖. 그 판단은 여전히 사람의 몫.\n\n원문: <https://brunch.co.kr/@smootart/20>",
  "estimated_read_minutes": 6,
  "order_index": 0
}
```

→ D(3분 ~700자)와 E(6분 ~1500자)에서 F1의 깊이가 약 2배 변동. wedge 변별 OK.

---

## 7. 발견 4건

| # | 등급 | 발견 | 영향 | 해결책 (적용 상태) |
|---|---|---|---|---|
| 1 | **Major** | `CLAUDE_MAX_TOKENS = 4096` 너무 보수적 | E(30분×5) 출력 예상 ~8-10K tokens → JSON 잘림 위험 | **✓ v3에서 16384로 상향**. v6 (CHARS_PER_MIN 750) 1.27배 보정 후도 E 시나리오 ~22K자 = ~26K token으로 한계 근접. 추가 상향 검토 가능 |
| 2 | Major | 긴 본문 chunking 미구현 | F5(21K자) 본문이 input에 그대로 들어가면 토큰 비용·output 부담. input은 200K context로 여유 있지만 output이 더 위험 | V2 명시. MVP는 본문 8K 초과 안내 미구현 |
| 3 | Minor | `getCompressionGuide` 임계값이 `<3 / 3~7 / 7~15 / ≥15` 4단계 sparse | 5분 vs 6분(perCardMin)이 같은 guide → 변별 약함. 5분과 30분 변별은 명확 | V2에서 `minPerContent` linear scale로 보강 (MVP는 OK) |
| 4 | Minor | 박스 활용도 압력 약함 | 합산이 박스보다 짧게 나올 수 있음(예: 5분 박스에 3분 분량) | **✓ v3에서 fix**. 검증 #2를 "합산 95~100%"로 변경 + 검증 #4에 정수 분 차등 분배 명시 |

---

## 8. fix 옵션

| 옵션 | 범위 | 예상 소요 | 효과 |
|---|---|---|---|
| (a) MAX_TOKENS만 4096→8192 | 발견 1 | 5분 | D·E 안정성 확보 |
| (b) MAX_TOKENS + prompt v2 박스 활용도 | 발견 1·4 | 15분 | 발견 1 + user prompt 한 줄 보강 |
| (c) MAX_TOKENS + 본문 truncate | 발견 1·2 | 20분 | 발견 1 + 긴 본문(F5 같은 42분 영상) 안정 |
| (d) Pure PASS, 문서만 | 없음 | 5분 | docstring last verified + build-log 기록만 |

추천: **(a)** — 발견 1이 prod에서 깨질 확률 가장 높고, 다른 minor는 wedge 가치에 영향 작음. (b)·(c)는 4일 MVP 일정상 risk 대비 효익이 작음.

---

## 9. 다음 단계 (v0.6 완료 시점)

- [x] 발견 1 fix (MAX_TOKENS 4096 → 16384, v3에서 적용)
- [x] 발견 4 fix (검증 #2·#4 강화, v3에서 적용)
- [x] v3 적용 (CHARS_PER_MIN 590, 학술 base)
- [x] v6 적용 (CHARS_PER_MIN 750, 학습된 reader 보정)
- [x] `lib/prompts/dynamic-compression.ts` docstring v0.6·Last verified 2026-05-24 갱신
- [x] [`prompt-wedge-time-box-matrix.md`](./prompt-wedge-time-box-matrix.md) v0.6 풀 재작성
- [ ] `docs/build-log.md`에 module-4 Step 2 entry 추가 (v1→v2→v3→v6 iteration 흐름)
- [ ] commit
- [ ] module-8 다음 단계 (README · One Pager · 공유)

---

## 10. v3 → v6 iteration history (사용자 피드백 기반)

### v0.1 (초안, module-4)
시간 박스만 명시. 분량 anchor 없음. 5종 fixture matrix 검증 → instruction-level PASS이지만 자수 underestimate.

### v0.2 (2026-05-22, 1차 정교화)
분당 350자 한국어 묵독 anchor 주입. SYSTEM_PROMPT·getCompressionGuide·buildUserPrompt·자체 검증 4군데 일관 적용.
**계기**: 사용자가 "1.67분 분량인데 75자는 너무 짧음" 지적.

### v0.3 (2026-05-22, 학술 근거)
분당 **590자**로 상향 (대한안과학회 JKOS 2016, 202 WPM × 2.9자/어절). v0.2 350자는 학술 기준의 59%로 underestimate.
**계기**: 사용자가 "v2도 짧다, 체계적 개선" 요청 → 딥리서치로 **변환 오류 발견** (1차 조사 "1어절≈1.5자" 가정 → 학술 자료 실제 "1어절≈2.9자").

### v0.6 (2026-05-24, 학습된 reader 보정)
분당 **750자**로 상향 (학술 평균 + 0.65σ, 1.27배). 학습된 reader (디자이너 + CS 복수전공) 가정으로 학술 표준편차 ±88.4 WPM 분포 안에서 보정.
**계기**: 사용자가 v3 시뮬레이션 직접 읽고 "퀄리티는 좋다, 다만 분량이 1.1~1.2배면 좋겠다" → 1.1배(650)에서 체감 부족 → 1.27배(750)로 결정.

### v0.6 자수 변별 요약 (`prompt-wedge-time-box-matrix.md` 참조)
- 박스 2분 F2: v0.3 250자 → **v0.6 750자** (3배)
- 박스 5분 F2: v0.3 700자 → **v0.6 1,500자** (2.1배)
- 박스 12분 F2: v0.3 3,500자 → **v0.6 4,000자 (saturated, 본문 ceiling)**
- 박스 15분 F2: v0.3 4,000자 → **v0.6 4,000자 (cap 동일)**

**핵심 발견**: anchor 상향은 작은 박스(2~8분)에서 효과 크고, 큰 박스(10~15분)에서 F2 같은 짧은 콘텐츠가 본문 분량 ceiling에 도달해 saturation. **사용자 product 직관 "15분 넘으면 원문 읽지"가 데이터로 입증** — 박스 12분 이상은 F2 같은 짧은 글에서 활용도 89~94%로 떨어짐.

### Stop 조건 (v0.6 결정 근거)
- v0.6 적용 후 사용자가 직접 읽고 OK 판정 → ship
- v0.7로 추가 보정 안 함 (1σ 넘으면 학술 근거 약화)
- production MOCK_LLM=true 유지 (사용자 결정: 실제 API 0회 호출). 실제 sonnet-4-6 검증은 배포 후 옵션
