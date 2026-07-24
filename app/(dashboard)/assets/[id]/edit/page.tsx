import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { AssetForm } from "@/features/assets/components/asset-form";
import type { Asset } from "@/features/assets/types/asset";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit asset" };

export default async function EditAssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["Admin", "Asset Manager"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("assets")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const asset = data as Asset;
  if (asset.status === "Disposed") notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Edit ${asset.asset_code}`}
        description="Lifecycle-managed status fields are intentionally not editable here."
      />
      <Card>
        <CardContent className="p-6">
          <AssetForm asset={asset} mode="edit" />
        </CardContent>
      </Card>
    </div>
  );
}
