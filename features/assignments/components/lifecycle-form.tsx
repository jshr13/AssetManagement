"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRightLeft, LoaderCircle, UserRoundPlus } from "lucide-react";

import {
  assignAssetAction,
  transferAssetAction,
} from "@/features/assignments/actions/assignments";
import { INITIAL_LIFECYCLE_STATE } from "@/features/assignments/types/lifecycle-action-state";
import type { Asset } from "@/features/assets/types/asset";
import type { Profile } from "@/features/users/types/profile";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function localDateTime() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function LifecycleForm({
  mode,
  asset,
  users,
  currentAssignee,
}: {
  mode: "assign" | "transfer";
  asset: Pick<Asset, "id" | "asset_code" | "asset_name">;
  users: Pick<Profile, "id" | "full_name" | "email" | "department">[];
  currentAssignee?: Pick<Profile, "id" | "full_name"> | null;
}) {
  const isTransfer = mode === "transfer";
  const [state, action, pending] = useActionState(
    isTransfer ? transferAssetAction : assignAssetAction,
    INITIAL_LIFECYCLE_STATE,
  );
  const eligibleUsers = users.filter((user) => user.id !== currentAssignee?.id);

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <div className="mb-2 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
          {isTransfer ? <ArrowRightLeft /> : <UserRoundPlus />}
        </div>
        <CardTitle>{isTransfer ? "Transfer asset" : "Assign asset"}</CardTitle>
        <CardDescription>
          {asset.asset_code} · {asset.asset_name}
          {currentAssignee
            ? ` · currently assigned to ${currentAssignee.full_name}`
            : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-5">
          <input name="assetId" type="hidden" value={asset.id} />
          {state.status === "error" && (
            <Alert variant="destructive">
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="target-user">
              {isTransfer ? "Transfer to" : "Assign to"}
            </Label>
            <Select name={isTransfer ? "toUserId" : "assignedTo"} required>
              <SelectTrigger id="target-user" className="w-full">
                <SelectValue placeholder="Select an active user" />
              </SelectTrigger>
              <SelectContent>
                {eligibleUsers.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.full_name} · {user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Only active profiles are eligible. Type a name while the menu is
              open to jump to a match.
            </p>
          </div>
          {!isTransfer && (
            <div className="space-y-2">
              <Label htmlFor="assignedAt">Assignment date and time</Label>
              <Input
                defaultValue={localDateTime()}
                id="assignedAt"
                name="assignedAt"
                required
                type="datetime-local"
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="expectedReturnDate">Expected return date</Label>
            <Input
              id="expectedReturnDate"
              name="expectedReturnDate"
              type="date"
            />
          </div>
          {isTransfer && (
            <div className="space-y-2">
              <Label htmlFor="reason">Transfer reason</Label>
              <Textarea id="reason" name="reason" required />
              {state.errors?.reason?.[0] && (
                <p className="text-xs text-destructive">
                  {state.errors.reason[0]}
                </p>
              )}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Link
              className={cn(buttonVariants({ variant: "outline" }))}
              href={`/assets/${asset.id}`}
            >
              Cancel
            </Link>
            <Button disabled={pending || eligibleUsers.length === 0} type="submit">
              {pending && <LoaderCircle className="animate-spin" />}
              {isTransfer ? "Confirm transfer" : "Confirm assignment"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
