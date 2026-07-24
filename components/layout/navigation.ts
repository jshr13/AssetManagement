import {
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  Repeat2,
  Trash2,
  Users,
} from "lucide-react";

import type { ProfileRole } from "@/features/users/types/profile";

export interface NavigationItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: readonly ProfileRole[];
}

export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/assets", label: "Assets", icon: Boxes },
  { href: "/assignments", label: "Assignments", icon: Repeat2 },
  { href: "/returns", label: "Returns", icon: ClipboardCheck },
  {
    href: "/disposals",
    label: "Disposals",
    icon: Trash2,
    roles: ["Admin", "Asset Manager"],
  },
  { href: "/users", label: "Users", icon: Users, roles: ["Admin"] },
];

export function navigationForRole(role: ProfileRole) {
  return NAVIGATION_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(role),
  );
}
