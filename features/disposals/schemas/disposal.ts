import { z } from "zod";

import { DISPOSAL_METHODS } from "@/features/disposals/types/disposal";

export const requestDisposalSchema = z.object({
  assetId: z.uuid(),
  reason: z.string().trim().min(5, "Explain why this asset is eligible.").max(2000),
});

export const reviewDisposalSchema = z.object({
  disposalId: z.uuid(),
  reviewNotes: z.string().trim().max(2000).optional(),
});

export const rejectDisposalSchema = reviewDisposalSchema.extend({
  reviewNotes: z.string().trim().min(3, "A rejection reason is required.").max(2000),
});

export const completeDisposalSchema = z.object({
  disposalId: z.uuid(),
  disposalMethod: z.enum(DISPOSAL_METHODS),
  proceeds: z.preprocess(
    (value) => (value === "" ? null : value),
    z.coerce.number().min(0).nullable(),
  ),
  referenceNumber: z.string().trim().max(200).optional(),
  completionNotes: z.string().trim().max(2000).optional(),
  confirmation: z.literal("DISPOSE"),
});

export const disposalIdSchema = z.uuid();
