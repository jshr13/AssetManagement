import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import type {
  CurrentProfile,
  ProfileRole,
} from "@/features/users/types/profile";
import { createClient } from "@/lib/supabase/server";

export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, department, role, is_active")
    .eq("id", claimsData.claims.sub)
    .single();

  if (error || !data) {
    return null;
  }

  return data as CurrentProfile;
});

export async function requireProfile() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  if (!profile.is_active) {
    redirect("/login?error=inactive");
  }

  return profile;
}

export async function requireRole(allowedRoles: readonly ProfileRole[]) {
  const profile = await requireProfile();

  if (!allowedRoles.includes(profile.role)) {
    redirect("/dashboard?error=forbidden");
  }

  return profile;
}
