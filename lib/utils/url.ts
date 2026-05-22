// URL 관련 유틸 — content_type 감지·hostname 추출·validation.

import type { ContentType } from "@/lib/db/types";

const YOUTUBE_HOSTS = new Set(["youtu.be", "youtube.com", "m.youtube.com", "www.youtube.com"]);

export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function detectContentType(url: string): ContentType {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return YOUTUBE_HOSTS.has(host) ? "youtube" : "text";
  } catch {
    return "text";
  }
}

export function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
