// 닉네임 ↔ dummy email 매핑 (option α).
// Design Ref: §4 — 사용자에게는 닉네임만 노출, Supabase에는 dummy email로 처리.

const NICKNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

/**
 * 닉네임 유효성 검사.
 * 영문·숫자·언더스코어 3~20자 (`@`·공백 금지 — Supabase email 형식 충돌 방지).
 */
export function validateNickname(nickname: string): { ok: true } | { ok: false; reason: string } {
  if (!nickname) return { ok: false, reason: "닉네임을 입력하세요." };
  if (!NICKNAME_PATTERN.test(nickname)) {
    return {
      ok: false,
      reason: "닉네임은 영문·숫자·언더스코어(_) 3~20자만 가능합니다.",
    };
  }
  return { ok: true };
}

/**
 * 닉네임 → dummy email 변환.
 * 모든 호출자가 이 함수만 사용하여 일관성 유지.
 */
export function nicknameToEmail(nickname: string): string {
  return `${nickname.toLowerCase()}@app.local`;
}

/**
 * dummy email → 닉네임 추출 (UI 표시용).
 */
export function emailToNickname(email: string): string {
  return email.replace(/@app\.local$/, "");
}
