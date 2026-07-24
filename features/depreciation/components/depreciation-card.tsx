import { AlertTriangle, CheckCircle2, TrendingDown } from "lucide-react";

import type { Asset } from "@/features/assets/types/asset";
import { formatCurrency } from "@/features/assets/utils/format";
import { calculateStraightLineDepreciation } from "@/features/depreciation/utils/calculate";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}

export function DepreciationCard({ asset }: { asset: Asset }) {
  let result;
  try {
    result = calculateStraightLineDepreciation({
      purchasePrice: asset.purchase_price,
      salvageValue: asset.salvage_value,
      usefulLifeMonths: asset.useful_life_months,
      depreciationStartDate: asset.depreciation_start_date,
    });
  } catch {
    result = null;
  }

  if (!result?.calculable) {
    return (
      <Alert>
        <AlertTriangle />
        <AlertTitle>Depreciation unavailable</AlertTitle>
        <AlertDescription>
          {result?.reason ?? "The depreciation inputs are invalid."}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="size-5 text-primary" />
              Straight-line depreciation
            </CardTitle>
            <CardDescription>
              Based on completed calendar months in service.
            </CardDescription>
          </div>
          {result.fullyDepreciated && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              <CheckCircle2 className="size-3.5" />
              Fully depreciated
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Purchase price" value={formatCurrency(result.purchasePrice)} />
        <Metric label="Salvage value" value={formatCurrency(result.salvageValue)} />
        <Metric label="Monthly depreciation" value={formatCurrency(result.monthlyDepreciation)} />
        <Metric label="Accumulated depreciation" value={formatCurrency(result.accumulatedDepreciation)} />
        <Metric label="Current book value" value={formatCurrency(result.bookValue)} />
        <Metric label="Completed months" value={result.completedMonths} />
        <Metric label="Remaining useful life" value={`${result.remainingUsefulLifeMonths} months`} />
        <Metric label="Disposal indicator" value={result.fullyDepreciated ? "Eligible for review" : "Not fully depreciated"} />
      </CardContent>
    </Card>
  );
}
