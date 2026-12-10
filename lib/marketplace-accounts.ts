import { confirmedUser, privateDatabase } from "./supabase";

export const sellerReviewLabels: Record<string, string> = {
  draft: "Draft",
  pending: "In review",
  approved: "Approved",
  changes_requested: "Changes requested",
};

export function sellerCanEdit(status: string, review: string | null) {
  return (status === "draft" || status === "unpublished") && review !== "pending";
}

export async function approvedSeller() {
  const user = await confirmedUser(true);
  const client = privateDatabase();
  if (!user || !client) return null;
  const owner = await findApprovedSeller(client, user.id);
  return owner ? { client, owner } : null;
}

export async function findApprovedSeller(client: NonNullable<ReturnType<typeof privateDatabase>>, userId: string) {
  const { data, error } = await client.from("catalog_owners").select("id,name")
    .eq("user_id", userId).eq("seller_status", "approved").maybeSingle();
  return error ? null : data;
}
