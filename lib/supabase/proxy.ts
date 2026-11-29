import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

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
  return response;
}

/**
 * Dev-only screenshot preview: skips the login redirect ONLY when NODE_ENV is not "production"
 * AND DEV_ROLE is set. Inert in production builds. Pages still resolve the viewer through
 * getViewer(), which applies the same two conditions.
 */
export function devPreviewBypass(env: { NODE_ENV?: string; DEV_ROLE?: string } = process.env): boolean {
  return env.NODE_ENV !== "production" && !!env.DEV_ROLE?.trim();
}
