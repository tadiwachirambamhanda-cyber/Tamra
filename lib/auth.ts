import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { canAccess, ROLES, type Domain, type Profile } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";

/**
 * Role comes ONLY from the profiles row (protected by RLS: users cannot write role/is_cfo).
 * Never from user_metadata or client input. getUser() re-validates the token with Auth.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("role, is_cfo")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) return null;
  if (!(ROLES as readonly string[]).includes(data.role)) return null;
  return { role: data.role as Profile["role"], isCfo: data.is_cfo === true };
});

export async function requireProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  return profile;
}

/** Returns the profile, or 404s (does not reveal the page exists) when the domain is off limits. */
export async function requireDomain(domain: Domain): Promise<Profile> {
  const profile = await requireProfile();
  if (!canAccess(profile, domain)) notFound();
  return profile;
}

/** Guard for a pathname (used by the dash layout/pages). */
export async function requirePath(pathname: string): Promise<Profile> {
  const { canOpen } = await import("@/lib/permissions");
  const profile = await requireProfile();
  if (!canOpen(profile, pathname)) notFound();
  return profile;
}
