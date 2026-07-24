import { describe, expect, it } from "vitest";

import { calculateStraightLineDepreciation } from "./calculate";

const base = {
  purchasePrice: "1200.00",
  salvageValue: "0.00",
  usefulLifeMonths: 12,
  depreciationStartDate: "2025-01-15",
};

describe("calculateStraightLineDepreciation", () => {
  it("calculates normal straight-line depreciation with zero salvage", () => {
    const result = calculateStraightLineDepreciation({
      ...base,
      asOfDate: "2025-07-15",
    });
    expect(result.completedMonths).toBe(6);
    expect(result.monthlyDepreciation).toBe("100.00");
    expect(result.accumulatedDepreciation).toBe("600.00");
    expect(result.bookValue).toBe("600.00");
  });

  it("honors non-zero salvage and floors book value", () => {
    const result = calculateStraightLineDepreciation({
      ...base,
      salvageValue: "200.00",
      asOfDate: "2027-01-15",
    });
    expect(result.accumulatedDepreciation).toBe("1000.00");
    expect(result.bookValue).toBe("200.00");
    expect(result.fullyDepreciated).toBe(true);
  });

  it("does not depreciate an asset that is not yet in service", () => {
    const result = calculateStraightLineDepreciation({
      ...base,
      asOfDate: "2024-12-31",
    });
    expect(result.completedMonths).toBe(0);
    expect(result.bookValue).toBe("1200.00");
  });

  it("uses completed calendar months including end-of-month anniversaries", () => {
    const result = calculateStraightLineDepreciation({
      ...base,
      depreciationStartDate: "2025-01-31",
      asOfDate: "2025-02-28",
    });
    expect(result.completedMonths).toBe(1);
  });

  it("returns a safe unavailable result for missing data", () => {
    const result = calculateStraightLineDepreciation({
      ...base,
      purchasePrice: null,
    });
    expect(result.calculable).toBe(false);
    expect(result.bookValue).toBeNull();
  });

  it("rejects invalid monetary and useful-life inputs", () => {
    expect(() =>
      calculateStraightLineDepreciation({
        ...base,
        salvageValue: "1300",
      }),
    ).toThrow("Salvage value cannot exceed purchase price");
    expect(() =>
      calculateStraightLineDepreciation({
        ...base,
        usefulLifeMonths: 0,
      }),
    ).toThrow("Useful life");
  });
});
