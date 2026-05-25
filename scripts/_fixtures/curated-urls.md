# Fixture — 9 카테고리 큐레이션 시연 URL

> 리뷰어 시연·source 호환성 측정·골든패스 재현 겸용.
> 시안에서 가장 자주 키핑되는 도메인 분포 반영.

## 사용처
1. **리뷰어 시연**: 시연 계정 큐에 미리 채워두기. 5분 골든패스 재현용.
2. **소스 호환성 측정 (영역 A)**: 9개 paste 후 `/api/curate` 응답의 `failed_count`/`failed_urls` 측정 → `docs/03-analysis/source-compatibility.md` 채움.
3. **회귀 검증**: 코드 수정 후 같은 9개로 회귀 테스트.

## URL Set

| # | 카테고리 | URL 예시 | 예상 og:title | 예상 Jina | 비고 |
|---|---|---|---|---|---|
| 1 | Brunch | https://brunch.co.kr/@imagineer/281 | ✅ "11화 외국에서 면접 볼 때..." | ✅ | facebookexternalhit UA 회피 |
| 2 | Tistory | https://jojoldu.tistory.com/879 | ✅ "이력서의 서사" | ✅ | 가장 안정 |
| 3 | Notion 공개 | https://www.notion.so/blog/the-next-chapter | ⚠ favicon만 fetch 가능 | ✅ | 공개 페이지 한정 |
| 4 | Medium | https://medium.com/@anthonyalaribe/the-mens-rights-movement-and-the-fight-against-misogyny-c4823f8d39e0 | ✅ | ⚠ paywall 가능 | 무료 글만 OK |
| 5 | YouTube | https://www.youtube.com/watch?v=dQw4w9WgXcQ | ✅ oEmbed | ⚠ 자막 있을 때만 | youtube-transcript 의존 |
| 6 | 일반 뉴스 (네이버) | https://n.news.naver.com/article/008/0005243823 | ✅ | ✅ | 안정 |
| 7 | GitHub README | https://github.com/anthropics/anthropic-sdk-typescript | ⚠ 일반 메타 | ✅ markdown 변환 | |
| 8 | velog | https://velog.io/@kyusung/eslint-config-recommend | ✅ | ✅ | 개발 블로그 |
| 9 | 쿠팡 (비호환 의도) | https://www.coupang.com/np/products/123456 | ⚠ JS 렌더링 | ❌ Jina reject 가능 | **failed_urls 통보 검증용** |

## 시연 골든패스

1. **시연 계정 로그인** (`demo-account.md` 참조)
2. `/keep` 진입 → 9개 URL 모두 paste (이미 채워져 있어야 함 — 리뷰어은 그대로 사용)
3. `/curate` 진입 → 시간 30분 / 콘텐츠 5개 → "비우러 가기 →"
4. `/reader/[id]` → mm:ss 카운트다운 + prose-heureum 스타일 확인
5. 모든 카드 비우기 → ReaderEndScreen "후련하죠?" hero + 큐 변화 박스

**예상 시간**: 5분 (LLM 응답 평균 30~60초 포함)
