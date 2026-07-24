"use server";

import { revalidatePath } from "next/cache";

import {
  adminProfileUpdateSchema,
  profileUpdateSchema,
} from "@/features/users/schemas/profile";
import type { ProfileActionState } from "@/features/users/types/profile-action-state";
import { requireProfile, requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export async function updateOwnProfileAction(
  _state: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const profile = await requireProfile();
  const parsed = profileUpdateSchema.safeParse({
    fullName: formData.get("fullName"),
    department: formData.get("department"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      department: parsed.data.department,
    })
    .eq("id", profile.id);

  if (error) {
    console.error("Profile update failed", { code: error.code });
    return {
      status: "error",
      message: "Your profile could not be updated.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard", "layout");
  return { status: "success", message: "Profile updated." };
}

export async function adminUpdateProfileAction(
  _state: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  await requireRole(["Admin"]);
  const parsed = adminProfileUpdateSchema.safeParse({
    profileId: formData.get("profileId"),
    role: formData.get("role"),
    isActive: formData.get("isActive") === "true",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Choose a valid role and account status.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_profile", {
    profile_id: parsed.data.profileId,
    new_role: parsed.data.role,
    new_is_active: parsed.data.isActive,
  });

  if (error) {
    console.error("Admin profile update failed", { code: error.code });
    return {
      status: "error",
      message:
        error.code === "22023"
          ? error.message
          : "The user profile could not be updated.",
    };
  }

  revalidatePath("/users");
  revalidatePath(`/users/${parsed.data.profileId}`);
  return { status: "success", message: "User access updated." };
}
