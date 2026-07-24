import { describe, expect, it } from "vitest";

import {
  loginSchema,
  registrationSchema,
} from "@/features/auth/schemas/auth";

describe("authentication schemas", () => {
  it("normalizes login emails", () => {
    const result = loginSchema.parse({
      email: " Person@Example.COM ",
      password: "secret",
    });

    expect(result.email).toBe("person@example.com");
  });

  it("rejects mismatched registration passwords", () => {
    const result = registrationSchema.safeParse({
      fullName: "Alex Rivera",
      email: "alex@example.com",
      password: "AssetFlow123",
      confirmPassword: "AssetFlow456",
      department: "",
    });

    expect(result.success).toBe(false);
  });

  it("accepts a valid registration without a department", () => {
    const result = registrationSchema.safeParse({
      fullName: "Alex Rivera",
      email: "alex@example.com",
      password: "AssetFlow123",
      confirmPassword: "AssetFlow123",
      department: "",
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.department).toBeUndefined();
  });
});
