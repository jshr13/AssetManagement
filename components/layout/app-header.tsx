"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { MobileNavigation } from "@/components/layout/mobile-navigation";
import type { NavigationItem } from "@/components/layout/navigation";
import { UserMenu } from "@/components/layout/user-menu";
import type { CurrentProfile } from "@/features/users/types/profile";

function titleFromPath(pathname: string) {
  const segment = pathname.split("/").filter(Boolean).at(-1) ?? "dashboard";
  if (/^[0-9a-f-]{36}$/i.test(segment)) return "Details";
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function AppHeader({
  items,
  profile,
}: {
  items: readonly NavigationItem[];
  profile: CurrentProfile;
}) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <MobileNavigation items={items} />
      <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <span className="hidden text-muted-foreground sm:inline">
          AssetFlow
        </span>
        <ChevronRight
          className="hidden size-4 text-muted-foreground sm:inline"
          aria-hidden="true"
        />
        <span className="truncate font-medium">{titleFromPath(pathname)}</span>
      </div>
      <UserMenu profile={profile} />
    </header>
  );
}
