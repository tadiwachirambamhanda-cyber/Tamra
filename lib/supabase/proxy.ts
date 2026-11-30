import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { canOpen, PAGES, ROLES, type Profile } from "@/lib/permissions";

/** Refreshes the session cookie and gates everything except /login to signed-in users. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getUser() validates the JWT with Supabase Auth (getSession() would trust the cookie).
  const { data: { user } } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  if (!user && pathname.startsWith("/api/") && !devPreviewBypass()) {
    // API callers (the chat) need a machine-readable 401, not a redirect to the login page.
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  if (!user && pathname !== "/login" && !devPreviewBypass()) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // A signed-in person opening a department page their role may not read gets a real HTTP 404
  // here, before the page starts streaming (notFound() inside a streamed page would be a 200).
  // The role comes only from the profiles row, under RLS. Pages and RLS still enforce this too.
  if (user && isRestrictedPath(pathname)) {
    const { data } = await supabase.from("profiles").select("role, is_cfo").eq("user_id", user.id).maybeSingle();
    const profile: Profile | null =
      data && (ROLES as readonly string[]).includes(data.role)
        ? { role: data.role as Profile["role"], isCfo: data.is_cfo === true }
        : null;
    if (!profile || !canOpen(profile, pathname)) {
      return NextResponse.rewrite(new URL("/not-found-404", request.url), { status: 404 });
    }
  }
  return response;
}

/** True for department pages (anything under a non-home entry of PAGES). */
export function isRestrictedPath(pathname: string): boolean {
  return PAGES.some((p) => p.href !== "/" && (pathname === p.href || pathname.startsWith(p.href + "/")));
}

/**
 * Dev-only screenshot preview: skips the login redirect ONLY when NODE_ENV is not "production"
 * AND DEV_ROLE is set. Inert in production builds. Pages still resolve the viewer through
 * getViewer(), which applies the same two conditions.
 */
export function devPreviewBypass(env: { NODE_ENV?: string; DEV_ROLE?: string } = process.env): boolean {
  return env.NODE_ENV !== "production" && !!env.DEV_ROLE?.trim();
}
