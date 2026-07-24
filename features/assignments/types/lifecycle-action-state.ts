export interface LifecycleActionState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string[] | undefined>;
}

export const INITIAL_LIFECYCLE_STATE: LifecycleActionState = {
  status: "idle",
};
