import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/dashboard");

  return (
    <AuthShell
      title="Create your account"
      description="Register with your work email. Your access starts with the User role."
      alternateHref="/login"
      alternateLabel="Sign in"
      alternateText="Already have an account?"
    >
      <AuthForm mode="register" />
    </AuthShell>
  );
}
