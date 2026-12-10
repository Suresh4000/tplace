"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isAdmin, privateDatabase } from "../../lib/supabase";

function reviewResult(success: boolean): never {
  redirect(`/admin?view=sellers&review=${success ? "saved" : "error"}`);
}

export async function createSellerAccount(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const client = privateDatabase();
  const input = z.object({
    name: z.string().trim().min(2).max(100).refine(name => name.toLowerCase() !== "tplace"),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    password: z.string().min(12).refine(password => new TextEncoder().encode(password).length <= 72),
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
