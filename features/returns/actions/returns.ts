"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { LifecycleActionState } from "@/features/assignments/types/lifecycle-action-state";
import {
  approveReturnSchema,
  rejectReturnSchema,
  requestReturnSchema,
  returnIdSchema,
} from "@/features/returns/schemas/return";
import { requireProfile, requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

function errorState(error: { message: string }): LifecycleActionState {
  const allowed = [
    "Asset is not eligible for return",
    "A return request is already pending",
    "Pending return request not found",
    "Asset is no longer awaiting return",
  ];
  return {
    status: "error",
    message:
      allowed.find((message) => error.message.includes(message))
      ?? "The return operation could not be completed.",
  };
}

export async function requestReturnAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireProfile();
  const parsed = requestReturnSchema.safeParse({
    assetId: formData.get("assetId"),
    requestNotes: formData.get("requestNotes"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the return request.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("request_asset_return", {
      p_asset_id: parsed.data.assetId,
      p_request_notes: parsed.data.requestNotes || null,
    })
    .single();
  const created = data as { id?: string } | null;
  if (error || !created?.id) return error ? errorState(error) : {
    status: "error",
    message: "The return request could not be created.",
  };
  revalidatePath("/assets");
  revalidatePath("/returns");
  redirect(`/returns/${created.id}`);
}

export async function approveReturnAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = approveReturnSchema.safeParse({
    returnId: formData.get("returnId"),
    returnCondition: formData.get("returnCondition"),
    requiresMaintenance: formData.get("requiresMaintenance") === "on",
    reviewNotes: formData.get("reviewNotes"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the approval details.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_asset_return", {
    p_return_id: parsed.data.returnId,
    p_return_condition: parsed.data.returnCondition,
    p_requires_maintenance: parsed.data.requiresMaintenance,
    p_review_notes: parsed.data.reviewNotes || null,
  });
  if (error) return errorState(error);
  revalidatePath("/assets");
  revalidatePath("/assignments");
  revalidatePath("/returns");
  revalidatePath(`/returns/${parsed.data.returnId}`);
  return { status: "success", message: "Return approved and completed." };
}

export async function rejectReturnAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = rejectReturnSchema.safeParse({
    returnId: formData.get("returnId"),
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
  const { error } = await supabase.rpc("reject_asset_return", {
    p_return_id: parsed.data.returnId,
    p_review_notes: parsed.data.reviewNotes,
  });
  if (error) return errorState(error);
  revalidatePath("/assets");
  revalidatePath("/returns");
  revalidatePath(`/returns/${parsed.data.returnId}`);
  return { status: "success", message: "Return rejected; assignment remains active." };
}

export async function cancelReturnAction(formData: FormData) {
  await requireProfile();
  const parsed = returnIdSchema.safeParse(formData.get("returnId"));
  if (!parsed.success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_asset_return", {
    p_return_id: parsed.data,
  });
  if (error) {
    console.error("Return cancellation failed", { code: error.code });
    redirect(`/returns/${parsed.data}?error=cancel`);
  }
  revalidatePath("/assets");
  revalidatePath("/returns");
  redirect("/returns");
}
