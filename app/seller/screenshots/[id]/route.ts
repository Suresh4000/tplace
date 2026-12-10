import { z } from "zod";
import { approvedSeller } from "../../../../lib/marketplace-accounts";
import { screenshotRedirect } from "../../../../lib/screenshot-response";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  const seller = id.success ? await approvedSeller() : null;
  if (!id.success || !seller) return new Response(null, { status: 404 });

  const { data, error } = await seller.client.from("product_screenshots").select("id,products!inner(owner_id)")
    .eq("id", id.data).eq("products.owner_id", seller.owner.id).maybeSingle();
  if (error || !data) return new Response(null, { status: 404 });
  return screenshotRedirect(id.data, seller.client);
}
