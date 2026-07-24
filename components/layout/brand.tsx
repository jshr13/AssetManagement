import Link from "next/link";
import { Boxes } from "lucide-react";

import { cn } from "@/lib/utils";

export function Brand({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      className={cn("inline-flex items-center gap-3 font-semibold", className)}
      href="/dashboard"
    >
      <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Boxes className="size-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span>
          Asset<span className="text-primary">Flow</span>
        </span>
      )}
    </Link>
  );
}
