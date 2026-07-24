export interface ProfileActionState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string[] | undefined>;
}

export const INITIAL_PROFILE_STATE: ProfileActionState = {
  status: "idle",
};
