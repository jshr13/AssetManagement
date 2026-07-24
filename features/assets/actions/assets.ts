"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  archiveAssetSchema,
  assetIdSchema,
  assetInputSchema,
  type ValidatedAssetInput,
} from "@/features/assets/schemas/asset";
import type { AssetActionState } from "@/features/assets/types/asset-action-state";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

function parseAssetForm(formData: FormData) {
  return assetInputSchema.safeParse({
    assetCode: formData.get("assetCode"),
    assetName: formData.get("assetName"),
    description: formData.get("description"),
    assetType: formData.get("assetType"),
    category: formData.get("category"),
    brand: formData.get("brand"),
    model: formData.get("model"),
    serialNumber: formData.get("serialNumber"),
    condition: formData.get("condition"),
    purchaseDate: formData.get("purchaseDate"),
    purchasePrice: formData.get("purchasePrice"),
    location: formData.get("location"),
    notes: formData.get("notes"),
    depreciationStartDate: formData.get("depreciationStartDate"),
    usefulLifeMonths: formData.get("usefulLifeMonths"),
    salvageValue: formData.get("salvageValue"),
    depreciationMethod: formData.get("depreciationMethod"),
  });
}

function rpcValues(data: ValidatedAssetInput) {
  return {
    p_asset_code: data.assetCode,
    p_asset_name: data.assetName,
    p_description: data.description ?? "",
    p_asset_type: data.assetType,
    p_category: data.category,
    p_brand: data.brand ?? "",
    p_model: data.model ?? "",
    p_serial_number: data.serialNumber ?? "",
    p_condition: data.condition,
    p_purchase_date: data.purchaseDate,
    p_purchase_price:
      data.purchasePrice === null ? null : Number(data.purchasePrice),
    p_location: data.location ?? "",
    p_notes: data.notes ?? "",
    p_depreciation_start_date: data.depreciationStartDate,
    p_useful_life_months: data.usefulLifeMonths,
    p_salvage_value: Number(data.salvageValue),
    p_depreciation_method: data.depreciationMethod,
  };
}

function assetError(error: { code?: string; message: string }) {
  if (error.code === "23505") {
    return "Asset code and serial number must be unique.";
  }
  if (error.code === "23514" || error.code === "22023") {
    return error.message;
  }
  return "The asset could not be saved.";
}

export async function createAssetAction(
  _state: AssetActionState,
  formData: FormData,
): Promise<AssetActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = parseAssetForm(formData);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted asset fields.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("create_asset", rpcValues(parsed.data))
    .single();

  const createdAsset = data as { id?: string } | null;

  if (error || !createdAsset?.id) {
    console.error("Asset creation failed", { code: error?.code });
    return {
      status: "error",
      message: error ? assetError(error) : "The asset could not be created.",
    };
  }

  revalidatePath("/assets");
  redirect(`/assets/${createdAsset.id}`);
}

export async function updateAssetAction(
  _state: AssetActionState,
  formData: FormData,
): Promise<AssetActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const id = assetIdSchema.safeParse(formData.get("assetId"));
  const parsed = parseAssetForm(formData);

  if (!id.success || !parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted asset fields.",
      errors: parsed.success ? undefined : parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_asset", {
    p_asset_id: id.data,
    ...rpcValues(parsed.data),
  });

  if (error) {
    console.error("Asset update failed", { code: error.code });
    return { status: "error", message: assetError(error) };
  }

  revalidatePath("/assets");
  revalidatePath(`/assets/${id.data}`);
  return { status: "success", message: "Asset updated." };
}

export async function archiveAssetAction(
  _state: AssetActionState,
  formData: FormData,
): Promise<AssetActionState> {
  await requireRole(["Admin", "Asset Manager"]);
  const parsed = archiveAssetSchema.safeParse({
    assetId: formData.get("assetId"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "A valid archive reason is required.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("archive_asset", {
    p_asset_id: parsed.data.assetId,
    p_reason: parsed.data.reason,
  });

  if (error) {
    console.error("Asset archive failed", { code: error.code });
    return { status: "error", message: assetError(error) };
  }

  revalidatePath("/assets");
  revalidatePath(`/assets/${parsed.data.assetId}`);
  return { status: "success", message: "Asset archived." };
}
