import Link from "next/link";
import { FilterX, Search } from "lucide-react";

import {
  ASSET_CONDITIONS,
  ASSET_STATUSES,
} from "@/features/assets/types/asset";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface AssetFilterValues {
  search?: string;
  status?: string;
  assetType?: string;
  category?: string;
  condition?: string;
  location?: string;
  sort?: string;
  direction?: string;
  financial?: string;
  includeArchived?: string;
}

export function AssetFilters({ values }: { values: AssetFilterValues }) {
  return (
    <form
      className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-2 xl:grid-cols-4"
      method="get"
    >
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="asset-search">Search inventory</Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            className="pl-9"
            defaultValue={values.search}
            id="asset-search"
            name="search"
            placeholder="Code, name, serial, brand, model, or assignee"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="financial-filter">Depreciation / disposal</Label>
        <Select defaultValue={values.financial ?? "all"} name="financial">
          <SelectTrigger className="w-full" id="financial-filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All financial states</SelectItem>
            <SelectItem value="fully_depreciated">Fully depreciated</SelectItem>
            <SelectItem value="disposal_eligible">Disposal eligible</SelectItem>
            <SelectItem value="not_calculable">Missing depreciation data</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="asset-status">Status</Label>
        <Select defaultValue={values.status ?? "all"} name="status">
          <SelectTrigger className="w-full" id="asset-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {ASSET_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="asset-condition">Condition</Label>
        <Select defaultValue={values.condition ?? "all"} name="condition">
          <SelectTrigger className="w-full" id="asset-condition">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All conditions</SelectItem>
            {ASSET_CONDITIONS.map((condition) => (
              <SelectItem key={condition} value={condition}>
                {condition}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="asset-type-filter">Asset type</Label>
        <Input
          defaultValue={values.assetType}
          id="asset-type-filter"
          name="assetType"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="category-filter">Category</Label>
        <Input
          defaultValue={values.category}
          id="category-filter"
          name="category"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="location-filter">Location</Label>
        <Input
          defaultValue={values.location}
          id="location-filter"
          name="location"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="asset-sort">Sort</Label>
        <div className="grid grid-cols-2 gap-2">
          <Select defaultValue={values.sort ?? "created_at"} name="sort">
            <SelectTrigger className="w-full" id="asset-sort">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="created_at">Created</SelectItem>
              <SelectItem value="asset_code">Asset code</SelectItem>
              <SelectItem value="asset_name">Asset name</SelectItem>
              <SelectItem value="status">Status</SelectItem>
              <SelectItem value="purchase_date">Purchase date</SelectItem>
              <SelectItem value="book_value">Book value</SelectItem>
            </SelectContent>
          </Select>
          <Select
            defaultValue={values.direction ?? "desc"}
            name="direction"
          >
            <SelectTrigger className="w-full" aria-label="Sort direction">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="asc">Ascending</SelectItem>
              <SelectItem value="desc">Descending</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {values.includeArchived === "true" && (
        <input name="includeArchived" type="hidden" value="true" />
      )}
      <div className="flex flex-wrap items-end gap-2 md:col-span-2 xl:col-span-4">
        <Button type="submit">Apply filters</Button>
        <Link
          className={cn(buttonVariants({ variant: "outline" }))}
          href="/assets"
        >
          <FilterX className="size-4" />
          Clear
        </Link>
        <Link
          className={cn(buttonVariants({ variant: "ghost" }))}
          href={
            values.includeArchived === "true"
              ? "/assets"
              : "/assets?includeArchived=true"
          }
        >
          {values.includeArchived === "true"
            ? "Hide archived"
            : "Show archived"}
        </Link>
      </div>
    </form>
  );
}
