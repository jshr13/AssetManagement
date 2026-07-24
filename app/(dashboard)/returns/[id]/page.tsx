import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  cancelReturnAction,
} from "@/features/returns/actions/returns";
import { ReturnReviewForms } from "@/features/returns/components/return-forms";
import type { AssetReturn } from "@/features/returns/types/return";
import { formatDateTime } from "@/features/assets/utils/format";
import { requireProfile } from "@/lib/auth/dal";
import { isManager } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default async function ReturnDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("asset_returns")
    .select(
      "*, assets(id, asset_code, asset_name, status, condition), requester:profiles!asset_returns_requested_by_fkey(id, full_name, email)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const item = data as AssetReturn;
  const canCancel =
    item.status === "Pending"
    && (item.requested_by === profile.id || isManager(profile.role));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Return request"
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
            <CardTitle>Request details</CardTitle>
            <Badge>{item.status}</Badge>
          </div>
          <CardDescription>Requested {formatDateTime(item.requested_at)}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase text-muted-foreground">Requested by</p>
            <p className="mt-1 text-sm">{item.requester?.full_name}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted-foreground">Request notes</p>
            <p className="mt-1 text-sm">{item.request_notes || "—"}</p>
          </div>
          {item.review_notes && (
            <div className="sm:col-span-2">
              <p className="text-xs uppercase text-muted-foreground">Review notes</p>
              <p className="mt-1 text-sm">{item.review_notes}</p>
            </div>
          )}
          {canCancel && (
            <form action={cancelReturnAction} className="sm:col-span-2">
              <input name="returnId" type="hidden" value={item.id} />
              <Button type="submit" variant="outline">Cancel request</Button>
            </form>
          )}
        </CardContent>
      </Card>
      {item.status === "Pending" && isManager(profile.role) && (
        <ReturnReviewForms returnId={item.id} />
      )}
    </div>
  );
}
