import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { loadCatalogCategories } from "../../../lib/catalog";
import { productPriceLabel } from "../../../lib/product-details";
import { publicMetadata } from "../../../lib/site";
import { publicDatabase } from "../../../lib/supabase";
import { EnquiryForm } from "../../enquiry-form";
import { StorefrontFooter, StorefrontHeader } from "../../storefront-shell";

export const dynamic = "force-dynamic";

const loadProduct = cache(async (slug: string) => {
  const client = publicDatabase();
  if (!client) notFound();
  const { data: product, error } = await client.from("products")
    .select("id,slug,name,summary,preview_url,category_id,description,author,version,technologies,included_files,features,supported_formats,license_info,price_amount,price_currency")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw new Error("Could not load product.");
  if (!product) notFound();
  return product;
});

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps) {
  const product = await loadProduct((await params).slug);
  const summary = product.summary.trim().replace(/\s+/g, " ");
  return publicMetadata({
    title: product.name,
    description: summary.length > 160 ? `${summary.slice(0, 157).trimEnd()}…` : summary,
    path: `/products/${encodeURIComponent(product.slug)}`,
  });
}

export default async function Product({ params }: ProductPageProps) {
  const product = await loadProduct((await params).slug);
  const client = publicDatabase();
  if (!client) notFound();
  const [categories, screenshots] = await Promise.all([
    loadCatalogCategories(),
    client.from("product_screenshots").select("id,alt_text").eq("product_id", product.id).order("created_at"),
  ]);
  if (screenshots.error) throw new Error("Could not load product screenshots.");
  const category = categories.find(item => item.id === product.category_id);
  const details: { title: string; items: string[] }[] = [
    { title: "Technologies used", items: product.technologies },
    { title: "Included files", items: product.included_files },
    { title: "Features", items: product.features },
    { title: "Supported formats", items: product.supported_formats },
  ];
  const detailLists = details.filter(section => section.items.length > 0);

  return (
    <>
      <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
        <StorefrontHeader />
        <article className="mx-auto grid max-w-2xl gap-6 pb-10">
          <Link href="/explore" className="underline">Back to catalog</Link>
          {category && <Link href={`/categories/${category.slug}`} className="justify-self-start text-sm font-semibold underline underline-offset-4">{category.name}</Link>}
          <h1 className="text-4xl font-bold">{product.name}</h1>
          <p className="whitespace-pre-wrap">{product.summary}</p>
          <dl className="flex flex-wrap gap-x-8 gap-y-3 rounded-xl border border-ink/10 bg-white p-4">
            <div><dt className="text-sm text-ink/70">Author</dt><dd className="font-semibold">{product.author}</dd></div>
            {product.version && <div><dt className="text-sm text-ink/70">Version</dt><dd className="font-semibold">{product.version}</dd></div>}
            <div><dt className="text-sm text-ink/70">Price</dt><dd className="font-semibold">{productPriceLabel(product.price_amount, product.price_currency)}</dd></div>
          </dl>
          {product.preview_url && (
            <a href={product.preview_url} className="action justify-self-start" target="_blank" rel="noopener noreferrer">
              Open live preview (new tab)
            </a>
          )}
          {screenshots.data.length > 0 && <section aria-label="Product screenshots" className="grid gap-4">
            {screenshots.data.map(screenshot => (
              <img key={screenshot.id} src={`/screenshots/${screenshot.id}`} alt={screenshot.alt_text}
                loading="lazy" className="w-full rounded-xl border border-ink/10 bg-white" />
            ))}
          </section>}
          {product.description && <section className="grid gap-2">
            <h2 className="text-2xl font-bold">About this product</h2>
            <p className="whitespace-pre-wrap leading-relaxed">{product.description}</p>
          </section>}
          {detailLists.length > 0 && <div className="grid gap-4 sm:grid-cols-2">
            {detailLists.map(section => <section key={section.title} className="rounded-xl border border-ink/10 bg-white p-4">
              <h2 className="mb-2 text-lg font-bold">{section.title}</h2>
              <ul className="list-inside list-disc space-y-1">
                {section.items.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </section>)}
          </div>}
          {product.license_info && <section className="grid gap-2">
            <h2 className="text-xl font-bold">License information</h2>
            <p className="whitespace-pre-wrap">{product.license_info}</p>
          </section>}
          <EnquiryForm slug={product.slug} />
        </article>
      </main>
      <StorefrontFooter />
    </>
  );
}
