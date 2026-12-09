import Link from "next/link";
import { notFound } from "next/navigation";
import { publicDatabase } from "../../../lib/supabase";
import { EnquiryForm } from "./enquiry-form";

export const dynamic = "force-dynamic";

export default async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const client = publicDatabase();
  if (!client) notFound();
  const { data: product, error } = await client.from("products").select("id,slug,name,summary,preview_url")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw new Error("Could not load product.");
  if (!product) notFound();
  const { data: screenshots, error: screenshotError } = await client
    .from("product_screenshots").select("id,alt_text").eq("product_id", product.id).order("created_at");
  if (screenshotError) throw new Error("Could not load product screenshots.");

  return (
    <main className="mx-auto grid max-w-2xl gap-6 px-5 py-10">
      <Link href="/" className="underline">Back to catalog</Link>
      <h1 className="text-4xl font-bold">{product.name}</h1>
      <p className="whitespace-pre-wrap">{product.summary}</p>
      {product.preview_url && (
        <a href={product.preview_url} className="action justify-self-start" target="_blank" rel="noopener noreferrer">
          Open live preview (new tab)
        </a>
      )}
      {screenshots.length > 0 && <section aria-label="Product screenshots" className="grid gap-4">
        {screenshots.map(screenshot => (
          <img key={screenshot.id} src={`/screenshots/${screenshot.id}`} alt={screenshot.alt_text}
            loading="lazy" className="w-full rounded-xl border border-ink/10 bg-white" />
        ))}
      </section>}
      <EnquiryForm slug={product.slug} />
    </main>
  );
}
