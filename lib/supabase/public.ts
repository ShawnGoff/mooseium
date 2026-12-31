// lib/supabase/public.ts
// Cookie-free Supabase client for PUBLIC server-side reads.
//
// The client in server.ts reads cookies, and reading cookies makes Next render
// the page on every request. Pages that look the same to everyone use this one
// instead, so they can be cached. It always acts as a signed-out visitor: RLS
// only returns public rows, which is what a shared cache entry must contain.

import { createClient } from "@supabase/supabase-js";

/**
 * Pass `cache` to keep responses in Next's data cache under the given tags;
 * without it, every call queries the database.
 */
export function createPublicClient(cache?: { revalidate: number; tags: string[] }) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      ...(cache
        ? {
            global: {
              fetch: (input: RequestInfo | URL, init?: RequestInit) =>
                fetch(input, { ...init, next: cache }),
            },
          }
        : {}),
    }
  );
}
