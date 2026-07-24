import Link from "next/link";
import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AssetAssignment } from "@/features/assignments/types/assignment";
import { formatDate, formatDateTime } from "@/features/assets/utils/format";
import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function AssignmentsPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("asset_assignments")
    .select(
      "*, assets(id, asset_code, asset_name, status), assignee:profiles!asset_assignments_assigned_to_fkey(id, full_name, email, department)",
    )
    .order("assigned_at", { ascending: false })
    .limit(100);
  const assignments = (data ?? []) as AssetAssignment[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="Current custody and preserved assignment history."
      />
      {error || assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={error ? "Assignments could not be loaded" : "No assignments yet"}
          description={
            error
              ? "Check the database connection and try again."
              : "Assignments appear here after an available asset is issued."
          }
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset</TableHead>
                  <TableHead>Assigned to</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned</TableHead>
                  <TableHead>Expected return</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell>
                      <Link
                        className="font-medium hover:underline"
                        href={`/assets/${assignment.asset_id}`}
                      >
                        {assignment.assets?.asset_name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {assignment.assets?.asset_code}
                      </span>
                    </TableCell>
                    <TableCell>{assignment.assignee?.full_name}</TableCell>
                    <TableCell>
                      <Badge variant={assignment.status === "Active" ? "default" : "outline"}>
                        {assignment.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDateTime(assignment.assigned_at)}</TableCell>
                    <TableCell>{formatDate(assignment.expected_return_date)}</TableCell>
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
