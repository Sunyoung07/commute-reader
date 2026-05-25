// ISO datetime → 한국어 상대 시간 ("방금", "어제", "3일 전", "2주 전").
// 시안 HomeScreen의 age 표기 톤 참고.
// 분 단위 절단이라 SSR-CSR 차이 거의 없음 (안전 위해 suppressHydrationWarning 권장).

export function relativeTimeFromNow(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const diffMs = Date.now() - then;
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;

  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;

  const day = Math.floor(hr / 24);
  if (day === 1) return "어제";
  if (day < 7) return `${day}일 전`;

  const week = Math.floor(day / 7);
  if (week < 5) return `${week}주 전`;

  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
