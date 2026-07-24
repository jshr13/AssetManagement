"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";

import { adminUpdateProfileAction } from "@/features/users/actions/profile";
import { INITIAL_PROFILE_STATE } from "@/features/users/types/profile-action-state";
import {
  PROFILE_ROLES,
  type Profile,
  type ProfileRole,
} from "@/features/users/types/profile";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function UserAccessForm({ profile }: { profile: Profile }) {
  const [role, setRole] = useState<ProfileRole>(profile.role);
  const [active, setActive] = useState(profile.is_active);
  const [state, formAction, pending] = useActionState(
    adminUpdateProfileAction,
    INITIAL_PROFILE_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formRef.current) return;
    startTransition(() => formAction(new FormData(formRef.current!)));
  }

  return (
    <form className="space-y-5" onSubmit={submit} ref={formRef}>
      {state.message && (
        <Alert variant={state.status === "error" ? "destructive" : "default"}>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <input name="profileId" type="hidden" value={profile.id} />
      <input name="role" type="hidden" value={role} />
      <input name="isActive" type="hidden" value={String(active)} />
      <div className="space-y-2">
        <Label htmlFor="role-trigger">Role</Label>
        <Select
          value={role}
          onValueChange={(value) => setRole(value as ProfileRole)}
        >
          <SelectTrigger className="w-full" id="role-trigger">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROFILE_ROLES.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-3 rounded-lg border p-3">
        <Checkbox
          checked={active}
          id="profile-active"
          onCheckedChange={(checked) => setActive(checked === true)}
        />
        <Label className="flex-1" htmlFor="profile-active">
          Active account
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
            Inactive users cannot access protected application pages.
          </span>
        </Label>
      </div>
      <Button disabled={pending} type="submit">
        {pending && <LoaderCircle className="size-4 animate-spin" />}
        {pending ? "Saving…" : "Update access"}
      </Button>
    </form>
  );
}
