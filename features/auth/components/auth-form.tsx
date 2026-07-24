"use client";

import { startTransition, useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { loginAction, registerAction } from "@/features/auth/actions/auth";
import {
  loginSchema,
  registrationSchema,
} from "@/features/auth/schemas/auth";
import { INITIAL_AUTH_STATE } from "@/features/auth/types/auth-action-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "login" | "register";
interface AuthValues {
  fullName: string;
  email: string;
  department: string;
  password: string;
  confirmPassword: string;
  next?: string;
}

function FieldError({ messages }: { messages?: string[] }) {
  return messages?.[0] ? (
    <p className="text-xs text-destructive">{messages[0]}</p>
  ) : null;
}

export function AuthForm({
  mode,
  next,
}: {
  mode: AuthMode;
  next?: string;
}) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction, pending] = useActionState(
    action,
    INITIAL_AUTH_STATE,
  );
  const form = useForm<AuthValues>({
    defaultValues: {
      fullName: "",
      email: "",
      department: "",
      password: "",
      confirmPassword: "",
      next,
    },
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedForm = event.currentTarget;
    const values = form.getValues();
    const result =
      mode === "login"
        ? loginSchema.safeParse(values)
        : registrationSchema.safeParse(values);

    form.clearErrors();
    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (typeof field === "string" && field in values) {
          form.setError(field as keyof AuthValues, { message: issue.message });
        }
      });
      return;
    }

    startTransition(() => formAction(new FormData(submittedForm)));
  }

  const localError = (name: keyof AuthValues) =>
    form.formState.errors[name]?.message;
  const serverError = (name: string) => state.errors?.[name];

  return (
    <form
      className="space-y-4"
      onSubmit={submit}
      noValidate
    >
      {state.message && (
        <Alert variant={state.status === "error" ? "destructive" : "default"}>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      {mode === "register" && (
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            autoComplete="name"
            aria-invalid={Boolean(
              localError("fullName") || serverError("fullName"),
            )}
            {...form.register("fullName")}
          />
          <FieldError
            messages={
              localError("fullName")
                ? [String(localError("fullName"))]
                : serverError("fullName")
            }
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(localError("email") || serverError("email"))}
          {...form.register("email")}
        />
        <FieldError
          messages={
            localError("email")
              ? [String(localError("email"))]
              : serverError("email")
          }
        />
      </div>

      {mode === "register" && (
        <div className="space-y-2">
          <Label htmlFor="department">Department (optional)</Label>
          <Input
            id="department"
            autoComplete="organization"
            {...form.register("department")}
          />
          <FieldError
            messages={
              localError("department")
                ? [String(localError("department"))]
                : serverError("department")
            }
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          aria-invalid={Boolean(
            localError("password") || serverError("password"),
          )}
          {...form.register("password")}
        />
        <FieldError
          messages={
            localError("password")
              ? [String(localError("password"))]
              : serverError("password")
          }
        />
      </div>

      {mode === "register" && (
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(
              localError("confirmPassword") ||
                serverError("confirmPassword"),
            )}
            {...form.register("confirmPassword")}
          />
          <FieldError
            messages={
              localError("confirmPassword")
                ? [String(localError("confirmPassword"))]
                : serverError("confirmPassword")
            }
          />
        </div>
      )}

      {next && <input name="next" type="hidden" value={next} />}

      <Button className="w-full" disabled={pending} type="submit">
        {pending && <LoaderCircle className="size-4 animate-spin" />}
        {pending
          ? mode === "login"
            ? "Signing in…"
            : "Creating account…"
          : mode === "login"
            ? "Sign in"
            : "Create account"}
      </Button>
    </form>
  );
}
