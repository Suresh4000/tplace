"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isAdmin, privateDatabase } from "../../lib/supabase";

function reviewResult(success: boolean): never {
  redirect(`/admin?view=sellers&review=${success ? "saved" : "error"}`);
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
