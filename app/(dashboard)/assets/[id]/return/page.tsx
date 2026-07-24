import { notFound } from "next/navigation";

import { RequestReturnForm } from "@/features/returns/components/return-forms";
import type { Asset } from "@/features/assets/types/asset";
import { requireProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function RequestReturnPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireProfile();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("assets")
    .select("id, asset_code, asset_name, status")
    .eq("id", id)
    .maybeSingle();
  if (!data || data.status !== "Assigned") notFound();
  return <RequestReturnForm asset={data as Asset} />;
}
