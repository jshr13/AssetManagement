const DEFAULT_REDIRECT = "/dashboard";

export function getSafeRedirect(
  candidate: string | null | undefined,
  fallback = DEFAULT_REDIRECT,
) {
  if (
    !candidate ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, "https://assetflow.local");
    return parsed.origin === "https://assetflow.local"
      ? `${parsed.pathname}${parsed.search}${parsed.hash}`
      : fallback;
  } catch {
    return fallback;
  }
}
