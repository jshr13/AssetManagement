import { describe, expect, it } from "vitest";

import { assetInputSchema } from "@/features/assets/schemas/asset";

function validAsset() {
  return {
    assetCode: "LAP-001",
    assetName: "Engineering laptop",
    description: "",
    assetType: "Laptop",
    category: "Computing",
    brand: "Example",
    model: "Pro 14",
    serialNumber: "",
    condition: "Good",
    purchaseDate: "2026-01-01",
    purchasePrice: "120000.00",
    location: "Manila",
    notes: "",
    depreciationStartDate: "2026-01-01",
    usefulLifeMonths: "36",
    salvageValue: "12000.00",
    depreciationMethod: "Straight Line",
  };
}

describe("asset input schema", () => {
  it("accepts and normalizes a valid asset", () => {
    const result = assetInputSchema.parse(validAsset());

    expect(result.serialNumber).toBeNull();
    expect(result.purchasePrice).toBe("120000.00");
    expect(result.usefulLifeMonths).toBe(36);
  });

  it("rejects salvage value above purchase price", () => {
    const result = assetInputSchema.safeParse({
      ...validAsset(),
      salvageValue: "125000.00",
    });

    expect(result.success).toBe(false);
  });

  it("rejects zero useful life", () => {
    const result = assetInputSchema.safeParse({
      ...validAsset(),
      usefulLifeMonths: "0",
    });

    expect(result.success).toBe(false);
  });
});
