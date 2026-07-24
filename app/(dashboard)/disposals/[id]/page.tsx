import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { cancelDisposalAction } from "@/features/disposals/actions/disposals";
import { DisposalReviewForms } from "@/features/disposals/components/disposal-forms";
import type { AssetDisposal } from "@/features/disposals/types/disposal";
import { formatCurrency, formatDateTime } from "@/features/assets/utils/format";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default async function DisposalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireRole(["Admin", "Asset Manager"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("asset_disposals")
    .select(
      "*, assets(*), requester:profiles!asset_disposals_requested_by_fkey(id, full_name, email)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const item = data as AssetDisposal;
  const canCancel =
    ["Pending", "Approved"].includes(item.status)
    && (profile.role === "Admin" || item.requested_by === profile.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Disposal request"
        description={`${item.assets?.asset_code} · ${item.assets?.asset_name}`}
        actions={
          <Link
            className={cn(buttonVariants({ variant: "outline" }))}
            href={`/assets/${item.asset_id}`}
          >
            View asset
          </Link>
        }
      />
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Eligibility record</CardTitle>
            <Badge>{item.status}</Badge>
          </div>
          <CardDescription>Requested {formatDateTime(item.requested_at)}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div><p className="text-xs text-muted-foreground">Reason</p><p>{item.reason}</p></div>
          <div><p className="text-xs text-muted-foreground">Book value at request</p><p>{formatCurrency(item.book_value)}</p></div>
          {item.review_notes && <div><p className="text-xs text-muted-foreground">Review notes</p><p>{item.review_notes}</p></div>}
          {item.disposal_method && <div><p className="text-xs text-muted-foreground">Completion</p><p>{item.disposal_method} · {item.reference_number || "No reference"}</p></div>}
          {canCancel && (
            <form action={cancelDisposalAction} className="sm:col-span-2">
              <input name="disposalId" type="hidden" value={item.id} />
              <Button type="submit" variant="outline">Cancel request</Button>
            </form>
          )}
        </CardContent>
      </Card>
      {(item.status === "Pending" || item.status === "Approved") && (
        <DisposalReviewForms disposalId={item.id} status={item.status} />
      )}
    </div>
  );
}
