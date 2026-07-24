import Link from "next/link";
import { Trash2 } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDateTime } from "@/features/assets/utils/format";
import type { AssetDisposal } from "@/features/disposals/types/disposal";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function DisposalsPage() {
  await requireRole(["Admin", "Asset Manager"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("asset_disposals")
    .select(
      "*, assets(*), requester:profiles!asset_disposals_requested_by_fkey(id, full_name, email)",
    )
    .order("requested_at", { ascending: false })
    .limit(100);
  const disposals = (data ?? []) as AssetDisposal[];

  return (
    <div className="space-y-6">
      <PageHeader title="Disposals" description="Eligibility, approval, and irreversible completion." />
      {error || disposals.length === 0 ? (
        <EmptyState
          icon={Trash2}
          title={error ? "Disposals could not be loaded" : "No disposal requests"}
          description={
            error
              ? "Check the database connection and try again."
              : "Eligible assets can be submitted from their asset detail page."
          }
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Book value</TableHead>
                  <TableHead>Requested by</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {disposals.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link className="font-medium hover:underline" href={`/disposals/${item.id}`}>
                        {item.assets?.asset_name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">{item.assets?.asset_code}</span>
                    </TableCell>
                    <TableCell><Badge>{item.status}</Badge></TableCell>
                    <TableCell>{formatCurrency(item.book_value)}</TableCell>
                    <TableCell>{item.requester?.full_name}</TableCell>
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
