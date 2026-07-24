"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  assignmentSchema,
  transferSchema,
} from "@/features/assignments/schemas/assignment";
import type { LifecycleActionState } from "@/features/assignments/types/lifecycle-action-state";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

function databaseMessage(error: { message: string }) {
  const safeMessages = [
    "Only an active Available asset can be assigned",
    "The selected user is not active",
    "Expected return date cannot precede assignment date",
    "Asset is not eligible for transfer",
    "Asset cannot be transferred while a return is pending",
    "Asset is already assigned to this user",
  ];
  return safeMessages.find((message) => error.message.includes(message))
    ?? "The lifecycle operation could not be completed.";
}

export async function assignAssetAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = assignmentSchema.safeParse({
    assetId: formData.get("assetId"),
    assignedTo: formData.get("assignedTo"),
    assignedAt: formData.get("assignedAt"),
    expectedReturnDate: formData.get("expectedReturnDate"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the assignment details.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("assign_asset", {
    p_asset_id: parsed.data.assetId,
    p_assigned_to: parsed.data.assignedTo,
    p_assigned_at: new Date(parsed.data.assignedAt).toISOString(),
    p_expected_return_date: parsed.data.expectedReturnDate,
    p_notes: parsed.data.notes || null,
  });
  if (error) {
    console.error("Asset assignment failed", { code: error.code });
    return { status: "error", message: databaseMessage(error) };
  }

  revalidatePath("/assets");
  revalidatePath("/assignments");
  redirect(`/assets/${parsed.data.assetId}`);
}

export async function transferAssetAction(
  _state: LifecycleActionState,
  formData: FormData,
): Promise<LifecycleActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = transferSchema.safeParse({
    assetId: formData.get("assetId"),
    toUserId: formData.get("toUserId"),
    reason: formData.get("reason"),
    notes: formData.get("notes"),
    expectedReturnDate: formData.get("expectedReturnDate"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the transfer details.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("transfer_asset", {
    p_asset_id: parsed.data.assetId,
    p_to_user_id: parsed.data.toUserId,
    p_reason: parsed.data.reason,
    p_notes: parsed.data.notes || null,
    p_expected_return_date: parsed.data.expectedReturnDate,
  });
  if (error) {
    console.error("Asset transfer failed", { code: error.code });
    return { status: "error", message: databaseMessage(error) };
  }

  revalidatePath("/assets");
  revalidatePath("/assignments");
  redirect(`/assets/${parsed.data.assetId}`);
}
