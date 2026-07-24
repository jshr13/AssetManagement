import Decimal from "decimal.js";

export interface DepreciationInput {
  purchasePrice: string | number | null;
  salvageValue: string | number | null;
  usefulLifeMonths: number | null;
  depreciationStartDate: string | null;
  asOfDate?: string;
}

export interface DepreciationResult {
  calculable: boolean;
  reason: string | null;
  purchasePrice: string | null;
  salvageValue: string | null;
  depreciableAmount: string | null;
  monthlyDepreciation: string | null;
  accumulatedDepreciation: string | null;
  bookValue: string | null;
  completedMonths: number;
  remainingUsefulLifeMonths: number | null;
  fullyDepreciated: boolean;
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error("Dates must use YYYY-MM-DD.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const result = new Date(Date.UTC(year, month - 1, day));
  if (
    result.getUTCFullYear() !== year
    || result.getUTCMonth() !== month - 1
    || result.getUTCDate() !== day
  ) {
    throw new Error("Date is invalid.");
  }
  return result;
}

function completedCalendarMonths(start: Date, asOf: Date) {
  if (asOf < start) return 0;
  let months =
    (asOf.getUTCFullYear() - start.getUTCFullYear()) * 12
    + asOf.getUTCMonth()
    - start.getUTCMonth();
  const lastDayOfAsOfMonth = new Date(
    Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const anniversaryDay = Math.min(start.getUTCDate(), lastDayOfAsOfMonth);
  if (asOf.getUTCDate() < anniversaryDay) months -= 1;
  return Math.max(0, months);
}

function unavailable(reason: string): DepreciationResult {
  return {
    calculable: false,
    reason,
    purchasePrice: null,
    salvageValue: null,
    depreciableAmount: null,
    monthlyDepreciation: null,
    accumulatedDepreciation: null,
    bookValue: null,
    completedMonths: 0,
    remainingUsefulLifeMonths: null,
    fullyDepreciated: false,
  };
}

export function calculateStraightLineDepreciation(
  input: DepreciationInput,
): DepreciationResult {
  if (
    input.purchasePrice === null
    || input.salvageValue === null
    || input.usefulLifeMonths === null
    || input.depreciationStartDate === null
  ) {
    return unavailable("Complete all depreciation inputs to calculate book value.");
  }
  const purchasePrice = new Decimal(input.purchasePrice);
  const salvageValue = new Decimal(input.salvageValue);
  if (!purchasePrice.isFinite() || purchasePrice.isNegative()) {
    throw new Error("Purchase price must be a non-negative number.");
  }
  if (!salvageValue.isFinite() || salvageValue.isNegative()) {
    throw new Error("Salvage value must be a non-negative number.");
  }
  if (salvageValue.greaterThan(purchasePrice)) {
    throw new Error("Salvage value cannot exceed purchase price.");
  }
  if (!Number.isInteger(input.usefulLifeMonths) || input.usefulLifeMonths <= 0) {
    throw new Error("Useful life must be a positive whole number of months.");
  }

  const start = parseDate(input.depreciationStartDate);
  const asOf = parseDate(input.asOfDate ?? new Date().toISOString().slice(0, 10));
  const completedMonths = Math.min(
    completedCalendarMonths(start, asOf),
    input.usefulLifeMonths,
  );
  const depreciableAmount = purchasePrice.minus(salvageValue);
  const monthlyDepreciation = depreciableAmount.div(input.usefulLifeMonths);
  const accumulatedDepreciation = Decimal.min(
    depreciableAmount,
    monthlyDepreciation.times(completedMonths),
  );
  const bookValue = Decimal.max(
    salvageValue,
    purchasePrice.minus(accumulatedDepreciation),
  );

  return {
    calculable: true,
    reason: null,
    purchasePrice: purchasePrice.toFixed(2),
    salvageValue: salvageValue.toFixed(2),
    depreciableAmount: depreciableAmount.toFixed(2),
    monthlyDepreciation: monthlyDepreciation.toFixed(2),
    accumulatedDepreciation: accumulatedDepreciation.toFixed(2),
    bookValue: bookValue.toFixed(2),
    completedMonths,
    remainingUsefulLifeMonths: Math.max(
      0,
      input.usefulLifeMonths - completedMonths,
    ),
    fullyDepreciated:
      completedMonths >= input.usefulLifeMonths
      || bookValue.equals(salvageValue),
  };
}
