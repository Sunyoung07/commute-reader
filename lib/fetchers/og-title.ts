// URL → 콘텐츠 title fetch (Keep 추가 시 즉시 표시용).
// 외부 의존 0. youtube는 oEmbed, 일반 URL은 <head> 안 og:title/twitter:title/<title>.
// 실패 시 null 반환 — 사용자 UX 방해하지 않음 (KeepList가 hostname fallback).

import { FETCHER_TIMEOUT_MS } from "@/lib/constants";
import { detectContentType } from "@/lib/utils/url";

// <head> 안에 og:title 있음. 64KB면 거의 모든 사이트 충분.
const MAX_HTML_BYTES = 64_000;
const YT_OEMBED = "https://www.youtube.com/oembed";

// Link preview 봇 UA. 일부 사이트(Brunch, Notion 등)는 일반 브라우저 UA를 보면
// "로그인 안 한 사용자"로 판단해 인증 페이지로 302 리다이렉트하지만, link preview
// 봇 UA에는 OG 메타 그대로 제공함 (SEO·소셜 공유 목적).
const UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";

/**
 * URL의 콘텐츠 title을 fetch. 실패 시 null.
 *
 * - youtube → oEmbed API
 * - 그 외 → HTML head 파싱 (og:title → twitter:title → <title>)
 * - timeout 3초, throw 절대 안 함
 */
export async function fetchTitle(url: string): Promise<string | null> {
  try {
    if (detectContentType(url) === "youtube") {
      return await fetchYouTubeTitle(url);
    }
    return await fetchOgTitle(url);
  } catch {
    return null;
  }
}

async function fetchYouTubeTitle(url: string): Promise<string | null> {
  const oembed = `${YT_OEMBED}?url=${encodeURIComponent(url)}&format=json`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCHER_TIMEOUT_MS.ogTitle);
  try {
    const res = await fetch(oembed, { signal: controller.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as { title?: string };
    return json.title?.trim() || null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOgTitle(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCHER_TIMEOUT_MS.ogTitle);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
      },
    });
    if (!res.ok || !res.body) return null;

    // </head>까지만 읽고 끊기 — 본문은 필요 없음.
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let html = "";
    let received = 0;
    while (received < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.length;
      html += decoder.decode(value, { stream: true });
      if (html.includes("</head>")) break;
    }
    reader.cancel().catch(() => {});

    return parseTitle(html);
  } finally {
    clearTimeout(timer);
  }
}

function parseTitle(html: string): string | null {
  // og:title (property=먼저 / content=먼저 둘 다 매치)
  const og =
    html.match(
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
    ) ??
    html.match(
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
    );
  if (og?.[1]) return decodeEntities(og[1]).trim();

  // twitter:title (백업)
  const twitter = html.match(
    /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i,
  );
  if (twitter?.[1]) return decodeEntities(twitter[1]).trim();

  // <title>
  const title = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (title?.[1]) return decodeEntities(title[1]).trim();

  return null;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&hellip;/g, "…")
    // 숫자 엔티티 (&#8211; / &#x2013; 등) — 위 named에 없는 것 일괄 처리
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}
