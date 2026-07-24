import Link from "next/link";
import type { Metadata } from "next";
import { UserRoundX, UsersRound } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Profile } from "@/features/users/types/profile";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  await requireRole(["Admin"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("full_name");
  const profiles = (data ?? []) as Profile[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage roles and account activation. Public registration always starts with the User role."
      />
      {error ? (
        <EmptyState
          icon={UserRoundX}
          title="Users could not be loaded"
          description="Try again after checking the database connection."
        />
      ) : profiles.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No user profiles"
          description="Profiles appear here when users register."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{profiles.length} users</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((profile) => (
                  <TableRow key={profile.id}>
                    <TableCell>
                      <span className="block font-medium">
                        {profile.full_name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {profile.email}
                      </span>
                    </TableCell>
                    <TableCell>{profile.department ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{profile.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={profile.is_active ? "default" : "outline"}
                      >
                        {profile.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        className={cn(
                          buttonVariants({ size: "sm", variant: "outline" }),
                        )}
                        href={`/users/${profile.id}`}
                      >
                        Manage
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
