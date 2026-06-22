# Commute Reader Keep — Chrome Extension

현재 탭 URL을 commute reader 큐에 한 번에 추가하는 Chrome 확장 (Manifest V3).

웹 앱: <https://commute-reader-q.vercel.app>

## 설치 (개발자 모드 unpacked)

> Chrome Web Store 게재가 아니라서 개발자 모드로 직접 설치합니다. 1분 안 완료.

1. **Chrome → 주소창에 `chrome://extensions` 입력 → Enter**
2. 우상단 **"개발자 모드"** ON
3. 좌상단 **"압축 해제된 확장 프로그램 로드"** 클릭
4. `extension/` 폴더 선택 (이 README가 있는 폴더)
5. 확장 목록에 "Commute Reader Keep" 추가 확인
6. 우상단 확장 아이콘 (퍼즐 모양) 클릭 → "Commute Reader Keep" 핀(📌) 고정

## 사용

1. **웹 앱에 먼저 로그인** (<https://commute-reader-q.vercel.app/signin>)
   - 확장은 웹 앱 쿠키를 통해 인증 — 같은 브라우저에서 로그인된 상태여야 함
2. 키핑하고 싶은 페이지 진입
3. 우상단 확장 아이콘 클릭 → "Keep에 추가" 클릭
4. 토스트 메시지로 결과 확인:
   - ✅ 추가됨 / ⚠️ 곧 한도(15) / 🔵 이미 큐에 있음 / 🔴 큐 가득참 등

## 권한

| 권한 | 사용처 |
|---|---|
| `activeTab` | 현재 탭의 URL·제목 읽기 |
| `storage` | (V2 토큰 기반 인증 대비) — 현재는 쿠키만 사용 |
| `host_permissions: https://commute-reader-q.vercel.app/*` | 웹 앱 API 호출 |

## 트러블슈팅

| 증상 | 원인 / 해결 |
|---|---|
| "로그인이 필요해요" | 웹 앱에 로그인 안 됐거나 세션 만료 → "웹 앱 열기" 클릭 후 로그인 |
| 모든 페이지에서 동작 X (브라우저 내부 페이지) | `chrome://`·`about:` 등은 키핑 불가 (의도) |
| 네트워크 오류 | 인터넷 연결 또는 Vercel 배포 상태 확인 |
| 추가됐는데 웹 앱에 안 보임 | `/keep` 페이지 새로고침 |

## 한계 (V1)

- **Chrome Web Store 게재 X** — 개발자 모드 unpacked만
- 토큰 기반 인증 미지원 — 웹 앱 쿠키만 사용 (incognito mode에서는 동작 X)
- 아이콘 없음 — Chrome 자동 default
- V2: 브라우저 share intent, 일괄 추가, 토큰 기반 인증 등
