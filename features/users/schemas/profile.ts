import { z } from "zod";

import { PROFILE_ROLES } from "@/features/users/types/profile";

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  department: z
    .string()
    .trim()
    .max(120, "Department must be 120 characters or fewer.")
    .optional()
    .transform((value) => value || null),
});

export const adminProfileUpdateSchema = z.object({
  profileId: z.uuid("Invalid profile identifier."),
  role: z.enum(PROFILE_ROLES),
  isActive: z.boolean(),
});
