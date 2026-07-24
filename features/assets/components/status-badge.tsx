import type { AssetStatus } from "@/features/assets/types/asset";
import { Badge } from "@/components/ui/badge";

const variants: Record<
  AssetStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  Available: "default",
  Assigned: "secondary",
  "Return Requested": "outline",
  "Under Maintenance": "outline",
  Retired: "secondary",
  Disposed: "destructive",
};

export function AssetStatusBadge({ status }: { status: AssetStatus }) {
  return <Badge variant={variants[status]}>{status}</Badge>;
}
