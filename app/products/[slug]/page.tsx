import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { loadCatalogCategories, loadCatalogProducts, type CatalogCategory } from "../../../lib/catalog";
import { productPriceLabel } from "../../../lib/product-details";
import { publicMetadata } from "../../../lib/site";
import { publicDatabase } from "../../../lib/supabase";
import { EnquiryForm } from "../../enquiry-form";
import { CatalogCards } from "../../catalog-view";
import { MarketHeader, StorefrontFooter } from "../../storefront-shell";
import { ScreenshotGallery } from "./screenshot-gallery";

export const dynamic = "force-dynamic";

const loadProduct = cache(async (slug: string) => {
  const client = publicDatabase();
  if (!client) notFound();
  const { data: product, error } = await client.from("products")
    .select("slug,name,summary,preview_url,category_id,subcategory_slug,description,documentation,changelog,author,version,technologies,included_files,features,supported_formats,license_info,price_amount,price_currency,product_screenshots(id,alt_text,is_cover)")
    .eq("slug", slug).eq("status", "published")
    .order("sort_position", { referencedTable: "product_screenshots", nullsFirst: false })
    .order("created_at", { referencedTable: "product_screenshots" })
    .order("id", { referencedTable: "product_screenshots" })
    .maybeSingle();
  if (error) throw new Error("Could not load product.");
  if (!product) notFound();
  return product;
});

type ProductPageProps = { params: Promise<{ slug: string }> };

async function loadRelatedProducts(product: Awaited<ReturnType<typeof loadProduct>>) {
  const scope = { categoryId: product.category_id, excludeSlug: product.slug, limit: 3, includeCount: false };
  if (!product.subcategory_slug) return (await loadCatalogProducts(scope)).products;

  const { products: sameSubcategory } = await loadCatalogProducts({ ...scope, subcategorySlug: product.subcategory_slug });
  if (sameSubcategory.length === scope.limit) return sameSubcategory;

  const { products: sameCategory } = await loadCatalogProducts(scope);
  const seen = new Set(sameSubcategory.map(item => item.slug));
  return [...sameSubcategory, ...sameCategory.filter(item => !seen.has(item.slug))].slice(0, scope.limit);
}

async function RelatedProducts({ product, categories }: {
  product: Awaited<ReturnType<typeof loadProduct>>;
  categories: CatalogCategory[];
}) {
  const related = await loadRelatedProducts(product);
  if (!related.length) return null;
  return (
    <section className="market-section" aria-labelledby="related-products">
      <h2 id="related-products">Related products</h2>
      <CatalogCards products={related} categories={categories} isSample={false} />
    </section>
  );
}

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
  const { slug } = await params;
  const [product, categories] = await Promise.all([
    loadProduct(slug),
    loadCatalogCategories(),
  ]);
  const screenshots = product.product_screenshots;
  const cover = screenshots.find(screenshot => screenshot.is_cover);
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
            {(product.documentation || product.changelog) && <nav className="market-product-sections" aria-label="Product information">
              <a href="#overview">Overview</a>
              {product.documentation && <a href="#documentation">Documentation</a>}
              {product.changelog && <a href="#changelog">Changelog</a>}
            </nav>}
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
              <ScreenshotGallery key={`${product.slug}:${cover?.id ?? ""}`} screenshots={screenshots} coverId={cover?.id} />
              <section id="overview" className="market-panel grid gap-3">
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
              {product.documentation && <section id="documentation" className="market-panel grid gap-2">
                <h2>Documentation</h2>
                <p className="whitespace-pre-wrap leading-relaxed">{product.documentation}</p>
              </section>}
              {product.changelog && <section id="changelog" className="market-panel grid gap-2">
                <h2>Changelog</h2>
                <p className="whitespace-pre-wrap leading-relaxed">{product.changelog}</p>
              </section>}
              <section id="enquiry" className="market-enquiry"><EnquiryForm slug={product.slug} /></section>
            </div>
          </div>
        </article>
        <Suspense fallback={null}>
          <RelatedProducts product={product} categories={categories} />
        </Suspense>
      </main>
      <StorefrontFooter />
    </div>
  );
}
