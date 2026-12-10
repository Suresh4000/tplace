import Link from "next/link";
import { notFound } from "next/navigation";
import { productPriceLabel } from "../lib/product-details";
import { MarketHeader, StorefrontFooter } from "./storefront-shell";
import { CatalogCategoryFields } from "./catalog-category-fields";
import { ExploreFilterPanel } from "./explore-filter-panel";
import { CategoryCardDetails } from "./category-card-details";
import {
  catalogPageSize, loadCatalogCategories, loadCatalogProducts, loadCatalogSubcategories, readCatalogFilters,
  type CatalogCategory, type CatalogParams, type CatalogProduct,
} from "../lib/catalog";

export function CatalogCards({
  products, categories, isSample, list = false, editorial = false, overlay = false,
}: { products: CatalogProduct[]; categories: CatalogCategory[]; isSample: boolean; list?: boolean; editorial?: boolean; overlay?: boolean }) {
  const categoryLookup = new Map(categories.map(category => [category.id, category]));
  return (
    <ul className={`market-cards${list ? " market-cards-list" : ""}${editorial ? " market-cards-editorial" : ""}${overlay ? " market-cards-overlay" : ""}`}>
      {products.map(product => {
        const category = categoryLookup.get(product.category_id);
        const panelId = overlay ? `category-card-details-${product.slug}` : undefined;
        return (
          <li key={product.slug} className="market-card" data-category={editorial ? category?.slug : undefined}>
            <div className="market-card-media">
              {product.screenshot ? (
                <img src={`/screenshots/${product.screenshot.id}`} alt={product.screenshot.alt_text}
                  loading="lazy" className="market-cover" />
              ) : editorial ? (
                <div className="market-cover market-card-art" aria-hidden="true">
                  <span /><span /><span />
                </div>
              ) : <div className="market-cover market-cover-default" data-category={category?.slug} aria-hidden="true"><span>✦</span></div>}
            </div>
            {panelId && <CategoryCardDetails panelId={panelId} name={product.name} />}
            <div className="market-card-body" id={panelId}>
              <p className="market-label">{category?.name}</p>
              <h3>
                {isSample ? product.name : (
                  <Link href={`/products/${product.slug}`}><span>{product.name}</span>{editorial && <span className="market-card-arrow" aria-hidden="true">↗</span>}</Link>
                )}
              </h3>
              <p className="market-muted">by {product.author}</p>
              <p className="market-summary">{product.summary}</p>
              <div className="market-card-actions">
                <strong>{productPriceLabel(product.price_amount, product.price_currency)}</strong>
                {product.preview_url && <a href={product.preview_url} target="_blank" rel="noopener noreferrer"
                  aria-label={`Live preview of ${product.name} (opens in new tab)`}>Live preview ↗</a>}
              </div>
            </div>
          </li>
      ); })}
    </ul>
  );
}

