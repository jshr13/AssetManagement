import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProfileForm } from "@/features/users/components/profile-form";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "My profile" };

export default async function ProfilePage() {
  const profile = await requireProfile();

  return (
    <div className="space-y-6">
      <PageHeader
        title="My profile"
        description="Keep your name and department current. Roles are managed by an administrator."
      />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
          <CardDescription>Current role: {profile.role}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm profile={profile} />
        </CardContent>
      </Card>
    </div>
  );
}
