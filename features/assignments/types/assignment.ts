import type { Asset } from "@/features/assets/types/asset";
import type { Profile } from "@/features/users/types/profile";

export type AssignmentStatus =
  | "Active"
  | "Returned"
  | "Transferred"
  | "Cancelled";

export interface AssetAssignment {
  id: string;
  asset_id: string;
  assigned_to: string;
  assigned_by: string;
  assigned_at: string;
  expected_return_date: string | null;
  returned_at: string | null;
  status: AssignmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  assets?: Pick<Asset, "id" | "asset_code" | "asset_name" | "status">;
  assignee?: Pick<Profile, "id" | "full_name" | "email" | "department">;
}

export interface AssetTransfer {
  id: string;
  asset_id: string;
  previous_assignment_id: string;
  new_assignment_id: string;
  from_user_id: string;
  to_user_id: string;
  transferred_by: string;
  transferred_at: string;
  reason: string;
  notes: string | null;
}
