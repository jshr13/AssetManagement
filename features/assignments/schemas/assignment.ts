import { z } from "zod";

const optionalDate = z.preprocess(
  (value) => (value === "" ? null : value),
  z.iso.date().nullable(),
);

export const assignmentSchema = z
  .object({
    assetId: z.uuid(),
    assignedTo: z.uuid("Select an active user."),
    assignedAt: z.iso.datetime({ local: true }),
    expectedReturnDate: optionalDate,
    notes: z.string().trim().max(2000).optional(),
  })
  .refine(
    (value) =>
      !value.expectedReturnDate ||
      value.expectedReturnDate >= value.assignedAt.slice(0, 10),
    {
      message: "Expected return cannot precede the assignment date.",
      path: ["expectedReturnDate"],
    },
  );

export const transferSchema = z.object({
  assetId: z.uuid(),
  toUserId: z.uuid("Select a different active user."),
  reason: z.string().trim().min(3, "A transfer reason is required.").max(500),
  notes: z.string().trim().max(2000).optional(),
  expectedReturnDate: optionalDate,
});
