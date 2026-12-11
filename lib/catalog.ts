import { cache } from "react";
import { notFound } from "next/navigation";
import samples from "../catalog-samples.json";
import { publicDatabase } from "./supabase";
import { containsPattern } from "./postgrest-search";

export type CatalogCategory = { id: string; slug: string; name: string };
export type CatalogSubcategory = { category_id: string; slug: string; name: string };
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
  const rawPricing = first(params.pricing);
  const pricing: "listed" | "enquiry" | undefined = rawPricing === "listed" || rawPricing === "enquiry"
    ? rawPricing : undefined;
  return {
    query: first(params.q)?.trim().slice(0, 100) ?? "",
    categorySlug: first(params.category)?.trim().slice(0, 100) ?? "",
    subcategorySlug: first(params.subcategory)?.trim().slice(0, 100) ?? "",
    pricing,
    previewOnly: first(params.preview) === "1",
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

export async function loadCatalogSubcategories(): Promise<CatalogSubcategory[]> {
  const client = catalogDatabase();
  if (!client) return samples.subcategories;
  const { data, error } = await client.from("subcategories").select("category_id,slug,name").order("name");
  if (error) throw new Error("Could not load the subcategories.");
  return data;
}

export async function loadCatalogProducts({
  query = "", categoryId, subcategorySlug, pricing, previewOnly,
  sort = "az", page = 1, limit = catalogPageSize, featured, excludeSlug, includeCount = true,
}: {
  query?: string; categoryId?: string; subcategorySlug?: string; pricing?: "listed" | "enquiry";
  previewOnly?: boolean; sort?: "az" | "za"; page?: number; limit?: number; featured?: boolean; excludeSlug?: string; includeCount?: boolean;
} = {}): Promise<{ products: CatalogProduct[]; count: number; isSample: boolean }> {
  const client = catalogDatabase();
  const start = (page - 1) * limit;
  if (!client) {
    const term = query.toLowerCase();
    const filtered = samples.products.filter(product => (
      (!categoryId || product.category === categoryId) &&
      product.slug !== excludeSlug &&
      (!subcategorySlug || product.subcategory === subcategorySlug) &&
      (!pricing || product.pricingMode === pricing) &&
      (!previewOnly || Boolean(product.previewUrl)) &&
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
    .select("slug,name,summary,author,preview_url,category_id,price_amount,price_currency,product_screenshots(id,alt_text)", { count: includeCount ? "exact" : undefined })
    .eq("status", "published");
  if (categoryId) request = request.eq("category_id", categoryId);
  if (excludeSlug) request = request.neq("slug", excludeSlug);
  if (subcategorySlug) request = request.eq("subcategory_slug", subcategorySlug);
  if (pricing === "listed") request = request.not("price_amount", "is", null);
  if (pricing === "enquiry") request = request.is("price_amount", null);
  if (previewOnly) request = request.not("preview_url", "is", null);
  if (featured !== undefined) request = request.eq("featured", featured);
  if (query) {
    const pattern = containsPattern(query);
    request = request.or(`name.ilike.${pattern},summary.ilike.${pattern},description.ilike.${pattern}`);
  }
  const { data, count, error } = await request
    .order("name", { ascending: sort === "az" }).order("slug")
    .order("is_cover", { referencedTable: "product_screenshots", ascending: false })
    .order("sort_position", { referencedTable: "product_screenshots", nullsFirst: false })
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
