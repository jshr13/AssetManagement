import { z } from "zod";

import { ASSET_CONDITIONS } from "@/features/assets/types/asset";

export const requestReturnSchema = z.object({
  assetId: z.uuid(),
  requestNotes: z.string().trim().max(2000).optional(),
});

export const approveReturnSchema = z.object({
  returnId: z.uuid(),
  returnCondition: z.enum(ASSET_CONDITIONS),
  requiresMaintenance: z.coerce.boolean(),
  reviewNotes: z.string().trim().max(2000).optional(),
});

export const rejectReturnSchema = z.object({
  returnId: z.uuid(),
  reviewNotes: z.string().trim().min(3, "A rejection reason is required.").max(2000),
});

export const returnIdSchema = z.uuid();
