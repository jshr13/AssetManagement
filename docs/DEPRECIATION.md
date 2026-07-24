# Depreciation

AssetFlow implements straight-line depreciation with Decimal.js:

```text
depreciable amount = purchase price - salvage value
monthly depreciation = depreciable amount / useful life months
accumulated depreciation = monthly depreciation × completed months
book value = purchase price - accumulated depreciation
```

A completed month is reached on the same calendar day as the start date; for
shorter months, the month-end date is the anniversary. Dates before service
produce zero completed months. Accumulated depreciation is capped at the
depreciable amount and book value is floored at salvage value.

Missing inputs return a non-calculable result instead of a misleading zero.
The SQL snapshot function uses the same definition for disposal and dashboard
queries. JavaScript calculation values remain decimal strings until formatting.
