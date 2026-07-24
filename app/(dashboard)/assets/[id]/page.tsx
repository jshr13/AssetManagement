import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AssetDetail } from "@/features/assets/components/asset-detail";
import type {
  Asset,
  AssetAuditLog,
} from "@/features/assets/types/asset";
import type { AssetAssignment } from "@/features/assignments/types/assignment";
import { requireProfile } from "@/lib/auth/dal";
import { isManager } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Asset details" };

export default async function AssetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const { id } = await params;
  const supabase = await createClient();
  const [assetResult, auditResult, assignmentsResult] = await Promise.all([
    supabase.from("assets").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("asset_audit_logs")
      .select("*")
      .eq("asset_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("asset_assignments")
      .select(
        "*, assignee:profiles!asset_assignments_assigned_to_fkey(id, full_name, email, department)",
      )
      .eq("asset_id", id)
      .order("assigned_at", { ascending: false }),
  ]);

  if (!assetResult.data) notFound();

  return (
    <AssetDetail
      asset={assetResult.data as Asset}
      assignments={(assignmentsResult.data ?? []) as AssetAssignment[]}
      auditLogs={(auditResult.data ?? []) as AssetAuditLog[]}
      canManage={isManager(profile.role)}
      currentUserId={profile.id}
    />
  );
}
