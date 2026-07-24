"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { LifecycleActionState } from "@/features/assignments/types/lifecycle-action-state";
import {
  completeDisposalSchema,
  disposalIdSchema,
  rejectDisposalSchema,
  requestDisposalSchema,
  reviewDisposalSchema,
} from "@/features/disposals/schemas/disposal";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

function failure(error?: { message: string }): LifecycleActionState {
  const expected = [
    "Asset is not eligible for disposal review",
    "An active disposal request already exists",
    "Assigned assets cannot enter disposal",
    "Pending disposal request not found",
    "Approved disposal request not found",
    "Disposal cannot complete with an active assignment",
  ];
  return {
    status: "error",
    message:
      (error && expected.find((item) => error.message.includes(item)))
      || "The disposal operation could not be completed.",
  };
}

export async function requestDisposalAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = requestDisposalSchema.safeParse({
    assetId: formData.get("assetId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Explain the disposal eligibility.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("request_asset_disposal", {
      p_asset_id: parsed.data.assetId,
      p_reason: parsed.data.reason,
    })
    .single();
  const created = data as { id?: string } | null;
  if (error || !created?.id) return failure(error ?? undefined);
  revalidatePath("/disposals");
  redirect(`/disposals/${created.id}`);
}

export async function approveDisposalAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = reviewDisposalSchema.safeParse({
    disposalId: formData.get("disposalId"),
    reviewNotes: formData.get("reviewNotes"),
  });
  if (!parsed.success) return failure();
  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_asset_disposal", {
    p_disposal_id: parsed.data.disposalId,
    p_review_notes: parsed.data.reviewNotes || null,
  });
  if (error) return failure(error);
  revalidatePath("/disposals");
  revalidatePath(`/disposals/${parsed.data.disposalId}`);
  return { status: "success", message: "Disposal approved. Completion is still required." };
}

export async function rejectDisposalAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = rejectDisposalSchema.safeParse({
    disposalId: formData.get("disposalId"),
    reviewNotes: formData.get("reviewNotes"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "A rejection reason is required.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("reject_asset_disposal", {
    p_disposal_id: parsed.data.disposalId,
    p_review_notes: parsed.data.reviewNotes,
  });
  if (error) return failure(error);
  revalidatePath("/disposals");
  revalidatePath(`/disposals/${parsed.data.disposalId}`);
  return { status: "success", message: "Disposal rejected." };
}

export async function completeDisposalAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = completeDisposalSchema.safeParse({
    disposalId: formData.get("disposalId"),
    disposalMethod: formData.get("disposalMethod"),
    proceeds: formData.get("proceeds"),
    referenceNumber: formData.get("referenceNumber"),
    completionNotes: formData.get("completionNotes"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Complete all required fields and type DISPOSE to confirm.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_asset_disposal", {
    p_disposal_id: parsed.data.disposalId,
    p_disposal_method: parsed.data.disposalMethod,
    p_proceeds: parsed.data.proceeds,
    p_reference_number: parsed.data.referenceNumber || null,
    p_completion_notes: parsed.data.completionNotes || null,
  });
  if (error) return failure(error);
  revalidatePath("/assets");
  revalidatePath("/disposals");
  revalidatePath(`/disposals/${parsed.data.disposalId}`);
  return { status: "success", message: "Asset permanently disposed." };
}

export async function cancelDisposalAction(formData: FormData) {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = disposalIdSchema.safeParse(formData.get("disposalId"));
  if (!parsed.success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_asset_disposal", {
    p_disposal_id: parsed.data,
  });
  if (error) {
    console.error("Disposal cancellation failed", { code: error.code });
    redirect(`/disposals/${parsed.data}?error=cancel`);
  }
  revalidatePath("/disposals");
  redirect("/disposals");
}
