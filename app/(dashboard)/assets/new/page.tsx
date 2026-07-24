import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { AssetForm } from "@/features/assets/components/asset-form";
import { requireRole } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "New asset" };

export default async function NewAssetPage() {
  await requireRole(["Admin", "Asset Manager"]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create asset"
        description="New assets enter the inventory as Available. Lifecycle status changes happen through approved workflows."
      />
      <Card>
        <CardContent className="p-6">
          <AssetForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
