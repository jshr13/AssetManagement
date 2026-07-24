import Link from "next/link";
import type { Metadata } from "next";
import { ArchiveX, Plus } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AssetFilters,
  type AssetFilterValues,
} from "@/features/assets/components/asset-filters";
import { AssetStatusBadge } from "@/features/assets/components/status-badge";
import type { AssetListItem } from "@/features/assets/types/asset";
import {
  formatCurrency,
  formatDate,
} from "@/features/assets/utils/format";
import { requireProfile } from "@/lib/auth/dal";
import { isManager } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Assets" };
const PAGE_SIZE = 20;

function cleanFilter(value: string | undefined) {
  return !value || value === "all" ? null : value;
}

function pageHref(values: AssetFilterValues, page: number) {
  const query = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value && value !== "all") query.set(key, value);
  });
  query.set("page", String(page));
  return `/assets?${query.toString()}`;
}

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<AssetFilterValues & { page?: string }>;
}) {
  const profile = await requireProfile();
  const values = await searchParams;
  const page = Math.max(1, Number(values.page) || 1);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_assets", {
    p_search: cleanFilter(values.search),
    p_status: cleanFilter(values.status),
    p_asset_type: cleanFilter(values.assetType),
    p_category: cleanFilter(values.category),
    p_condition: cleanFilter(values.condition),
    p_location: cleanFilter(values.location),
    p_sort: cleanFilter(values.sort) ?? "created_at",
    p_direction: values.direction === "asc" ? "asc" : "desc",
    p_page: page,
    p_page_size: PAGE_SIZE,
    p_include_archived: values.includeArchived === "true",
    p_financial: cleanFilter(values.financial),
  });
  const assets = (data ?? []) as AssetListItem[];
  const total = assets[0]?.total_count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assets"
        description="Search and manage the authoritative asset inventory."
        actions={
          isManager(profile.role) ? (
            <Link className={cn(buttonVariants())} href="/assets/new">
              <Plus className="size-4" />
              New asset
            </Link>
          ) : undefined
        }
      />
      <AssetFilters values={values} />

      {error ? (
        <EmptyState
          icon={ArchiveX}
          title="Inventory could not be loaded"
          description="The asset query failed. Check the database connection and try again."
        />
      ) : assets.length === 0 ? (
        <EmptyState
          icon={ArchiveX}
          title="No matching assets"
          description="Adjust the filters or create the first asset record."
          action={
            isManager(profile.role) ? (
              <Link className={cn(buttonVariants())} href="/assets/new">
                Create asset
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {assets.map((asset) => (
              <Card key={asset.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-base">
                        <Link
                          className="hover:text-primary"
                          href={`/assets/${asset.id}`}
                        >
                          {asset.asset_name}
                        </Link>
                      </CardTitle>
                      <CardDescription>{asset.asset_code}</CardDescription>
                    </div>
                    <AssetStatusBadge status={asset.status} />
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-sm">
                  <span className="text-muted-foreground">Type</span>
                  <span className="text-right">{asset.asset_type}</span>
                  <span className="text-muted-foreground">Condition</span>
                  <span className="text-right">{asset.condition}</span>
                  <span className="text-muted-foreground">Location</span>
                  <span className="text-right">{asset.location ?? "—"}</span>
                  <span className="text-muted-foreground">Custodian</span>
                  <span className="text-right">{asset.current_assignee ?? "—"}</span>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block">
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Asset</TableHead>
                    <TableHead>Type / Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Purchase</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Custodian / book value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell>
                        <Link
                          className="font-medium hover:text-primary hover:underline"
                          href={`/assets/${asset.id}`}
                        >
                          {asset.asset_name}
                        </Link>
                        <span className="block text-xs text-muted-foreground">
                          {asset.asset_code}
                          {asset.is_archived && (
                            <Badge className="ml-2" variant="outline">
                              Archived
                            </Badge>
                          )}
                        </span>
                      </TableCell>
                      <TableCell>
                        {asset.asset_type}
                        <span className="block text-xs text-muted-foreground">
                          {asset.category}
                        </span>
                      </TableCell>
                      <TableCell>
                        <AssetStatusBadge status={asset.status} />
                      </TableCell>
                      <TableCell>{asset.condition}</TableCell>
                      <TableCell>
                        {formatCurrency(asset.purchase_price)}
                        <span className="block text-xs text-muted-foreground">
                          {formatDate(asset.purchase_date)}
                        </span>
                      </TableCell>
                      <TableCell>{asset.location ?? "—"}</TableCell>
                      <TableCell>
                        {asset.current_assignee ?? "—"}
                        <span className="block text-xs text-muted-foreground">
                          {formatCurrency(asset.book_value)}
                          {asset.fully_depreciated ? " · Fully depreciated" : ""}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, total)} of {total}
            </p>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    aria-disabled={page <= 1}
                    href={pageHref(values, Math.max(1, page - 1))}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink isActive>{page}</PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    aria-disabled={page >= pages}
                    href={pageHref(values, Math.min(pages, page + 1))}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </>
      )}
    </div>
  );
}
