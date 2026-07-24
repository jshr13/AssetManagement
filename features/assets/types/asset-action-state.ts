export interface AssetActionState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string[] | undefined>;
}

export const INITIAL_ASSET_STATE: AssetActionState = {
  status: "idle",
};
