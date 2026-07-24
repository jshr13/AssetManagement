export const PROFILE_ROLES = ["Admin", "Asset Manager", "User"] as const;

export type ProfileRole = (typeof PROFILE_ROLES)[number];

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  department: string | null;
  role: ProfileRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type CurrentProfile = Pick<
  Profile,
  "id" | "full_name" | "email" | "department" | "role" | "is_active"
>;
