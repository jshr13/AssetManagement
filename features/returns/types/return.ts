import type { AssetAssignment } from "@/features/assignments/types/assignment";
import type { Asset } from "@/features/assets/types/asset";
import type { Profile } from "@/features/users/types/profile";

export type ReturnStatus =
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Cancelled"
  | "Completed";

export interface AssetReturn {
  id: string;
  asset_id: string;
  assignment_id: string;
  requested_by: string;
  requested_at: string;
  request_notes: string | null;
  status: ReturnStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  return_condition: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  assets?: Pick<Asset, "id" | "asset_code" | "asset_name" | "status" | "condition">;
  assignment?: AssetAssignment;
  requester?: Pick<Profile, "id" | "full_name" | "email">;
}
