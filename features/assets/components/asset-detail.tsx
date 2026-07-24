import Link from "next/link";
import { ArrowRightLeft, Pencil, RotateCcw, Trash2, UserRoundPlus } from "lucide-react";

import { ArchiveAssetDialog } from "@/features/assets/components/archive-asset-dialog";
import type { AssetAssignment } from "@/features/assignments/types/assignment";
import { AssetStatusBadge } from "@/features/assets/components/status-badge";
import { DepreciationCard } from "@/features/depreciation/components/depreciation-card";
import type {
  Asset,
  AssetAuditLog,
} from "@/features/assets/types/asset";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/features/assets/utils/format";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

function Detail({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm">{value || "—"}</dd>
    </div>
  );
}

export function AssetDetail({
  asset,
  auditLogs,
  assignments,
  canManage,
  currentUserId,
}: {
  asset: Asset;
  auditLogs: AssetAuditLog[];
  assignments: AssetAssignment[];
  canManage: boolean;
  currentUserId: string;
}) {
  const currentAssignment = assignments.find(
    (assignment) => assignment.status === "Active",
  );
  const canEdit =
    canManage && asset.status !== "Disposed" && !asset.is_archived;
  const canArchive =
    canManage &&
    !asset.is_archived &&
    (asset.status === "Available" || asset.status === "Retired");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <AssetStatusBadge status={asset.status} />
              {asset.is_archived && (
                <span className="rounded-full border px-2 py-0.5 text-xs">
                  Archived
                </span>
              )}
            </div>
            <CardTitle className="text-2xl">{asset.asset_name}</CardTitle>
            <CardDescription>{asset.asset_code}</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {canManage && asset.status === "Available" && !asset.is_archived && (
              <Link
                className={cn(buttonVariants())}
                href={`/assets/${asset.id}/assign`}
              >
                <UserRoundPlus className="size-4" />
                Assign
              </Link>
            )}
            {canManage && asset.status === "Assigned" && (
              <Link
                className={cn(buttonVariants({ variant: "outline" }))}
                href={`/assets/${asset.id}/transfer`}
              >
                <ArrowRightLeft className="size-4" />
                Transfer
              </Link>
            )}
            {asset.status === "Assigned"
              && (canManage || currentAssignment?.assigned_to === currentUserId) && (
              <Link
                className={cn(buttonVariants({ variant: "outline" }))}
                href={`/assets/${asset.id}/return`}
              >
                <RotateCcw className="size-4" />
                Return
              </Link>
            )}
            {canManage
              && ["Available", "Under Maintenance", "Retired"].includes(asset.status)
              && !asset.is_archived && (
              <Link
                className={cn(buttonVariants({ variant: "outline" }))}
                href={`/assets/${asset.id}/dispose`}
              >
                <Trash2 className="size-4" />
                Disposal
              </Link>
            )}
            {canEdit && (
              <Link
                className={cn(buttonVariants({ variant: "outline" }))}
                href={`/assets/${asset.id}/edit`}
              >
                <Pencil className="size-4" />
                Edit
              </Link>
            )}
            {canArchive && (
              <ArchiveAssetDialog
                assetCode={asset.asset_code}
                assetId={asset.id}
              />
            )}
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="financial">Purchase & depreciation</TabsTrigger>
          <TabsTrigger value="custody">Custody</TabsTrigger>
          <TabsTrigger value="history">Audit history</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Asset information</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                <Detail label="Asset type" value={asset.asset_type} />
                <Detail label="Category" value={asset.category} />
                <Detail label="Brand" value={asset.brand} />
                <Detail label="Model" value={asset.model} />
                <Detail label="Serial number" value={asset.serial_number} />
                <Detail label="Condition" value={asset.condition} />
                <Detail label="Location" value={asset.location} />
                <Detail label="Created" value={formatDateTime(asset.created_at)} />
              </dl>
              {asset.description && (
                <>
                  <Separator className="my-6" />
                  <Detail label="Description" value={asset.description} />
                </>
              )}
              {asset.notes && (
                <>
                  <Separator className="my-6" />
                  <Detail label="Notes" value={asset.notes} />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="financial" className="mt-4">
          <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Purchase and depreciation inputs</CardTitle>
              <CardDescription>
                Straight-line depreciation is calculated from these values.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                <Detail
                  label="Purchase date"
                  value={formatDate(asset.purchase_date)}
                />
                <Detail
                  label="Purchase price"
                  value={formatCurrency(asset.purchase_price)}
                />
                <Detail
                  label="Depreciation start"
                  value={formatDate(asset.depreciation_start_date)}
                />
                <Detail
                  label="Useful life"
                  value={
                    asset.useful_life_months
                      ? `${asset.useful_life_months} months`
                      : "—"
                  }
                />
                <Detail
                  label="Salvage value"
                  value={formatCurrency(asset.salvage_value)}
                />
                <Detail
                  label="Method"
                  value={asset.depreciation_method}
                />
              </dl>
            </CardContent>
          </Card>
          <DepreciationCard asset={asset} />
          </div>
        </TabsContent>
        <TabsContent value="custody" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Assignment history</CardTitle>
              <CardDescription>
                Current custodian and all completed custody periods.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {assignments.length === 0 ? (
                <p className="text-sm text-muted-foreground">This asset has never been assigned.</p>
              ) : (
                <ol className="space-y-4">
                  {assignments.map((assignment) => (
                    <li className="rounded-lg border p-4" key={assignment.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">{assignment.assignee?.full_name ?? "Unknown user"}</p>
                        <span className="rounded-full border px-2 py-0.5 text-xs">{assignment.status}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatDateTime(assignment.assigned_at)}
                        {assignment.returned_at ? ` – ${formatDateTime(assignment.returned_at)}` : " – present"}
                      </p>
                      {assignment.notes && <p className="mt-2 text-sm">{assignment.notes}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Audit history</CardTitle>
              <CardDescription>
                Immutable inventory changes in reverse chronological order.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No audit events are visible for this asset.
                </p>
              ) : (
                <ol className="relative ml-2 border-l">
                  {auditLogs.map((log) => (
                    <li className="relative pb-7 pl-6 last:pb-0" key={log.id}>
                      <span className="absolute -left-1.5 top-1.5 size-3 rounded-full border-2 border-background bg-primary" />
                      <p className="font-medium">{log.event_type}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {log.description}
                      </p>
                      <time className="mt-2 block text-xs text-muted-foreground">
                        {formatDateTime(log.created_at)}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
