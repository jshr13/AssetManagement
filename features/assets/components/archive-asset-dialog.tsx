"use client";

import { useActionState, useState } from "react";
import { Archive, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { archiveAssetAction } from "@/features/assets/actions/assets";
import {
  INITIAL_ASSET_STATE,
  type AssetActionState,
} from "@/features/assets/types/asset-action-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ArchiveAssetDialog({
  assetId,
  assetCode,
}: {
  assetId: string;
  assetCode: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: AssetActionState, formData: FormData) => {
      const result = await archiveAssetAction(previous, formData);
      if (result.status === "success") {
        toast.success(result.message);
        setOpen(false);
      }
      if (result.status === "error") toast.error(result.message);
      return result;
    },
    INITIAL_ASSET_STATE,
  );

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={<Button variant="outline" disabled={pending} />}
      >
        <Archive className="size-4" />
        Archive
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form action={action}>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <Archive />
            </AlertDialogMedia>
            <AlertDialogTitle>Archive {assetCode}?</AlertDialogTitle>
            <AlertDialogDescription>
              Archived assets are removed from the active inventory. Their
              lifecycle and audit history remains available.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4 space-y-2">
            <Label htmlFor="archive-reason">Reason</Label>
            <Textarea
              id="archive-reason"
              name="reason"
              placeholder="Why is this asset being archived?"
              required
            />
            {state.errors?.reason?.[0] && (
              <p className="text-xs text-destructive">
                {state.errors.reason[0]}
              </p>
            )}
          </div>
          <input name="assetId" type="hidden" value={assetId} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              type="submit"
              variant="destructive"
            >
              {pending && <LoaderCircle className="size-4 animate-spin" />}
              Archive asset
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
