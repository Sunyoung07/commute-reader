// Supabase 클라이언트 — server / browser 분리.
// Design Ref: §11.1 — `lib/db/supabase.ts` (server/browser client 분리).
// @supabase/ssr 가이드: server는 cookies await, browser는 createBrowserClient.

import { createBrowserClient, createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function requireEnv(key: string): string {
  const v = process.env[key];
  if (!v) {
    throw new Error(`Missing required env var: ${key}`);
  }
  return v;
}

/**
 * Browser/Client Component에서 사용하는 Supabase client.
 * RLS 정책 안에서 동작 — anon key 사용.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  );
}

/**
 * Server Component / Server Action / API route에서 사용하는 Supabase client.
 * Next.js 15+ App Router의 async cookies 활용.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Component에서는 set 불가 — middleware가 처리하므로 무시.
          }
        },
      },
    }
  );
}
