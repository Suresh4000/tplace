"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { approvedSeller, findApprovedSeller } from "../../lib/marketplace-accounts";
import { optionalPreviewUrl, productDetailsSchema } from "../../lib/product-details";
import { authDatabase, privateDatabase } from "../../lib/supabase";

function sellerFeedback(status: string): never {
  redirect(`/seller?feedback=${status}`);
}

export async function signInSeller(form: FormData) {
  const email = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(form.get("email"));
  const password = z.string().min(1).max(1024).safeParse(form.get("password"));
  const auth = await authDatabase(true);
  const client = privateDatabase();
  if (!auth || !client || !email.success || !password.success) redirect("/seller/login?error=credentials");
  const { data, error } = await auth.auth.signInWithPassword({ email: email.data, password: password.data });
  if (error || !data.user?.email_confirmed_at) redirect("/seller/login?error=credentials");
  if (!(await findApprovedSeller(client, data.user.id))) {
    await auth.auth.signOut({ scope: "local" });
    redirect("/seller/login?error=credentials");
  }
  redirect("/seller");
}

export async function signOutSeller() {
  const auth = await authDatabase(true);
  if (auth) await auth.auth.signOut({ scope: "local" });
  redirect("/seller/login");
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
