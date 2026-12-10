import { cache } from "react";
import { notFound } from "next/navigation";
import samples from "../catalog-samples.json";
import { publicDatabase } from "./supabase";

export type CatalogCategory = { id: string; slug: string; name: string };
export type CatalogProduct = {
  slug: string;
  name: string;
  summary: string;
  author: string;
  preview_url: string | null;
  category_id: string;
  price_amount: number | null;
  price_currency: string | null;
  screenshot: { id: string; alt_text: string } | null;
};

export type CatalogParams = Record<string, string | string[] | undefined>;
const first = (value: CatalogParams[string]) => Array.isArray(value) ? value[0] : value;
export const catalogPageSize = 12;

export function readCatalogFilters(params: CatalogParams) {
  const page = Number(first(params.page));
  return {
    query: first(params.q)?.trim().slice(0, 100) ?? "",
    categorySlug: first(params.category)?.trim().slice(0, 100) ?? "",
    sort: first(params.sort) === "za" ? "za" as const : "az" as const,
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1,
  };
}

function catalogDatabase() {
  const client = publicDatabase();
  if (!client && process.env.NODE_ENV === "production" && process.env.TPLACE_SAMPLE_CATALOG !== "true") notFound();
  return client;
}

export const loadCatalogCategories = cache(async (): Promise<CatalogCategory[]> => {
  const client = catalogDatabase();
  if (!client) return samples.categories.map(category => ({ ...category, id: category.slug }));
  const { data, error } = await client.from("categories").select("id,slug,name").order("name");
  if (error) throw new Error("Could not load the categories.");
  return data;
});

export async function loadCatalogProducts({
  query = "", categoryId, sort = "az", page = 1, limit = catalogPageSize, featured,
}: {
  query?: string; categoryId?: string; sort?: "az" | "za"; page?: number; limit?: number; featured?: boolean;
} = {}): Promise<{ products: CatalogProduct[]; count: number; isSample: boolean }> {
  const client = catalogDatabase();
  const start = (page - 1) * limit;
  if (!client) {
    const term = query.toLowerCase();
    const filtered = samples.products.filter(product => (
      (!categoryId || product.category === categoryId) &&
      (featured === undefined || product.featured === featured) &&
      [product.name, product.description].some(text => text.toLowerCase().includes(term))
    )).sort((a, b) => (sort === "za" ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name)));
    return {
      products: filtered.slice(start, start + limit).map(product => ({
        slug: product.slug, name: product.name, summary: product.description,
        author: product.author, preview_url: product.previewUrl,
        category_id: product.category, screenshot: null,
        price_amount: product.examplePrice?.amount ?? null,
        price_currency: product.examplePrice?.currency ?? null,
      })),
      count: filtered.length,
      isSample: true,
    };
  }

  let request = client.from("products")
    .select("slug,name,summary,author,preview_url,category_id,price_amount,price_currency,product_screenshots(id,alt_text)", { count: "exact" })
    .eq("status", "published");
  if (categoryId) request = request.eq("category_id", categoryId);
  if (featured !== undefined) request = request.eq("featured", featured);
  if (query) {
    // Escape LIKE metacharacters, then quote the filter value for PostgREST's OR grammar.
    const literal = query.replace(/[\\%_*]/g, "\\$&");
    const pattern = JSON.stringify(`%${literal}%`);
    request = request.or(`name.ilike.${pattern},summary.ilike.${pattern},description.ilike.${pattern}`);
  }
  const { data, count, error } = await request
    .order("name", { ascending: sort === "az" }).order("slug")
    .order("created_at", { referencedTable: "product_screenshots" })
    .order("id", { referencedTable: "product_screenshots" })
    .limit(1, { referencedTable: "product_screenshots" })
    .range(start, start + limit - 1);
  if (error?.code === "PGRST103") return { products: [], count: count ?? 0, isSample: false };
  if (error) throw new Error("Could not load the catalog.");
  return {
    products: data.map(({ product_screenshots, ...product }) => ({
      ...product, screenshot: product_screenshots[0] ?? null,
    })),
    count: count ?? 0,
    isSample: false,
  };
}
