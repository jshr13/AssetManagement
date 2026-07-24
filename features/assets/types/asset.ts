export const ASSET_STATUSES = [
  "Available",
  "Assigned",
  "Return Requested",
  "Under Maintenance",
  "Retired",
  "Disposed",
] as const;

export const ASSET_CONDITIONS = [
  "New",
  "Good",
  "Fair",
  "Damaged",
  "For Repair",
  "Unserviceable",
] as const;

export type AssetStatus = (typeof ASSET_STATUSES)[number];
export type AssetCondition = (typeof ASSET_CONDITIONS)[number];

export interface Asset {
  id: string;
  asset_code: string;
  asset_name: string;
  description: string | null;
  asset_type: string;
  category: string;
  brand: string | null;
  model: string | null;
  serial_number: string | null;
  status: AssetStatus;
  condition: AssetCondition;
  purchase_date: string | null;
  purchase_price: number | null;
  location: string | null;
  notes: string | null;
  depreciation_method: "Straight Line";
  depreciation_start_date: string | null;
  useful_life_months: number | null;
  salvage_value: number;
  created_by: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: string | null;
  disposed_at: string | null;
}

export interface AssetListItem
  extends Pick<
    Asset,
    | "id"
    | "asset_code"
    | "asset_name"
    | "description"
    | "asset_type"
    | "category"
    | "brand"
    | "model"
    | "serial_number"
    | "status"
    | "condition"
    | "purchase_date"
    | "purchase_price"
    | "location"
    | "depreciation_start_date"
    | "useful_life_months"
    | "salvage_value"
    | "is_archived"
    | "created_at"
    | "updated_at"
  > {
  current_assignee: string | null;
  book_value: number | null;
  fully_depreciated: boolean;
  total_count: number;
}

export interface AssetAuditLog {
  id: string;
  asset_id: string | null;
  actor_id: string | null;
  event_type: string;
  description: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}
