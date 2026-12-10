import Link from "next/link";
import type { ReactNode } from "react";
import { supportingPages } from "../lib/site";

export function StorefrontHeader() {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <Link href="/" className="text-3xl font-bold tracking-tight" aria-label="tplace home">tplace</Link>
      <nav aria-label="Storefront" className="flex flex-wrap items-center gap-5 text-sm font-semibold">
        <Link href="/explore" className="underline-offset-4 hover:underline">Explore</Link>
        <Link href="/#categories" className="underline-offset-4 hover:underline">Categories</Link>
        <Link href="/contact" className="underline-offset-4 hover:underline">Contact</Link>
      </nav>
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

export function InfoPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <>
      <main className="mx-auto min-h-96 max-w-6xl px-5 pt-6 pb-12 sm:px-8">
        <StorefrontHeader />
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
