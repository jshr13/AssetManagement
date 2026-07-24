import type { Asset } from "@/features/assets/types/asset";
import type { Profile } from "@/features/users/types/profile";

export const DISPOSAL_METHODS = [
  "Sold",
  "Donated",
  "Recycled",
  "Destroyed",
  "Returned to Vendor",
  "Other",
] as const;

export type DisposalStatus =
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Completed"
  | "Cancelled";

export interface AssetDisposal {
  id: string;
  asset_id: string;
  requested_by: string;
  requested_at: string;
  reason: string;
  book_value: number;
  status: DisposalStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  completed_by: string | null;
  completed_at: string | null;
  disposal_method: (typeof DISPOSAL_METHODS)[number] | null;
  proceeds: number | null;
  reference_number: string | null;
  completion_notes: string | null;
  created_at: string;
  updated_at: string;
  assets?: Asset;
  requester?: Pick<Profile, "id" | "full_name" | "email">;
}
