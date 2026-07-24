"use client";

import { startTransition, useActionState, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import {
  createAssetAction,
  updateAssetAction,
} from "@/features/assets/actions/assets";
import { INITIAL_ASSET_STATE } from "@/features/assets/types/asset-action-state";
import { assetInputSchema } from "@/features/assets/schemas/asset";
import {
  ASSET_CONDITIONS,
  type Asset,
  type AssetCondition,
} from "@/features/assets/types/asset";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface AssetFormValues {
  assetCode: string;
  assetName: string;
  description: string;
  assetType: string;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  condition: AssetCondition;
  purchaseDate: string;
  purchasePrice: string;
  location: string;
  notes: string;
  depreciationStartDate: string;
  usefulLifeMonths: string;
  salvageValue: string;
  depreciationMethod: "Straight Line";
}

function initialValues(asset?: Asset): AssetFormValues {
  return {
    assetCode: asset?.asset_code ?? "",
    assetName: asset?.asset_name ?? "",
    description: asset?.description ?? "",
    assetType: asset?.asset_type ?? "",
    category: asset?.category ?? "",
    brand: asset?.brand ?? "",
    model: asset?.model ?? "",
    serialNumber: asset?.serial_number ?? "",
    condition: asset?.condition ?? "Good",
    purchaseDate: asset?.purchase_date ?? "",
    purchasePrice:
      asset?.purchase_price === null || asset?.purchase_price === undefined
        ? ""
        : String(asset.purchase_price),
    location: asset?.location ?? "",
    notes: asset?.notes ?? "",
    depreciationStartDate: asset?.depreciation_start_date ?? "",
    usefulLifeMonths: asset?.useful_life_months
      ? String(asset.useful_life_months)
      : "",
    salvageValue: String(asset?.salvage_value ?? 0),
    depreciationMethod: "Straight Line",
  };
}

function FormError({
  local,
  server,
}: {
  local?: string;
  server?: string[];
}) {
  const message = local ?? server?.[0];
  return message ? (
    <p className="text-xs text-destructive">{message}</p>
  ) : null;
}

export function AssetForm({
  asset,
  mode,
}: {
  asset?: Asset;
  mode: "create" | "edit";
}) {
  const action = mode === "create" ? createAssetAction : updateAssetAction;
  const [state, formAction, pending] = useActionState(
    action,
    INITIAL_ASSET_STATE,
  );
  const defaults = initialValues(asset);
  const [condition, setCondition] = useState(defaults.condition);
  const form = useForm<AssetFormValues>({ defaultValues: defaults });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedForm = event.currentTarget;
    const values = { ...form.getValues(), condition };
    const parsed = assetInputSchema.safeParse(values);

    form.clearErrors();
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (typeof field === "string" && field in values) {
          form.setError(field as keyof AssetFormValues, {
            message: issue.message,
          });
        }
      });
      return;
    }

    startTransition(() => formAction(new FormData(submittedForm)));
  }

  const errorFor = (field: keyof AssetFormValues) => ({
    local: form.formState.errors[field]?.message,
    server: state.errors?.[field],
  });

  return (
    <form className="space-y-8" onSubmit={submit} noValidate>
      {asset && <input name="assetId" type="hidden" value={asset.id} />}
      <input name="condition" type="hidden" value={condition} />
      <input
        name="depreciationMethod"
        type="hidden"
        value="Straight Line"
      />

      {state.message && (
        <Alert variant={state.status === "error" ? "destructive" : "default"}>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <fieldset className="space-y-5">
        <legend className="text-base font-semibold">Asset identity</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="assetCode">Asset code</Label>
            <Input
              id="assetCode"
              aria-invalid={Boolean(errorFor("assetCode").local)}
              {...form.register("assetCode")}
            />
            <FormError {...errorFor("assetCode")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="assetName">Asset name</Label>
            <Input id="assetName" {...form.register("assetName")} />
            <FormError {...errorFor("assetName")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="assetType">Asset type</Label>
            <Input
              id="assetType"
              placeholder="Laptop, monitor, phone…"
              {...form.register("assetType")}
            />
            <FormError {...errorFor("assetType")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              placeholder="Computing, networking…"
              {...form.register("category")}
            />
            <FormError {...errorFor("category")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="brand">Brand</Label>
            <Input id="brand" {...form.register("brand")} />
            <FormError {...errorFor("brand")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="model">Model</Label>
            <Input id="model" {...form.register("model")} />
            <FormError {...errorFor("model")} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="serialNumber">Serial number</Label>
            <Input id="serialNumber" {...form.register("serialNumber")} />
            <FormError {...errorFor("serialNumber")} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              {...form.register("description")}
            />
            <FormError {...errorFor("description")} />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-base font-semibold">Condition and location</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="condition-trigger">Condition</Label>
            <Select
              value={condition}
              onValueChange={(value) => setCondition(value as AssetCondition)}
            >
              <SelectTrigger className="w-full" id="condition-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSET_CONDITIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormError {...errorFor("condition")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input id="location" {...form.register("location")} />
            <FormError {...errorFor("location")} />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-base font-semibold">
          Purchase and depreciation
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="purchaseDate">Purchase date</Label>
            <Input
              id="purchaseDate"
              type="date"
              {...form.register("purchaseDate")}
            />
            <FormError {...errorFor("purchaseDate")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="purchasePrice">Purchase price</Label>
            <Input
              id="purchasePrice"
              inputMode="decimal"
              placeholder="0.00"
              {...form.register("purchasePrice")}
            />
            <FormError {...errorFor("purchasePrice")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="depreciationStartDate">
              Depreciation start date
            </Label>
            <Input
              id="depreciationStartDate"
              type="date"
              {...form.register("depreciationStartDate")}
            />
            <FormError {...errorFor("depreciationStartDate")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="usefulLifeMonths">Useful life (months)</Label>
            <Input
              id="usefulLifeMonths"
              inputMode="numeric"
              {...form.register("usefulLifeMonths")}
            />
            <FormError {...errorFor("usefulLifeMonths")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="salvageValue">Salvage value</Label>
            <Input
              id="salvageValue"
              inputMode="decimal"
              {...form.register("salvageValue")}
            />
            <FormError {...errorFor("salvageValue")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="depreciationMethod">Depreciation method</Label>
            <Input
              id="depreciationMethod"
              value="Straight Line"
              disabled
            />
          </div>
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" rows={4} {...form.register("notes")} />
        <FormError {...errorFor("notes")} />
      </div>

      <div className="flex flex-wrap gap-3 border-t pt-6">
        <Button disabled={pending} type="submit">
          {pending && <LoaderCircle className="size-4 animate-spin" />}
          {pending
            ? "Saving…"
            : mode === "create"
              ? "Create asset"
              : "Save changes"}
        </Button>
        <Button
          disabled={pending}
          type="button"
          variant="outline"
          onClick={() => history.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
