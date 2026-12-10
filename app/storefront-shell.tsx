import Link from "next/link";
import type { ReactNode } from "react";
import type { CatalogCategory } from "../lib/catalog";
import { supportingPages } from "../lib/site";

export const categoryPresentation: Record<string, { symbol: string; text: string }> = {
  "figma-design-files": { symbol: "◈", text: "UI kits and design files" },
  "code-templates": { symbol: "❮❯", text: "Website and app starters" },
  "wordpress-templates": { symbol: "▤", text: "Themes and site layouts" },
  "images-and-graphics": { symbol: "✳", text: "Icons and visual assets" },
};

export function MarketHeader({ categories, active, query = "" }: {
  categories?: CatalogCategory[];
  active?: string;
  query?: string;
}) {
  return (
    <header className="market-header">
      <div className="market-width market-top">
        <Link href="/" className="market-logo" aria-label="tplace home"><span aria-hidden="true">✦</span>tplace</Link>
        <form action="/explore" method="get" role="search" aria-label="Storefront search" className="market-header-search">
          <label className="sr-only" htmlFor="storefront-search">Search digital assets</label>
          <span className="market-search-icon" aria-hidden="true" />
          <input key={query} id="storefront-search" name="q" type="search" maxLength={100} defaultValue={query} placeholder="Search assets…" />
          <button type="submit">Search</button>
        </form>
        <nav className="market-header-links" aria-label="Storefront">
          <Link href="/contact" aria-current={active === "contact" ? "page" : undefined}>Contact</Link>
          <Link href="/explore" className="market-header-explore" aria-current={active === "explore" ? "page" : undefined}>
            Explore <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
      <div className="market-category-bar">
        <nav className="market-width market-taxonomy" aria-label="Asset categories">
          {categories?.length ? categories.map(category => <Link key={category.id} href={`/categories/${category.slug}`}
            aria-current={active === category.slug ? "page" : undefined}>
            <span className="market-nav-icon" data-category={category.slug} aria-hidden="true">{categoryPresentation[category.slug]?.symbol ?? "◇"}</span>
            <span>{category.name}</span>
          </Link>) : <Link href="/#categories"><span className="market-nav-icon" aria-hidden="true">◇</span>Browse by category</Link>}
        </nav>
      </div>
    </header>
  );
}

export function StorefrontFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-5 pb-8 sm:px-8">
      <nav aria-label="About and policies" className="flex flex-wrap gap-x-6 gap-y-3 border-t border-ink/15 pt-6 text-sm font-semibold">
        {Object.values(supportingPages).map(page => (
          <Link key={page.path} href={page.path} className="underline-offset-4 hover:underline">{page.title}</Link>
        ))}
      </nav>
    </footer>
  );
}

export function InfoPage({ title, intro, children, active }: { title: string; intro: string; children: ReactNode; active?: "contact" }) {
  return (
    <>
      <MarketHeader active={active} />
      <main className="mx-auto min-h-96 max-w-6xl px-5 pt-10 pb-12 sm:px-8">
        <article className="mx-auto grid max-w-3xl gap-8">
          <header className="grid gap-4">
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{title}</h1>
            <p className="text-lg leading-relaxed text-ink/80">{intro}</p>
          </header>
          <div className="info-copy grid gap-7 leading-relaxed">{children}</div>
        </article>
      </main>
      <StorefrontFooter />
    </>
  );
}
