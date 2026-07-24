import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UserAccessForm } from "@/features/users/components/user-access-form";
import type { Profile } from "@/features/users/types/profile";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Manage user" };

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["Admin"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const profile = data as Profile;

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.full_name}
        description={profile.email}
      />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Access controls</CardTitle>
          <CardDescription>
            Only Admins can update roles or account activation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserAccessForm profile={profile} />
        </CardContent>
      </Card>
    </div>
  );
}
