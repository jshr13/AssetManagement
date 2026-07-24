"use client";

import { startTransition, useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { updateOwnProfileAction } from "@/features/users/actions/profile";
import { INITIAL_PROFILE_STATE } from "@/features/users/types/profile-action-state";
import { profileUpdateSchema } from "@/features/users/schemas/profile";
import type { CurrentProfile } from "@/features/users/types/profile";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ProfileFormValues {
  fullName: string;
  department: string;
}

export function ProfileForm({ profile }: { profile: CurrentProfile }) {
  const [state, formAction, pending] = useActionState(
    updateOwnProfileAction,
    INITIAL_PROFILE_STATE,
  );
  const form = useForm<ProfileFormValues>({
    defaultValues: {
      fullName: profile.full_name,
      department: profile.department ?? "",
    },
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedForm = event.currentTarget;
    const result = profileUpdateSchema.safeParse(form.getValues());

    form.clearErrors();
    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (field === "fullName" || field === "department") {
          form.setError(field, { message: issue.message });
        }
      });
      return;
    }

    startTransition(() => formAction(new FormData(submittedForm)));
  }

  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      {state.message && (
        <Alert variant={state.status === "error" ? "destructive" : "default"}>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="profile-email">Email address</Label>
        <Input id="profile-email" value={profile.email} disabled />
        <p className="text-xs text-muted-foreground">
          Email is synchronized with your authenticated account.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input
          id="fullName"
          aria-invalid={Boolean(form.formState.errors.fullName)}
          {...form.register("fullName")}
        />
        {form.formState.errors.fullName && (
          <p className="text-xs text-destructive">
            {form.formState.errors.fullName.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="department">Department</Label>
        <Input id="department" {...form.register("department")} />
        {form.formState.errors.department && (
          <p className="text-xs text-destructive">
            {form.formState.errors.department.message}
          </p>
        )}
      </div>
      <Button disabled={pending} type="submit">
        {pending && <LoaderCircle className="size-4 animate-spin" />}
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
