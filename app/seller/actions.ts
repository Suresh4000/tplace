"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { approvedSeller } from "../../lib/marketplace-accounts";
import { optionalPreviewUrl, productDetailsSchema } from "../../lib/product-details";
import { confirmedUser, privateDatabase } from "../../lib/supabase";

function sellerFeedback(status: string): never {
  redirect(`/seller?feedback=${status}`);
}

export async function applyToSell(form: FormData) {
  const user = await confirmedUser(true);
  if (!user) redirect("/account/login");
  const client = privateDatabase();
  const name = z.string().trim().min(2).max(100).refine(value => value.toLowerCase() !== "tplace")
    .safeParse(form.get("name"));
  if (!client || !name.success) sellerFeedback("application-error");

  const { error } = await client.from("catalog_owners").insert({ user_id: user.id, name: name.data, seller_status: "pending" });
  if (!error) sellerFeedback("application-saved");
  if (error.code !== "23505") sellerFeedback("application-error");
  const updated = await client.from("catalog_owners").update({ name: name.data, seller_status: "pending" })
    .eq("user_id", user.id).eq("seller_status", "declined").select("id").maybeSingle();
  sellerFeedback(updated.error || !updated.data ? "application-error" : "application-saved");
}

const draftInput = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  summary: z.string().trim().min(1).max(1000),
  category_id: z.uuid(),
  preview_url: optionalPreviewUrl.optional(),
});

export async function createSellerProduct(form: FormData) {
  const seller = await approvedSeller();
  const input = draftInput.safeParse(Object.fromEntries(form));
  if (!seller || !input.success) sellerFeedback("product-error");
  const { error } = await seller.client.from("products").insert({
    ...input.data, owner_id: seller.owner.id, author: seller.owner.name, review_status: "draft",
  });
  sellerFeedback(error?.code === "23505" ? "duplicate-slug" : error ? "product-error" : "product-saved");
}

export async function updateSellerProduct(form: FormData) {
  const seller = await approvedSeller();
  const id = z.uuid().safeParse(form.get("id"));
  if (!seller || !id.success) sellerFeedback("product-error");
  const input = productDetailsSchema.safeParse({ ...Object.fromEntries(form), author: seller.owner.name, featured: false });
  if (!input.success) sellerFeedback("product-error");
  // Featuring a listing is controlled by super admin.
  const { featured: _featured, ...details } = input.data;
  const updated = await seller.client.from("products").update({ ...details, review_status: "draft" })
    .eq("id", id.data).eq("owner_id", seller.owner.id)
    .in("status", ["draft", "unpublished"]).in("review_status", ["draft", "approved", "changes_requested"])
    .select("id").maybeSingle();
  sellerFeedback(updated.error || !updated.data ? "product-error" : "product-saved");
}

export async function updateSellerPreview(form: FormData) {
  const seller = await approvedSeller();
  const id = z.uuid().safeParse(form.get("id"));
  const preview = optionalPreviewUrl.safeParse(form.get("preview_url"));
  if (!seller || !id.success || !preview.success) sellerFeedback("product-error");
  const updated = await seller.client.from("products").update({ preview_url: preview.data, review_status: "draft" })
    .eq("id", id.data).eq("owner_id", seller.owner.id)
    .in("status", ["draft", "unpublished"]).in("review_status", ["draft", "approved", "changes_requested"])
    .select("id").maybeSingle();
  sellerFeedback(updated.error || !updated.data ? "product-error" : "product-saved");
}

export async function submitSellerProduct(form: FormData) {
  const seller = await approvedSeller();
  const id = z.uuid().safeParse(form.get("id"));
  if (!seller || !id.success) sellerFeedback("product-error");
  const updated = await seller.client.from("products").update({ review_status: "pending" })
    .eq("id", id.data).eq("owner_id", seller.owner.id)
    .in("status", ["draft", "unpublished"]).in("review_status", ["draft", "approved", "changes_requested"])
    .select("id").maybeSingle();
  sellerFeedback(updated.error || !updated.data ? "product-error" : "submitted");
}

export async function unpublishSellerProduct(form: FormData) {
  const seller = await approvedSeller();
  const id = z.uuid().safeParse(form.get("id"));
  if (!seller || !id.success) sellerFeedback("product-error");
  const updated = await seller.client.from("products").update({ status: "unpublished" })
    .eq("id", id.data).eq("owner_id", seller.owner.id).eq("status", "published")
    .select("id").maybeSingle();
  sellerFeedback(updated.error || !updated.data ? "product-error" : "unpublished");
}
