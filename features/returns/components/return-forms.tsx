"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, LoaderCircle, RotateCcw, XCircle } from "lucide-react";

import { INITIAL_LIFECYCLE_STATE } from "@/features/assignments/types/lifecycle-action-state";
import type { Asset } from "@/features/assets/types/asset";
import {
  approveReturnAction,
  rejectReturnAction,
  requestReturnAction,
} from "@/features/returns/actions/returns";
import { ASSET_CONDITIONS } from "@/features/assets/types/asset";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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

function Feedback({
  state,
}: {
  state: { status: string; message?: string };
}) {
  return state.status === "idle" ? null : (
    <Alert variant={state.status === "error" ? "destructive" : "default"}>
      <AlertDescription>{state.message}</AlertDescription>
    </Alert>
  );
}

export function RequestReturnForm({
  asset,
}: {
  asset: Pick<Asset, "id" | "asset_code" | "asset_name">;
}) {
  const [state, action, pending] = useActionState(
    requestReturnAction,
    INITIAL_LIFECYCLE_STATE,
  );
  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <RotateCcw className="mb-2 size-8 text-primary" />
        <CardTitle>Request asset return</CardTitle>
        <CardDescription>
          {asset.asset_code} · {asset.asset_name}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-5">
          <input name="assetId" type="hidden" value={asset.id} />
          <Feedback state={state} />
          <div className="space-y-2">
            <Label htmlFor="requestNotes">Reason or notes</Label>
            <Textarea
              id="requestNotes"
              name="requestNotes"
              placeholder="Describe why the asset is being returned."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Link
              className={cn(buttonVariants({ variant: "outline" }))}
              href={`/assets/${asset.id}`}
            >
              Cancel
            </Link>
            <Button disabled={pending} type="submit">
              {pending && <LoaderCircle className="animate-spin" />}
              Submit request
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ReturnReviewForms({ returnId }: { returnId: string }) {
  const [approveState, approveAction, approvePending] = useActionState(
    approveReturnAction,
    INITIAL_LIFECYCLE_STATE,
  );
  const [rejectState, rejectAction, rejectPending] = useActionState(
    rejectReturnAction,
    INITIAL_LIFECYCLE_STATE,
  );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CheckCircle2 className="size-7 text-emerald-600" />
          <CardTitle>Approve and complete</CardTitle>
          <CardDescription>
            This closes the assignment and updates the asset condition.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={approveAction} className="space-y-4">
            <input name="returnId" type="hidden" value={returnId} />
            <Feedback state={approveState} />
            <div className="space-y-2">
              <Label htmlFor="returnCondition">Returned condition</Label>
              <Select name="returnCondition" required>
                <SelectTrigger id="returnCondition" className="w-full">
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  {ASSET_CONDITIONS.map((condition) => (
                    <SelectItem key={condition} value={condition}>
                      {condition}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-start gap-3">
              <Checkbox id="requiresMaintenance" name="requiresMaintenance" />
              <Label htmlFor="requiresMaintenance">
                Route asset to maintenance or inspection
              </Label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="approvalNotes">Review notes</Label>
              <Textarea id="approvalNotes" name="reviewNotes" />
            </div>
            <Button className="w-full" disabled={approvePending} type="submit">
              {approvePending && <LoaderCircle className="animate-spin" />}
              Approve return
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <XCircle className="size-7 text-destructive" />
          <CardTitle>Reject request</CardTitle>
          <CardDescription>
            The asset returns to Assigned and the assignment stays active.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={rejectAction} className="space-y-4">
            <input name="returnId" type="hidden" value={returnId} />
            <Feedback state={rejectState} />
            <div className="space-y-2">
              <Label htmlFor="rejectionNotes">Rejection reason</Label>
              <Textarea id="rejectionNotes" name="reviewNotes" required />
            </div>
            <Button
              className="w-full"
              disabled={rejectPending}
              type="submit"
              variant="destructive"
            >
              {rejectPending && <LoaderCircle className="animate-spin" />}
              Reject return
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
