import type { MetadataRoute } from "next";
import { siteOrigin, supportingPages } from "../lib/site";
import { publicDatabase } from "../lib/supabase";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ["/", "/explore", ...Object.values(supportingPages).map(page => page.path)];
  const client = publicDatabase();

  if (client) {
    const { data: categories, error } = await client.from("categories").select("slug").order("slug");
    if (error) throw new Error("Could not load sitemap categories.");
    for (const category of categories) paths.push(`/categories/${encodeURIComponent(category.slug)}`);

    const batchSize = 500;
    for (let offset = 0; ; offset += batchSize) {
      const { data: products, error: productsError } = await client.from("products")
        .select("slug").eq("status", "published").order("slug").range(offset, offset + batchSize - 1);
      if (productsError) throw new Error("Could not load sitemap products.");
      for (const product of products) paths.push(`/products/${encodeURIComponent(product.slug)}`);
      if (products.length < batchSize) break;
    }
  }

  return paths.map(path => ({ url: new URL(path, siteOrigin).href }));
}
