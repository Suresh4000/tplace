import { z } from "zod";
import { screenshotBucket } from "../../../lib/screenshot-storage";
import { privateDatabase, publicDatabase } from "../../../lib/supabase";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const parsed = z.uuid().safeParse((await params).id);
  const client = publicDatabase();
  const storage = privateDatabase();
  if (!parsed.success || !client) return new Response(null, { status: 404 });
  if (!storage) return new Response(null, { status: 503 });

  const { data, error } = await client.from("product_screenshots").select("object_key")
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
