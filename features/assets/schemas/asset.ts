import Decimal from "decimal.js";
import { z } from "zod";

import { ASSET_CONDITIONS } from "@/features/assets/types/asset";

const optionalText = (maximum: number) =>
  z
    .string()
    .trim()
    .max(maximum, `Must be ${maximum} characters or fewer.`)
    .optional()
    .transform((value) => value || null);

const moneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}(?:\.\d{1,2})?$/, "Enter a non-negative amount with up to 2 decimals.")
  .transform((value) => new Decimal(value).toFixed(2));

const optionalMoneySchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || null)
  .refine(
    (value) =>
      value === null || /^\d{1,10}(?:\.\d{1,2})?$/.test(value),
    "Enter a non-negative amount with up to 2 decimals.",
  )
  .transform((value) =>
    value === null ? null : new Decimal(value).toFixed(2),
  );

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || null)
  .refine(
    (value) => value === null || /^\d{4}-\d{2}-\d{2}$/.test(value),
    "Enter a valid date.",
  );

export const assetInputSchema = z
  .object({
    assetCode: z
      .string()
      .trim()
      .min(1, "Asset code is required.")
      .max(64, "Asset code must be 64 characters or fewer."),
    assetName: z
      .string()
      .trim()
      .min(1, "Asset name is required.")
      .max(160, "Asset name must be 160 characters or fewer."),
    description: optionalText(1000),
    assetType: z
      .string()
      .trim()
      .min(1, "Asset type is required.")
      .max(100),
    category: z
      .string()
      .trim()
      .min(1, "Category is required.")
      .max(100),
    brand: optionalText(100),
    model: optionalText(100),
    serialNumber: optionalText(160),
    condition: z.enum(ASSET_CONDITIONS),
    purchaseDate: optionalDate,
    purchasePrice: optionalMoneySchema,
    location: optionalText(160),
    notes: optionalText(2000),
    depreciationStartDate: optionalDate,
    usefulLifeMonths: z
      .string()
      .trim()
      .optional()
      .transform((value) => value || null)
      .refine(
        (value) =>
          value === null ||
          (/^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 1200),
        "Useful life must be between 1 and 1200 months.",
      )
      .transform((value) => (value === null ? null : Number(value))),
    salvageValue: moneySchema,
    depreciationMethod: z.literal("Straight Line"),
  })
  .superRefine((data, context) => {
    if (
      data.purchasePrice === null &&
      !new Decimal(data.salvageValue).isZero()
    ) {
      context.addIssue({
        code: "custom",
        path: ["salvageValue"],
        message: "Salvage value requires a purchase price.",
      });
    }

    if (
      data.purchasePrice !== null &&
      new Decimal(data.salvageValue).greaterThan(data.purchasePrice)
    ) {
      context.addIssue({
        code: "custom",
        path: ["salvageValue"],
        message: "Salvage value cannot exceed purchase price.",
      });
    }
  });

export const assetIdSchema = z.uuid("Invalid asset identifier.");

export const archiveAssetSchema = z.object({
  assetId: assetIdSchema,
  reason: z
    .string()
    .trim()
    .min(5, "Provide an archive reason of at least 5 characters.")
    .max(500),
});

export type AssetInput = z.input<typeof assetInputSchema>;
export type ValidatedAssetInput = z.output<typeof assetInputSchema>;
