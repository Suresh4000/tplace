"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isAdmin, privateDatabase } from "../../lib/supabase";

const sellerPage = "/admin?view=sellers&review=";
const shopName = z.string().trim().min(2).max(100).refine(name => name.toLowerCase() !== "tplace");
const sellerEmail = z.string().trim().toLowerCase().max(254).pipe(z.email())
  .refine(email => email !== process.env.TPLACE_ADMIN_EMAIL?.trim().toLowerCase());
const sellerPassword = z.string().min(12).refine(password => new TextEncoder().encode(password).length <= 72);

async function sellerAccount(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const client = privateDatabase();
  const id = z.uuid().safeParse(form.get("id"));
  if (!client || !id.success) redirect(sellerPage + "seller-update-error");
  const { data: seller, error } = await client.from("catalog_owners")
    .select("id,user_id,seller_status").eq("id", id.data).not("seller_status", "is", null).maybeSingle();
  if (error || !seller) redirect(sellerPage + "seller-update-error");
  return { client, seller };
}

export async function updateSellerName(form: FormData) {
  const { client, seller } = await sellerAccount(form);
  const name = shopName.safeParse(form.get("name"));
  if (!name.success || !seller.user_id || seller.seller_status === "removed") redirect(sellerPage + "seller-update-error");
  const result = await client.from("catalog_owners").update({ name: name.data })
    .eq("id", seller.id).eq("user_id", seller.user_id).neq("seller_status", "removed").select("id").maybeSingle();
  redirect(sellerPage + (result.error || !result.data ? "seller-update-error" : "seller-updated"));
}

export async function updateSellerCredentials(form: FormData) {
  const { client, seller } = await sellerAccount(form);
  const email = sellerEmail.safeParse(form.get("email"));
  const password = z.union([z.literal(""), sellerPassword]).safeParse(form.get("password"));
  if (!email.success || !password.success || !seller.user_id || seller.seller_status === "removed") {
    redirect(sellerPage + "seller-credentials-error");
  }
  const current = await client.auth.admin.getUserById(seller.user_id);
  if (current.error || !current.data.user || current.data.user.email?.toLowerCase() === process.env.TPLACE_ADMIN_EMAIL?.trim().toLowerCase()) {
    redirect(sellerPage + "seller-update-error");
  }
  const changedEmail = current.data.user.email?.toLowerCase() !== email.data;
  if (changedEmail || password.data) {
    const result = await client.auth.admin.updateUserById(seller.user_id, {
      ...(changedEmail ? { email: email.data, email_confirm: true } : {}),
      ...(password.data ? { password: password.data } : {}),
    });
    if (result.error) redirect(sellerPage + (result.error.code === "email_exists" ? "seller-exists" : "seller-credentials-error"));
  }
  redirect(sellerPage + "seller-credentials-saved");
}

export async function setSellerAccess(form: FormData) {
  const { client, seller } = await sellerAccount(form);
  const access = z.enum(["approved", "suspended"]).safeParse(form.get("access"));
  if (!access.success || !seller.user_id || !["approved", "suspended"].includes(seller.seller_status)) {
    redirect(sellerPage + "seller-update-error");
  }
  const result = await client.from("catalog_owners").update({ seller_status: access.data })
    .eq("id", seller.id).eq("user_id", seller.user_id).eq("seller_status", seller.seller_status).select("id").maybeSingle();
  redirect(sellerPage + (result.error || !result.data ? "seller-update-error" : "seller-access-saved"));
}

export async function deleteSellerAccount(form: FormData) {
  const { client, seller } = await sellerAccount(form);
  if (form.get("confirm") !== "yes") redirect(sellerPage + "seller-delete-confirm");
  if (!seller.user_id) redirect(sellerPage + "seller-deleted");
  const account = await client.auth.admin.getUserById(seller.user_id);
  if (account.error || !account.data.user || account.data.user.email?.toLowerCase() === process.env.TPLACE_ADMIN_EMAIL?.trim().toLowerCase()) {
    redirect(sellerPage + "seller-delete-error");
  }
  // Revoke marketplace access before removing the Auth account. A failed removal can be retried.
  const removed = await client.from("catalog_owners").update({ seller_status: "removed" })
    .eq("id", seller.id).eq("user_id", seller.user_id).eq("seller_status", seller.seller_status).select("id").maybeSingle();
  if (removed.error || !removed.data) redirect(sellerPage + "seller-delete-error");
  const result = await client.auth.admin.deleteUser(seller.user_id);
  redirect(sellerPage + (result.error ? "seller-delete-error" : "seller-deleted"));
}

function reviewResult(success: boolean): never {
  redirect(`/admin?view=sellers&review=${success ? "saved" : "error"}`);
}

export async function createSellerAccount(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const client = privateDatabase();
  const input = z.object({
    name: shopName,
    email: sellerEmail,
    password: sellerPassword,
  }).safeParse(Object.fromEntries(form));
  const page = "/admin?view=sellers&review=";
  if (!client || !input.success || input.data.email === process.env.TPLACE_ADMIN_EMAIL?.trim().toLowerCase()) {
    redirect(page + "seller-invalid");
  }

  const { name, email, password } = input.data;
  const account = await client.auth.admin.createUser({ email, password, email_confirm: true });
  if (account.error || !account.data.user) {
    redirect(page + (account.error?.code === "email_exists" || account.error?.code === "user_already_exists"
      ? "seller-exists" : "seller-error"));
  }

  const userId = account.data.user.id;
  const { error } = await client.from("catalog_owners").insert({ name, user_id: userId, seller_status: "approved" });
  if (error) {
    // If the insert committed before the connection failed, preserve the account.
    // The owner foreign key also protects any linked account from deletion.
    const owner = await client.from("catalog_owners").select("id").eq("user_id", userId).maybeSingle();
    if (owner.data) redirect(page + "seller-created");
    if (!owner.error) await client.auth.admin.deleteUser(userId);
    redirect(page + "seller-error");
  }
  redirect(page + "seller-created");
}

export async function reviewSeller(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const id = z.uuid().safeParse(form.get("id"));
  const decision = z.enum(["approved", "declined"]).safeParse(form.get("decision"));
  const client = privateDatabase();
  if (!id.success || !decision.success || !client) reviewResult(false);
  const saved = await client.from("catalog_owners").update({ seller_status: decision.data })
    .eq("id", id.data).eq("seller_status", "pending").select("id").maybeSingle();
  reviewResult(!saved.error && Boolean(saved.data));
}

export async function reviewSellerProduct(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const id = z.uuid().safeParse(form.get("id"));
  const decision = z.enum(["approved", "changes_requested"]).safeParse(form.get("decision"));
  const client = privateDatabase();
  if (!id.success || !decision.success || !client) reviewResult(false);
  const saved = await client.from("products").update(decision.data === "approved"
    ? { review_status: "approved", status: "published" } : { review_status: "changes_requested" })
    .eq("id", id.data).eq("review_status", "pending").in("status", ["draft", "unpublished"])
    .select("id").maybeSingle();
  reviewResult(!saved.error && Boolean(saved.data));
}
