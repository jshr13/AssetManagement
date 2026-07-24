import { notFound } from "next/navigation";

import { RequestDisposalForm } from "@/features/disposals/components/disposal-forms";
import type { Asset } from "@/features/assets/types/asset";
import { requireRole } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export default async function RequestDisposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["Admin", "Asset Manager"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("assets").select("*").eq("id", id).maybeSingle();
  if (!data || !["Available", "Under Maintenance", "Retired"].includes(data.status)) {
    notFound();
  }
  return <RequestDisposalForm asset={data as Asset} />;
}
