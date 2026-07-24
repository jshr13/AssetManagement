import type { ProfileRole } from "@/features/users/types/profile";

export const MANAGER_ROLES: readonly ProfileRole[] = [
  "Admin",
  "Asset Manager",
];

export function isAdmin(role: ProfileRole) {
  return role === "Admin";
}

export function isManager(role: ProfileRole) {
  return MANAGER_ROLES.includes(role);
}

export function canManageUsers(role: ProfileRole) {
  return isAdmin(role);
}

export function canManageAssets(role: ProfileRole) {
  return isManager(role);
}

export function canReviewReturns(role: ProfileRole) {
  return isManager(role);
}

export function canManageDisposals(role: ProfileRole) {
  return isManager(role);
}
