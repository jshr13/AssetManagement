import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { getSafeRedirect } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign in" };

const errorMessages: Record<string, string> = {
  inactive: "This account is inactive. Contact an administrator.",
  confirmation: "The confirmation link is invalid or expired.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/dashboard");

  const next = getSafeRedirect(params.next);
  const error = params.error ? errorMessages[params.error] : undefined;

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to manage assets and lifecycle requests."
      alternateHref="/register"
      alternateLabel="Create an account"
      alternateText="New to AssetFlow?"
    >
      {error && (
        <p
          className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}
      <AuthForm mode="login" next={next} />
    </AuthShell>
  );
}
