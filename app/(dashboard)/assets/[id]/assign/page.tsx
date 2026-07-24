import { notFound } from "next/navigation";

import { LifecycleForm } from "@/features/assignments/components/lifecycle-form";
import type { Asset } from "@/features/assets/types/asset";
import type { Profile } from "@/features/users/types/profile";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function AssignAssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["Admin", "Asset Manager"]);
  const { id } = await params;
  const supabase = await createClient();
  const [assetResult, usersResult] = await Promise.all([
    supabase.from("assets").select("id, asset_code, asset_name, status").eq("id", id).maybeSingle(),
    supabase
      .from("profiles")
      .select("id, full_name, email, department")
      .eq("is_active", true)
      .order("full_name"),
  ]);
  if (!assetResult.data || assetResult.data.status !== "Available") notFound();

  return (
    <LifecycleForm
      asset={assetResult.data as Asset}
      mode="assign"
      users={(usersResult.data ?? []) as Profile[]}
    />
  );
}
