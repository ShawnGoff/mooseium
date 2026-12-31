// middleware.ts
// Refreshes the Supabase auth session before pages that read it on the server,
// because Server Components can't write the refreshed cookies themselves. No-ops until Supabase env vars are configured, so
// the app still runs locally before you connect Supabase.

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.next();

  // Signed-out visitors have no session to refresh.
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Touch the session so expired tokens get refreshed.
  await supabase.auth.getUser();

  return response;
}

// ONLY pages that call lib/supabase/server's createClient. Middleware runs even
// when the CDN has the page cached, so matching everything costs CPU on every
// request. Route handlers are left out because they can set cookies themselves.
// A new page that reads the session on the server must be added here, or people
// will get signed out when their token expires.
export const config = {
  matcher: [
    "/account",
    "/collections/:path*",
    "/den/:path*",
    "/g/:slug",
    "/:handle((?:@|%40)[^/]+)/museum",
  ],
};
