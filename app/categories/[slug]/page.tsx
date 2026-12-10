import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadCatalogCategories, type CatalogParams } from "../../../lib/catalog";
import { publicMetadata } from "../../../lib/site";
import { CatalogView } from "../../catalog-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = (await loadCatalogCategories()).find(item => item.slug === slug);
  if (!category) notFound();
  return publicMetadata({
    title: category.name,
    description: `Browse ${category.name.toLowerCase()} on tplace.`,
    path: `/categories/${encodeURIComponent(category.slug)}`,
  });
}

export default async function Category({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogParams>;
}) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);
  return <CatalogView params={filters} categorySlug={slug} />;
}
