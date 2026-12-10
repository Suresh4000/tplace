"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { notifyNewEnquiry } from "../lib/enquiry-email";
import { productDetailsSchema } from "../lib/product-details";
import { authDatabase, isAdmin, privateDatabase } from "../lib/supabase";

export async function login(form: FormData) {
  const email = z.email().max(254).safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  const password = z.string().min(1).max(1024).safeParse(form.get("password"));
  const client = await authDatabase(true);
  const allowedEmail = process.env.TPLACE_ADMIN_EMAIL?.trim().toLowerCase();
  if (!client || !allowedEmail) redirect("/admin/login?error=setup");
  if (!email.success || !password.success || email.data !== allowedEmail) {
    redirect("/admin/login?error=credentials");
  }

  const { data, error } = await client.auth.signInWithPassword({ email: email.data, password: password.data });
  if (error || !data.user?.email_confirmed_at) redirect("/admin/login?error=credentials");
  redirect("/admin");
}

export async function logout() {
  const client = await authDatabase(true);
  if (client) await client.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}

const enquirySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().max(254).pipe(z.email()),
  company: z.string().trim().max(160),
  message: z.string().trim().min(1).max(4000),
});

export async function submitEnquiry(slug: string | null, _state: string, form: FormData) {
  if (form.get("website")) return "Your enquiry could not be submitted.";
  const data = enquirySchema.safeParse({
    name: form.get("name"), email: form.get("email"),
    company: form.get("company"), message: form.get("message"),
  });
  if (!data.success) return "Check your name, email, and message and try again.";

  const client = privateDatabase();
  if (!client) return "Enquiries are temporarily unavailable.";

  const { data: result, error } = await client.rpc("submit_product_enquiry", {
    product_slug: slug, customer_name: data.data.name, customer_email: data.data.email,
    customer_company: data.data.company || null, customer_message: data.data.message,
  });
  if (error) return "Your enquiry could not be saved. Try again shortly.";
  if (result === "rate_limited") return "Too many enquiries from this email. Try again later.";
  if (result !== "saved") return "This product is currently unavailable for enquiries.";
  if (slug !== null) after(() => notifyNewEnquiry(slug));
  return "saved";
}

const statuses = z.enum(["new", "contacted", "in_discussion", "converted", "closed"]);
const optionalPreviewUrl = z.string().trim().max(2048).refine((value) => {
  if (!value) return true;
  if (!value.startsWith("https://")) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}).transform((value) => value || null);

export async function updateEnquiry(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const id = z.uuid().safeParse(form.get("id"));
  const status = statuses.safeParse(form.get("status"));
  const client = privateDatabase();
  if (!id.success || !status.success || !client) redirect("/admin?error=update");
  const { error } = await client.from("enquiries").update({ status: status.data }).eq("id", id.data);
  redirect(error ? "/admin?error=update" : "/admin");
}

export async function createProduct(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const product = z.object({
    name: z.string().trim().min(1).max(120),
    slug: z.string().trim().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    summary: z.string().trim().min(1).max(1000),
    category_id: z.uuid(),
    preview_url: optionalPreviewUrl.optional(),
  }).safeParse(Object.fromEntries(form));
  const client = privateDatabase();
  if (!product.success || !client) redirect("/admin?error=product");
  const { data: owner, error: ownerError } = await client.from("catalog_owners").select("id").eq("name", "tplace").single();
  if (ownerError) redirect("/admin?error=product");
  const { error } = await client.from("products").insert({ ...product.data, owner_id: owner.id });
  redirect(error ? "/admin?error=product" : "/admin");
}

export async function updateProductPreview(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const id = z.uuid().safeParse(form.get("id"));
  const preview = optionalPreviewUrl.safeParse(form.get("preview_url"));
  const client = privateDatabase();
  if (!id.success || !preview.success || !client) redirect("/admin?error=preview");
  const { error } = await client.from("products").update({ preview_url: preview.data }).eq("id", id.data);
  redirect(error ? "/admin?error=preview" : "/admin");
}

export async function updateProductDetails(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const id = z.uuid().safeParse(form.get("id"));
  const details = productDetailsSchema.safeParse({ ...Object.fromEntries(form), featured: form.has("featured") });
  const client = privateDatabase();
  if (!id.success || !details.success || !client) redirect("/admin?error=details");
  const { data, error } = await client.from("products").update(details.data)
    .eq("id", id.data).select("id").maybeSingle();
  redirect(error || !data ? "/admin?error=details" : "/admin?saved=product");
}

const productStatuses = z.enum(["draft", "published", "unpublished", "archived"]);

export async function updateProductStatus(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const id = z.uuid().safeParse(form.get("id"));
  const status = productStatuses.safeParse(form.get("status"));
  const client = privateDatabase();
  if (!id.success || !status.success || !client) redirect("/admin?error=status");
  const { data, error } = await client.from("products").update({ status: status.data })
    .eq("id", id.data).select("id").maybeSingle();
  redirect(error || !data ? "/admin?error=status" : "/admin?saved=status");
}
