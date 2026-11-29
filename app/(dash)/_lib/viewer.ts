import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { ROLES, type Profile, type Role } from "@/lib/permissions";

/**
 * The signed-in person's Profile. Single entry point for every dashboard page.
 * Uses the ACCESS lane's getCurrentProfile(); when nobody is signed in it falls back,
 * in development only, to a preview profile from env:
 *   DEV_ROLE=ceo|finance|sales|marketing|operations   (DEV_ROLE=cfo means finance + isCfo)
 *   DEV_IS_CFO=true                                    (with DEV_ROLE=finance)
 * The fallback is ignored when NODE_ENV=production, so production always requires a real session.
 */
export const getViewer = cache(async (): Promise<Profile> => {
  // Session and database reads are per request; opt out of prerendering first so the
  // session library's Date.now() is never evaluated during prerender.
  await connection();
  const real = await getCurrentProfile();
  if (real) return real;
  const dev = devProfile();
  if (dev) return dev;
  redirect("/login");
});

function devProfile(): Profile | null {
  if (process.env.NODE_ENV === "production") return null;
  const raw = process.env.DEV_ROLE?.trim().toLowerCase();
  if (!raw) return null;
  if (raw === "cfo") return { role: "finance", isCfo: true };
  if (!(ROLES as readonly string[]).includes(raw)) return null;
  const role = raw as Role;
  return { role, isCfo: role === "finance" && process.env.DEV_IS_CFO === "true" };
}
