import Link from "next/link";
import { notFound } from "next/navigation";
import catalog from "../catalog-samples.json";
import { publicDatabase } from "../lib/supabase";

export const dynamic = "force-dynamic";

export default async function Home() {
  const client = publicDatabase();
  if (!client && process.env.NODE_ENV === "production" && process.env.TPLACE_SAMPLE_CATALOG !== "true") {
    notFound();
  }
  const live = client && await client.from("products").select("slug,name,summary").eq("status", "published").order("name");
  if (live?.error) throw new Error("Could not load the catalog.");

  return (
    <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
      <header className="mb-8 flex items-center justify-between">
        <span className="text-3xl font-bold tracking-tight">tplace</span>
        <Link href="#catalog" className="font-semibold underline underline-offset-4">Explore</Link>
      </header>
      <section className="rounded-3xl bg-accent px-7 py-12 sm:px-12 sm:py-20">
        <h1 className="max-w-3xl text-5xl leading-none font-bold tracking-tight sm:text-7xl">
          Build something good.
        </h1>
        <p className="mt-5 text-lg">Design files, templates and graphics for your next project.</p>
        <Link href="#catalog" className="mt-7 inline-block rounded-lg bg-ink px-5 py-3 font-semibold text-white">
          Explore assets
        </Link>
      </section>
      <section id="catalog" aria-labelledby="catalog-heading" className="py-10">
        <h2 id="catalog-heading" className="mb-2 text-3xl font-bold">Explore assets</h2>
        {!live && <p className="mb-6 text-ink/75">Sample catalog</p>}
        {live?.data?.length === 0 && <p className="mb-6 text-ink/75">No products have been published yet.</p>}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {live ? live.data?.map(product => (
            <li key={product.slug} className="rounded-2xl border border-ink/10 bg-white p-5">
              <h3 className="text-lg font-bold"><Link href={`/products/${product.slug}`} className="underline">{product.name}</Link></h3>
              <p className="mt-2 text-sm leading-relaxed">{product.summary}</p>
            </li>
          )) : catalog.categories.map((category) => {
            const product = catalog.products.find((item) => item.category === category.slug);
            if (!product) return null;

            return (
              <li key={category.slug} className="rounded-2xl border border-ink/10 bg-white p-5">
                <p className="text-sm text-ink/75">{category.name}</p>
                <h3 className="mt-2 text-lg font-bold">{product.name}</h3>
                <p className="mt-2 text-sm leading-relaxed">{product.description}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
