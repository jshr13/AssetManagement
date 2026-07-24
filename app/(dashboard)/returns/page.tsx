import Link from "next/link";
import { RotateCcw } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/features/assets/utils/format";
import type { AssetReturn } from "@/features/returns/types/return";
import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function ReturnsPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("asset_returns")
    .select(
      "*, assets(id, asset_code, asset_name, status, condition), requester:profiles!asset_returns_requested_by_fkey(id, full_name, email)",
    )
    .order("requested_at", { ascending: false })
    .limit(100);
  const returns = (data ?? []) as AssetReturn[];

  return (
    <div className="space-y-6">
      <PageHeader title="Returns" description="Requests, reviews, and completed returns." />
      {error || returns.length === 0 ? (
        <EmptyState
          icon={RotateCcw}
          title={error ? "Returns could not be loaded" : "No return requests"}
          description={
            error
              ? "Check the database connection and try again."
              : "A return appears here when an assigned asset is submitted."
          }
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset</TableHead>
                  <TableHead>Requested by</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {returns.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link className="font-medium hover:underline" href={`/returns/${item.id}`}>
                        {item.assets?.asset_name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {item.assets?.asset_code}
                      </span>
                    </TableCell>
                    <TableCell>{item.requester?.full_name}</TableCell>
                    <TableCell>
                      <Badge variant={item.status === "Pending" ? "default" : "outline"}>
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDateTime(item.requested_at)}</TableCell>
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
