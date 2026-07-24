import { describe, expect, it } from "vitest";

import { getSafeRedirect } from "@/lib/auth/redirect";

describe("safe redirects", () => {
  it("keeps an internal path and query", () => {
    expect(getSafeRedirect("/assets?status=Assigned")).toBe(
      "/assets?status=Assigned",
    );
  });

  it("rejects protocol-relative and external destinations", () => {
    expect(getSafeRedirect("//attacker.example")).toBe("/dashboard");
    expect(getSafeRedirect("https://attacker.example")).toBe("/dashboard");
  });
});
