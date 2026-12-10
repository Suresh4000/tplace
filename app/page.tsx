import Link from "next/link";
import { loadCatalogCategories, loadCatalogProducts } from "../lib/catalog";
import { publicMetadata } from "../lib/site";
import { CatalogCards } from "./catalog-view";
import { StorefrontFooter, StorefrontHeader } from "./storefront-shell";

export const dynamic = "force-dynamic";
export const metadata = {
  ...publicMetadata({
    title: "Digital asset catalog",
    description: "Discover design files, code and WordPress templates, and graphics. Preview products and send an enquiry to tplace.",
    path: "/",
  }),
  title: { absolute: "Digital asset catalog | tplace" },
};

export default async function Home() {
  const [categories, { products, isSample }, featured] = await Promise.all([
    loadCatalogCategories(),
    loadCatalogProducts({ limit: 6, featured: false }),
    loadCatalogProducts({ limit: 3, featured: true }),
  ]);

  return (
    <>
      <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
        <StorefrontHeader />
        <section className="rounded-3xl bg-accent px-7 py-12 sm:px-12 sm:py-20">
          <h1 className="max-w-3xl text-5xl leading-none font-bold tracking-tight sm:text-7xl">
            Build something good.
          </h1>
          <p className="mt-5 text-lg">Design files, templates and graphics for your next project.</p>
          <Link href="/explore" className="action mt-7 inline-block px-5 py-3">Explore assets</Link>
        </section>
        {featured.products.length > 0 && <section aria-labelledby="featured-heading" className="pt-10">
          <h2 id="featured-heading" className="mb-4 text-3xl font-bold">{isSample ? "Featured sample products" : "Featured products"}</h2>
          <CatalogCards products={featured.products} categories={categories} isSample={featured.isSample} />
        </section>}
        <section id="categories" aria-labelledby="categories-heading" className="scroll-mt-6 pt-10">
          <h2 id="categories-heading" className="mb-4 text-3xl font-bold">Browse by category</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map(category => (
              <li key={category.id}>
                <Link href={`/categories/${category.slug}`} className="flex h-full items-center justify-between gap-4 rounded-xl border border-ink/10 bg-white px-5 py-4 font-semibold hover:border-ink/50">
                  {category.name}<span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {(products.length > 0 || featured.products.length === 0) && <section id="catalog" aria-labelledby="catalog-heading" className="py-10">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="catalog-heading" className="text-3xl font-bold">{isSample ? "Sample catalog" : "Browse products"}</h2>
            <Link href="/explore" className="text-sm font-semibold underline underline-offset-4">View all assets</Link>
          </div>
          {products.length ? <CatalogCards products={products} categories={categories} isSample={isSample} />
            : <p>No products have been published yet.</p>}
        </section>}
      </main>
      <StorefrontFooter />
    </>
  );
}
