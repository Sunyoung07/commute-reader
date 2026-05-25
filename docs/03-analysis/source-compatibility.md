# Source 호환성 실측 (영역 A)

> 9 카테고리 URL fixture로 `/api/curate` 실측 → 본문 추출 성공률 + 사용자 통보 동선 검증.
> Fixture: `scripts/_fixtures/curated-urls.md`

## 측정 방법

1. 시연 계정으로 9개 URL 큐에 추가
2. `/curate`에서 시간 30분 + 콘텐츠 9개로 큐레이션 실행
3. 응답의 `failed_count`·`failed_urls` 확인
4. CurateForm toast가 실패 host 명시하는지 확인 (v1.11에서 추가)
5. `/reader/[id]` 진입 시 성공한 N개만 카드 표시 확인

## 결과 (👤 채움)

| # | 카테고리 | URL | og:title | Jina/transcript | curate 통과 | toast 알림 | 비고 |
|---|---|---|---|---|---|---|---|
| 1 | Brunch | brunch.co.kr/@imagineer/281 | __ | __ | __ | __ | __ |
| 2 | Tistory | jojoldu.tistory.com/879 | __ | __ | __ | __ | __ |
| 3 | Notion 공개 | notion.so/blog/the-next-chapter | __ | __ | __ | __ | __ |
| 4 | Medium | medium.com/@.../... | __ | __ | __ | __ | paywall 여부 |
| 5 | YouTube | youtube.com/watch?v=... | __ | __ | __ | __ | 자막 유무 |
| 6 | 일반 뉴스 (네이버) | n.news.naver.com/... | __ | __ | __ | __ | __ |
| 7 | GitHub README | github.com/.../.../ | __ | __ | __ | __ | __ |
| 8 | velog | velog.io/@.../... | __ | __ | __ | __ | __ |
| 9 | 쿠팡 (비호환 의도) | coupang.com/... | __ | __ | __ | __ | failed_urls 통보 확인 |

## 발견된 갭 / V2 메모 (👤 채움)

- (실측 후 채우기)

## Closed Loop

- 호환률 X/9 (% Y)
- 실패 시 사용자 통보 동선 OK?: Y/N (toast 메시지 캡처)
- README나 시연 안내에 "쿠팡·동영상 사이트 비호환" 명시 필요 여부
