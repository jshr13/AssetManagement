export interface AuthActionState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string[] | undefined>;
}

export const INITIAL_AUTH_STATE: AuthActionState = {
  status: "idle",
};
