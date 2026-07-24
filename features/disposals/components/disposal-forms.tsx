"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, LoaderCircle, ShieldAlert, Trash2, XCircle } from "lucide-react";

import { INITIAL_LIFECYCLE_STATE } from "@/features/assignments/types/lifecycle-action-state";
import type { Asset } from "@/features/assets/types/asset";
import { formatCurrency } from "@/features/assets/utils/format";
import { calculateStraightLineDepreciation } from "@/features/depreciation/utils/calculate";
import {
  approveDisposalAction,
  completeDisposalAction,
  rejectDisposalAction,
  requestDisposalAction,
} from "@/features/disposals/actions/disposals";
import { DISPOSAL_METHODS } from "@/features/disposals/types/disposal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function Feedback({ state }: { state: { status: string; message?: string } }) {
  return state.status === "idle" ? null : (
    <Alert variant={state.status === "error" ? "destructive" : "default"}>
      <AlertDescription>{state.message}</AlertDescription>
    </Alert>
  );
}

export function RequestDisposalForm({ asset }: { asset: Asset }) {
  const [state, action, pending] = useActionState(
    requestDisposalAction,
    INITIAL_LIFECYCLE_STATE,
  );
  const depreciation = calculateStraightLineDepreciation({
    purchasePrice: asset.purchase_price,
    salvageValue: asset.salvage_value,
    usefulLifeMonths: asset.useful_life_months,
    depreciationStartDate: asset.depreciation_start_date,
  });
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card>
        <CardHeader>
          <Trash2 className="size-8 text-primary" />
          <CardTitle>Request disposal review</CardTitle>
          <CardDescription>{asset.asset_code} · {asset.asset_name}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <p className="text-sm">Status: <strong>{asset.status}</strong></p>
          <p className="text-sm">Condition: <strong>{asset.condition}</strong></p>
          <p className="text-sm">Purchase: <strong>{formatCurrency(asset.purchase_price)}</strong></p>
          <p className="text-sm">Book value: <strong>{formatCurrency(depreciation.bookValue)}</strong></p>
          <p className="text-sm">Remaining life: <strong>{depreciation.remainingUsefulLifeMonths ?? "—"} months</strong></p>
          <p className="text-sm">Fully depreciated: <strong>{depreciation.fullyDepreciated ? "Yes" : "No"}</strong></p>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <form action={action} className="space-y-4">
            <input name="assetId" type="hidden" value={asset.id} />
            <Feedback state={state} />
            <div className="space-y-2">
              <Label htmlFor="reason">Eligibility and reason</Label>
              <Textarea
                id="reason"
                name="reason"
                placeholder="Fully depreciated, obsolete, damaged beyond repair, retired, or another documented reason."
                required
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
                Submit for review
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function DisposalReviewForms({
  disposalId,
  status,
}: {
  disposalId: string;
  status: "Pending" | "Approved";
}) {
  const [approveState, approveAction, approvePending] = useActionState(
    approveDisposalAction,
    INITIAL_LIFECYCLE_STATE,
  );
  const [rejectState, rejectAction, rejectPending] = useActionState(
    rejectDisposalAction,
    INITIAL_LIFECYCLE_STATE,
  );
  const [completeState, completeAction, completePending] = useActionState(
    completeDisposalAction,
    INITIAL_LIFECYCLE_STATE,
  );

  if (status === "Approved") {
    return (
      <Card className="border-destructive/30">
        <CardHeader>
          <ShieldAlert className="size-8 text-destructive" />
          <CardTitle>Complete disposal</CardTitle>
          <CardDescription>
            This is irreversible. The asset becomes terminally Disposed and can
            never be assigned, returned, transferred, or ordinarily edited.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={completeAction} className="grid gap-4 sm:grid-cols-2">
            <input name="disposalId" type="hidden" value={disposalId} />
            <div className="sm:col-span-2"><Feedback state={completeState} /></div>
            <div className="space-y-2">
              <Label htmlFor="disposalMethod">Method</Label>
              <Select name="disposalMethod" required>
                <SelectTrigger id="disposalMethod" className="w-full">
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  {DISPOSAL_METHODS.map((method) => (
                    <SelectItem key={method} value={method}>{method}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="proceeds">Proceeds</Label>
              <Input id="proceeds" min="0" name="proceeds" step="0.01" type="number" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="referenceNumber">Reference number</Label>
              <Input id="referenceNumber" name="referenceNumber" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmation">Type DISPOSE to confirm</Label>
              <Input id="confirmation" name="confirmation" required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="completionNotes">Completion notes</Label>
              <Textarea id="completionNotes" name="completionNotes" />
            </div>
            <Button
              className="sm:col-span-2"
              disabled={completePending}
              type="submit"
              variant="destructive"
            >
              {completePending && <LoaderCircle className="animate-spin" />}
              Permanently dispose asset
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CheckCircle2 className="size-7 text-emerald-600" />
          <CardTitle>Approve request</CardTitle>
          <CardDescription>Approval does not dispose the asset.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={approveAction} className="space-y-4">
            <input name="disposalId" type="hidden" value={disposalId} />
            <Feedback state={approveState} />
            <Textarea name="reviewNotes" placeholder="Review notes" />
            <Button className="w-full" disabled={approvePending} type="submit">
              {approvePending && <LoaderCircle className="animate-spin" />}Approve
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <XCircle className="size-7 text-destructive" />
          <CardTitle>Reject request</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={rejectAction} className="space-y-4">
            <input name="disposalId" type="hidden" value={disposalId} />
            <Feedback state={rejectState} />
            <Textarea name="reviewNotes" placeholder="Required rejection reason" required />
            <Button
              className="w-full"
              disabled={rejectPending}
              type="submit"
              variant="destructive"
            >
              {rejectPending && <LoaderCircle className="animate-spin" />}Reject
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
