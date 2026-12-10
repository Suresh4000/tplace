import Link from "next/link";
import { loadCatalogCategories, loadCatalogProducts } from "../lib/catalog";
import { publicMetadata } from "../lib/site";
import { CatalogCards } from "./catalog-view";
import { MarketHeader, StorefrontFooter } from "./storefront-shell";

export const dynamic = "force-dynamic";

export const metadata = publicMetadata({
  title: "Digital asset marketplace",
  description: "Discover design files, templates and graphics. Preview products and send an enquiry to tplace.",
  path: "/",
});

const categoryStyles: Record<string, { symbol: string; text: string }> = {
  "figma-design-files": { symbol: "◈", text: "UI kits and design files" },
  "code-templates": { symbol: "❮❯", text: "Website and app starters" },
  "wordpress-templates": { symbol: "▤", text: "Themes and site layouts" },
  "images-and-graphics": { symbol: "✳", text: "Icons and visual assets" },
};

export default async function Home() {
  const [categories, featured, catalog] = await Promise.all([
    loadCatalogCategories(),
    loadCatalogProducts({ limit: 3, featured: true }),
    loadCatalogProducts({ limit: 6, featured: false }),
  ]);

  return (
    <div className="market">
      <MarketHeader categories={categories} />
      <main className="market-width">
        <section className="market-hero">
          <div className="market-hero-copy">
            <h1>Find your next<br />creative asset<span>.</span></h1>
            <p>Design files, website templates and graphics for your next project.</p>
            <form className="market-search" role="search" action="/explore">
              <label className="sr-only" htmlFor="home-search">Search digital assets</label>
              <input id="home-search" name="q" type="search" maxLength={100} placeholder="Search digital assets…" />
              <button className="market-button" type="submit">Search</button>
            </form>
          </div>
          <div className="market-hero-art" aria-hidden="true" />
        </section>
        <section id="categories" className="market-section">
          <h2>Browse by category</h2>
          <ul className="market-categories">
            {categories.map(category => (
              <li key={category.id}>
                <Link href={`/categories/${category.slug}`}>
                  <span className="market-category-icon" aria-hidden="true">{categoryStyles[category.slug]?.symbol ?? "◇"}</span>
                  <span><strong>{category.name}</strong><small>{categoryStyles[category.slug]?.text}</small></span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {featured.products.length > 0 && <section className="market-section">
          <div className="market-section-title"><h2>{featured.isSample ? "Featured sample assets" : "Featured assets"}</h2>
            <Link href="/explore">Explore all assets →</Link>
          </div>
          <CatalogCards products={featured.products} categories={categories} isSample={featured.isSample} />
        </section>}
        {(catalog.products.length > 0 || featured.products.length === 0) && <section className="market-section">
          <div className="market-section-title"><h2>{catalog.isSample ? "Sample catalog" : "Browse assets"}</h2>
            <Link href="/explore">Explore all assets →</Link>
          </div>
          {catalog.products.length ? <CatalogCards products={catalog.products} categories={categories} isSample={catalog.isSample} />
            : <p>No products have been published yet.</p>}
        </section>}
      </main>
      <StorefrontFooter />
    </div>
  );
}
