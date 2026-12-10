import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { loadCatalogCategories } from "../../../lib/catalog";
import { productPriceLabel } from "../../../lib/product-details";
import { publicMetadata } from "../../../lib/site";
import { publicDatabase } from "../../../lib/supabase";
import { EnquiryForm } from "../../enquiry-form";
import { MarketHeader, StorefrontFooter } from "../../storefront-shell";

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
    <div className="market">
      <MarketHeader categories={categories} />
      <main className="market-width market-browse">
        <p className="market-breadcrumb"><Link href="/">Home</Link> / <Link href="/explore">Explore</Link>
          {category && <> / <Link href={`/categories/${category.slug}`}>{category.name}</Link></>}
        </p>
        <article>
          <header className="market-product-title">
            <h1>{product.name}</h1>
            <p className="market-muted">By {product.author}</p>
          </header>
          <div className="market-product-grid">
            <aside className="market-panel market-product-aside" aria-label="Pricing and product actions">
              <p className="market-label">Pricing</p>
              <p className="market-price">{productPriceLabel(product.price_amount, product.price_currency)}</p>
              <a href="#enquiry" className="market-button">Send an enquiry</a>
              {product.preview_url && <a href={product.preview_url} className="market-outline" target="_blank" rel="noopener noreferrer"
                aria-label="Live preview (opens in new tab)">Live preview ↗</a>}
              <dl>
                {category && <div><dt>Category</dt><dd>{category.name}</dd></div>}
                {product.version && <div><dt>Version</dt><dd>{product.version}</dd></div>}
                {product.supported_formats.length > 0 && <div><dt>Formats</dt><dd>{product.supported_formats.join(", ")}</dd></div>}
              </dl>
            </aside>
            <div className="market-product-body">
              {screenshots.data.length > 0 && <section aria-label="Product screenshots" className="market-gallery">
                {screenshots.data.map((screenshot, index) => (
                  <img key={screenshot.id} src={`/screenshots/${screenshot.id}`} alt={screenshot.alt_text}
                    loading={index === 0 ? "eager" : "lazy"} />
                ))}
              </section>}
              <section className="market-panel grid gap-3">
                <h2>About this product</h2>
                <p className="whitespace-pre-wrap leading-relaxed">{product.summary}</p>
                {product.description && product.description !== product.summary && <p className="whitespace-pre-wrap leading-relaxed">{product.description}</p>}
              </section>
              {detailLists.length > 0 && <div className="grid gap-4 sm:grid-cols-2">
                {detailLists.map(section => <section key={section.title} className="market-panel">
                  <h2 className="mb-2 text-lg font-bold">{section.title}</h2>
                  <ul className="list-inside list-disc space-y-1">
                    {section.items.map((item, index) => <li key={index}>{item}</li>)}
                  </ul>
                </section>)}
              </div>}
              {product.license_info && <section className="market-panel grid gap-2">
                <h2 className="text-xl font-bold">License information</h2>
                <p className="whitespace-pre-wrap">{product.license_info}</p>
              </section>}
              <section id="enquiry" className="market-enquiry"><EnquiryForm slug={product.slug} /></section>
            </div>
          </div>
        </article>
      </main>
      <StorefrontFooter />
    </div>
  );
}
