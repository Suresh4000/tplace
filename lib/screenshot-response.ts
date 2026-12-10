import { z } from "zod";
import { screenshotBucket } from "./screenshot-storage";
import { privateDatabase } from "./supabase";

export async function screenshotRedirect(id: string, lookup: ReturnType<typeof privateDatabase>) {
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success || !lookup) return new Response(null, { status: 404 });
  const storage = privateDatabase();
  if (!storage) return new Response(null, { status: 503 });

  const { data, error } = await lookup.from("product_screenshots").select("object_key")
    .eq("id", parsed.data).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (!data) return new Response(null, { status: 404 });

  const { data: signed, error: signingError } = await storage.storage.from(screenshotBucket)
    .createSignedUrl(data.object_key, 180);
  if (signingError) return new Response(null, { status: 503 });
  return new Response(null, {
    status: 307,
    headers: { Location: signed.signedUrl, "Cache-Control": "private, no-store" },
  });
}
