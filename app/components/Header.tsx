"use client";

// Shows the signed-in user + sign out, or a sign-in link.
//
// The session is read in the BROWSER on purpose. Reading it on the server makes
// every page in the app render per request, because this header is in the root
// layout. That used up the hosting plan's CPU allowance on pages that are
// otherwise identical for everyone.

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import MobileMenu from "./MobileMenu";
import TopNav from "./TopNav";

type Profile = { display_name: string | null; username: string | null };

export default function Header() {
  // undefined = not known yet, null = signed out.
  const [uid, setUid] = useState<string | null | undefined>(
    isSupabaseConfigured() ? undefined : null
  );
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let prev: string | null | undefined;

    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((event, session) => {
      const next = session?.user?.id ?? null;
      // Signing in or out (possibly in another tab) changes what server-rendered
      // pages should show, so load the page again. SIGNED_IN also fires when a
      // tab regains focus; comparing ids ignores that.
      if (
        prev !== undefined &&
        next !== prev &&
        (event === "SIGNED_IN" || event === "SIGNED_OUT")
      ) {
        window.location.reload();
        return;
      }
      prev = next;
      setUid(next);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Separate from the auth callback: supabase-js holds a lock while that runs,
  // and querying inside it can deadlock.
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    createClient()
      .from("profiles")
      .select("display_name, username")
      .eq("id", uid)
      .single<Profile>()
      .then(({ data }) => {
        if (!cancelled) setProfile(data);
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const signedIn = Boolean(uid);
  const displayName = profile?.display_name ?? null;
  const username = profile?.username ?? null;
  // Hold the sign-in link's space without showing it until the session is known,
  // so signed-in visitors don't see "Sign in" flash on every page load.
  const pending = uid === undefined ? ({ visibility: "hidden" } as const) : undefined;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link href="/" className="topbar-brand">
          Mooseium
        </Link>
        <TopNav signedIn={signedIn} username={username} />
      </div>
      <nav className="topbar-auth" style={pending}>
        {signedIn ? (
          <>
            {username && (
              <Link href={`/@${username}`} className="topbar-link">
                My Profile
              </Link>
            )}
            <Link href="/account" className="who">
              {displayName || (profile ? "Set your name" : "Account")}
            </Link>
            <form action="/auth/signout" method="post">
              <button type="submit" className="link-btn">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <Link href="/login" className="link-btn topbar-signin" data-tour="signin">
            Sign up / Sign in
          </Link>
        )}
      </nav>

      {!signedIn && (
        <Link href="/login" className="mobile-signin" data-tour="signin" style={pending}>
          Sign up / Sign in
        </Link>
      )}
      <MobileMenu signedIn={signedIn} displayName={displayName} username={username} />
    </header>
  );
}
