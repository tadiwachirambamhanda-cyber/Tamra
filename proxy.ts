import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Optimistic check + session refresh only. Real authorization is in lib/auth.ts and RLS.
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // /api/sync is called by Vercel Cron with no browser session; the route checks its own Bearer CRON_SECRET.
  matcher: ["/((?!api/sync|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
