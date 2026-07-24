import { describe, expect, it } from "vitest";

import {
  canManageAssets,
  canManageDisposals,
  canManageUsers,
  isManager,
} from "@/lib/permissions";

describe("permission helpers", () => {
  it("limits user management to Admins", () => {
    expect(canManageUsers("Admin")).toBe(true);
    expect(canManageUsers("Asset Manager")).toBe(false);
    expect(canManageUsers("User")).toBe(false);
  });

  it("allows operational managers to manage assets and disposals", () => {
    expect(isManager("Admin")).toBe(true);
    expect(isManager("Asset Manager")).toBe(true);
    expect(canManageAssets("User")).toBe(false);
    expect(canManageDisposals("User")).toBe(false);
  });
});