export async function CatalogView({ params, categorySlug }: { params: CatalogParams; categorySlug?: string }) {
  const [categories, subcategories] = await Promise.all([loadCatalogCategories(), loadCatalogSubcategories()]);
  const filters = readCatalogFilters(params);
  const category = categories.find(item => item.slug === (categorySlug ?? filters.categorySlug));
  if (categorySlug && !category) notFound();
  const subcategory = subcategories.find(item => item.slug === filters.subcategorySlug &&
    (!category || item.category_id === category.id));
  const categoryOptions = categories.map(item => ({ id: item.slug, name: item.name }));
  const subcategoryOptions = subcategories.flatMap(item => {
    const parent = categories.find(parent => parent.id === item.category_id);
    return parent ? [{ ...item, category_id: parent.slug }] : [];
  });

  const { products, count, isSample } = await loadCatalogProducts({
    ...filters, categoryId: category?.id, subcategorySlug: subcategory?.slug,
  });
  const path = categorySlug ? `/categories/${categorySlug}` : "/explore";
  const pageCount = Math.ceil(count / catalogPageSize);
  const activeCount = [
    filters.query, category && !categorySlug, subcategory, filters.pricing, filters.previewOnly, filters.sort === "za",
  ].filter(Boolean).length;

  function pageHref(page: number) {
    const query = new URLSearchParams();
    if (filters.query) query.set("q", filters.query);
    if (filters.sort === "za") query.set("sort", "za");
    if (!categorySlug && category) query.set("category", category.slug);
    if (subcategory) query.set("subcategory", subcategory.slug);
    if (filters.pricing) query.set("pricing", filters.pricing);
    if (filters.previewOnly) query.set("preview", "1");
    if (page > 1) query.set("page", String(page));
    return query.size ? `${path}?${query}` : path;
  }

  return (
    <div className="market">
      <MarketHeader categories={categories} active={categorySlug ?? "explore"} query={filters.query} />
      <main className="market-width market-browse">
        <p className="market-breadcrumb"><Link href="/">Home</Link> / {categorySlug ? <><Link href="/explore">Explore</Link> / {category?.name}</> : "Explore"}</p>
        <h1>{categorySlug ? category?.name : "Explore digital assets"}</h1>
        <div className="market-browse-grid">
          <ExploreFilterPanel activeCount={activeCount}>
            <form action={path} method="get" aria-label="Filter products" className="market-panel market-filters">
              <h2>Filters</h2>
              <label className="grow text-sm font-semibold">
                Search
                <input type="search" name="q" defaultValue={filters.query} maxLength={100} placeholder="Product name or description" className="field font-normal" />
              </label>
              <CatalogCategoryFields key={`${category?.slug ?? ""}:${subcategory?.slug ?? ""}`}
                categories={categoryOptions} subcategories={subcategoryOptions}
                initialCategory={category?.slug ?? ""} initialSubcategory={subcategory?.slug ?? ""} fixed={Boolean(categorySlug)} />
              <label className="text-sm font-semibold">
                Pricing
                <select name="pricing" defaultValue={filters.pricing ?? ""} className="field font-normal">
                  <option value="">Any pricing</option>
                  <option value="listed">Listed price</option>
                  <option value="enquiry">Enquire for pricing</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="preview" value="1" defaultChecked={filters.previewOnly} /> Live preview available
              </label>
              <label className="text-sm font-semibold">
                Sort by
                <select name="sort" defaultValue={filters.sort} className="field font-normal">
                  <option value="az">Name A–Z</option>
                  <option value="za">Name Z–A</option>
                </select>
              </label>
              <button type="submit" className="market-button">Apply filters</button>
            </form>
          </ExploreFilterPanel>
          <section aria-labelledby="catalog-results" className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="catalog-results" className="text-xl font-bold wrap-anywhere">{count} {count === 1 ? "product" : "products"}{isSample ? " in the sample catalog" : ""}{filters.query && ` for “${filters.query}”`}</h2>
              {activeCount > 0 &&
                <Link href={path} className="text-sm font-semibold underline underline-offset-4">Clear filters</Link>}
            </div>
            {products.length > 0 ? (
              <CatalogCards products={products} categories={categories} isSample={isSample}
                list={!categorySlug} editorial={Boolean(categorySlug)} overlay={Boolean(categorySlug)} />
            ) : (
              <p className="rounded-xl border border-ink/10 bg-white p-6">
                {filters.page > 1 ? "This page has no products." : "No products match the current selection."}
              </p>
            )}
            {(pageCount > 1 || filters.page > 1) && <nav aria-label="Catalog pages" className="mt-7 flex flex-wrap items-center gap-5">
              {filters.page > 1 && <Link href={pageHref(products.length ? filters.page - 1 : 1)} className="underline underline-offset-4">
                {products.length ? "Previous" : "First page"}
              </Link>}
              {pageCount > 0 && filters.page <= pageCount && <span className="text-sm">Page {filters.page} of {pageCount}</span>}
              {filters.page < pageCount && <Link href={pageHref(filters.page + 1)} className="underline underline-offset-4">Next</Link>}
            </nav>}
          </section>
        </div>
      </main>
      <StorefrontFooter />
    </div>
  );
}
