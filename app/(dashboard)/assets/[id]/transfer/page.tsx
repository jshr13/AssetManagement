import { notFound } from "next/navigation";

import { LifecycleForm } from "@/features/assignments/components/lifecycle-form";
import type { AssetAssignment } from "@/features/assignments/types/assignment";
import type { Asset } from "@/features/assets/types/asset";
import type { Profile } from "@/features/users/types/profile";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function TransferAssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["Admin", "Asset Manager"]);
  const { id } = await params;
  const supabase = await createClient();
  const [assetResult, assignmentResult, usersResult] = await Promise.all([
    supabase.from("assets").select("id, asset_code, asset_name, status").eq("id", id).maybeSingle(),
    supabase
      .from("asset_assignments")
      .select("*, assignee:profiles!asset_assignments_assigned_to_fkey(id, full_name)")
      .eq("asset_id", id)
      .eq("status", "Active")
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id, full_name, email, department")
      .eq("is_active", true)
      .order("full_name"),
  ]);
  if (!assetResult.data || !assignmentResult.data) notFound();
  const assignment = assignmentResult.data as AssetAssignment;

  return (
    <LifecycleForm
      asset={assetResult.data as Asset}
      currentAssignee={assignment.assignee ?? null}
      mode="transfer"
      users={(usersResult.data ?? []) as Profile[]}
    />
  );
}
