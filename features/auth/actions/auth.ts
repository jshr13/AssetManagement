"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  loginSchema,
  registrationSchema,
} from "@/features/auth/schemas/auth";
import type { AuthActionState } from "@/features/auth/types/auth-action-state";
import { getSafeRedirect } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

function formValues(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

function requestOrigin(requestHeaders: Headers) {
  const origin = requestHeaders.get("origin");
  if (origin) {
    return origin;
  }

  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  return host ? `${protocol}://${host}` : "http://localhost:3000";
}

export async function loginAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      status: "error",
      message:
        error.code === "email_not_confirmed"
          ? "Confirm your email address before signing in."
          : "The email address or password is incorrect.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", authData.user.id)
    .single();

  if (!profile?.is_active) {
    await supabase.auth.signOut();
    return {
      status: "error",
      message: "This account is inactive. Contact an administrator.",
    };
  }

  const destination = getSafeRedirect(parsed.data.next);
  redirect(destination);
}

export async function registerAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registrationSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const requestHeaders = await headers();
  const callbackUrl = new URL(
    "/auth/callback?next=/dashboard",
    requestOrigin(requestHeaders),
  );

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: callbackUrl.toString(),
      data: {
        full_name: parsed.data.fullName,
        department: parsed.data.department,
      },
    },
  });

  if (error) {
    const duplicate =
      error.code === "user_already_exists" ||
      error.message.toLowerCase().includes("already registered");
    return {
      status: "error",
      message: duplicate
        ? "An account already exists for this email address."
        : "We could not create your account. Please try again.",
    };
  }

  if (data.user?.identities?.length === 0) {
    return {
      status: "error",
      message: "An account already exists for this email address.",
    };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    status: "success",
    message:
      "Your account was created. Check your email and confirm your address before signing in.",
  };
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
