import Link from "next/link";
import {
  Archive,
  Boxes,
  ClipboardCheck,
  Clock3,
  PackageCheck,
  Repeat2,
  ShieldAlert,
  Trash2,
  TrendingDown,
  Wrench,
} from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { formatDate, formatDateTime } from "@/features/assets/utils/format";
import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

interface Activity {
  id: string;
  asset_id: string | null;
  event_type: string;
  description: string;
  created_at: string;
}

interface UpcomingReturn {
  id: string;
  asset_id: string;
  expected_return_date: string;
  asset_code: string;
  asset_name: string;
}

interface ManagementMetrics {
  scope: "management";
  total_assets: number;
  available_assets: number;
  assigned_assets: number;
  maintenance_assets: number;
  retired_assets: number;
  disposed_assets: number;
  fully_depreciated_assets: number;
  approaching_end_of_life: number;
  pending_returns: number;
  pending_disposals: number;
  recent_activity: Activity[];
}

interface UserMetrics {
  scope: "user";
  assigned_to_me: number;
  pending_returns: number;
  recently_returned: number;
  upcoming_returns: UpcomingReturn[];
}

function MetricCard({
  label,
  value,
  icon: Icon,
  href,
}: {
  label: string;
  value: number;
  icon: typeof Boxes;
  href?: string;
}) {
  const body = (
    <Card className="h-full transition-colors hover:border-primary/30">
      <CardContent className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
        </div>
        <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dashboard_metrics");
  const metrics = data as ManagementMetrics | UserMetrics | null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good day, ${profile.full_name.split(" ")[0]}`}
        description={`${profile.role} workspace${profile.department ? ` · ${profile.department}` : ""}`}
      />
      {error || !metrics ? (
        <EmptyState
          icon={ShieldAlert}
          title="Dashboard metrics are unavailable"
          description="The live database metrics could not be loaded. No placeholder values are shown."
        />
      ) : metrics.scope === "management" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard href="/assets" icon={Boxes} label="Total assets" value={metrics.total_assets} />
            <MetricCard href="/assets?status=Available" icon={PackageCheck} label="Available" value={metrics.available_assets} />
            <MetricCard href="/assignments" icon={Repeat2} label="Assigned" value={metrics.assigned_assets} />
            <MetricCard href="/assets?status=Under+Maintenance" icon={Wrench} label="Maintenance" value={metrics.maintenance_assets} />
            <MetricCard href="/assets?status=Retired" icon={Archive} label="Retired" value={metrics.retired_assets} />
            <MetricCard href="/assets?status=Disposed" icon={Trash2} label="Disposed" value={metrics.disposed_assets} />
            <MetricCard href="/returns" icon={ClipboardCheck} label="Pending returns" value={metrics.pending_returns} />
            <MetricCard href="/disposals" icon={Trash2} label="Pending disposals" value={metrics.pending_disposals} />
            <MetricCard href="/disposals" icon={TrendingDown} label="Fully depreciated" value={metrics.fully_depreciated_assets} />
            <MetricCard icon={Clock3} label="End of life ≤ 6 mo." value={metrics.approaching_end_of_life} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Recent lifecycle activity</CardTitle>
              <CardDescription>Latest immutable audit events across the inventory.</CardDescription>
            </CardHeader>
            <CardContent>
              {metrics.recent_activity.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity has been recorded.</p>
              ) : (
                <ol className="divide-y">
                  {metrics.recent_activity.map((activity) => (
                    <li className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0" key={activity.id}>
                      <div>
                        <p className="font-medium">{activity.event_type}</p>
                        <p className="text-sm text-muted-foreground">
                          {activity.asset_id ? (
                            <Link className="hover:underline" href={`/assets/${activity.asset_id}`}>
                              {activity.description}
                            </Link>
                          ) : activity.description}
                        </p>
                      </div>
                      <time className="shrink-0 text-xs text-muted-foreground">
                        {formatDateTime(activity.created_at)}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <MetricCard href="/assignments" icon={Boxes} label="Assigned to me" value={metrics.assigned_to_me} />
            <MetricCard href="/returns" icon={ClipboardCheck} label="Pending returns" value={metrics.pending_returns} />
            <MetricCard href="/assignments" icon={PackageCheck} label="Returned in 30 days" value={metrics.recently_returned} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Expected return dates</CardTitle>
              <CardDescription>Your active assignments with a planned return.</CardDescription>
            </CardHeader>
            <CardContent>
              {metrics.upcoming_returns.length === 0 ? (
                <p className="text-sm text-muted-foreground">No expected return dates are set.</p>
              ) : (
                <ul className="divide-y">
                  {metrics.upcoming_returns.map((item) => (
                    <li className="flex items-center justify-between gap-3 py-3" key={item.id}>
                      <Link className="font-medium hover:underline" href={`/assets/${item.asset_id}`}>
                        {item.asset_name}
                        <span className="block text-xs text-muted-foreground">{item.asset_code}</span>
                      </Link>
                      <span className="text-sm">{formatDate(item.expected_return_date)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
