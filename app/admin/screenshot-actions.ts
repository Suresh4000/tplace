"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { screenshotInput, type ScreenshotInput } from "../../lib/screenshot";
import { screenshotBucket, screenshotKey, verifyScreenshot } from "../../lib/screenshot-storage";
import { isAdmin, privateDatabase } from "../../lib/supabase";
import { approvedSeller } from "../../lib/marketplace-accounts";

const screenshotOrder = z.array(z.uuid()).min(1).max(1000)
  .refine(ids => new Set(ids).size === ids.length);

export async function saveScreenshotLayout(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const product = z.uuid().safeParse(form.get("productId"));
  if (!product.success) redirect("/admin");
  const target = `/admin?view=products&screenshotProduct=${product.data}`;
  const anchor = `#screenshots-${product.data}`;
  const layout = z.object({
    expectedOrder: screenshotOrder,
    expectedCover: z.uuid().nullable(),
    order: screenshotOrder,
    cover: z.uuid(),
  }).safeParse({
    expectedOrder: form.getAll("expectedOrder"),
    expectedCover: form.get("expectedCover") || null,
    order: form.getAll("order"),
    cover: form.get("cover"),
  });
  const client = privateDatabase();
  if (!layout.success || !client) redirect(`${target}&screenshotLayout=error${anchor}`);
  const { data, error } = await client.rpc("save_screenshot_layout", {
    target_product: product.data,
    expected_order: layout.data.expectedOrder,
    expected_cover: layout.data.expectedCover,
    new_order: layout.data.order,
    new_cover: layout.data.cover,
  });
  const result = error ? "error" : data === true ? "saved" : "stale";
  redirect(`${target}&screenshotLayout=${result}${anchor}`);
}

export async function prepareScreenshot(input: ScreenshotInput) {
  const parsed = screenshotInput.safeParse(input);
  if (!parsed.success) return { error: "Choose a PNG, JPEG, or WebP up to 10 MB and enter alt text." };

  const { productId, type } = parsed.data;
  const access = await screenshotUploadAccess(productId);
  if (!access) return { error: "You do not have access to upload to this product." };
  const { client } = access;

  const id = randomUUID();
  try {
    const { data: upload, error } = await client.storage.from(screenshotBucket)
      .createSignedUploadUrl(screenshotKey(productId, id, type), { upsert: false });
    if (error) return { error: "Could not prepare the screenshot upload." };
    return { id, url: upload.signedUrl };
  } catch {
    return { error: "Could not prepare the screenshot upload." };
  }
}

export async function finishScreenshot(input: ScreenshotInput & { id: string }) {
  const parsed = screenshotInput.extend({ id: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: "Could not finish the screenshot upload." };

  const { id, productId, type, size, alt } = parsed.data;
  const access = await screenshotUploadAccess(productId);
  if (!access) return { error: "You do not have access to upload to this product." };
  const { client, sellerOwner } = access;
  const key = screenshotKey(productId, id, type);
  try {
    const { data: blob, error: downloadError } = await client.storage.from(screenshotBucket).download(key);
    if (downloadError) return { error: "The screenshot could not be read from Supabase Storage." };
    if (!(await verifyScreenshot(blob, type, size))) {
      return { error: "The uploaded file does not match the selected image type and size." };
    }

    if (sellerOwner) {
      const { data, error } = await client.rpc("register_seller_screenshot", {
        seller_owner: sellerOwner, target_product: productId, screenshot_id: id, target_key: key, screenshot_alt: alt,
      });
      return !error && data === true ? { saved: true } : { error: "Could not save the screenshot. Check that the listing is still editable." };
    }

    const { error } = await client.from("product_screenshots").upsert({
      id, product_id: productId, object_key: key, alt_text: alt,
    }, { onConflict: "id", ignoreDuplicates: true });
    if (error) return { error: "The screenshot uploaded, but its product record could not be saved." };
    return { saved: true };
  } catch {
    return { error: "The screenshot could not be verified in Supabase Storage." };
  }
}

async function screenshotUploadAccess(productId: string) {
  const admin = await isAdmin(true);
  const seller = admin ? null : await approvedSeller();
  const client = seller?.client ?? (admin ? privateDatabase() : null);
  if (!client) return null;
  let query = client.from("products").select("id").eq("id", productId);
  if (seller) {
    query = query.eq("owner_id", seller.owner.id).in("status", ["draft", "unpublished"])
      .in("review_status", ["draft", "approved", "changes_requested"]);
  }
  const { data, error } = await query.maybeSingle();
  return !error && data ? { client, sellerOwner: seller?.owner.id } : null;
}
