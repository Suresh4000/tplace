import Link from "next/link";
import { redirect } from "next/navigation";
import { sellerCanEdit, sellerReviewLabels } from "../../lib/marketplace-accounts";
import { confirmedUser, privateDatabase } from "../../lib/supabase";
import { signOutAccount } from "../account/actions";
import { ProductDetailsForm } from "../admin/product-details-form";
import { ScreenshotUpload } from "../admin/screenshot-upload";
import { MarketHeader, StorefrontFooter } from "../storefront-shell";
import { applyToSell, createSellerProduct, submitSellerProduct, unpublishSellerProduct, updateSellerPreview, updateSellerProduct } from "./actions";

const feedbackMessages: Record<string, { text: string; error?: boolean }> = {
  "application-saved": { text: "Seller application submitted." },
  "application-error": { text: "Could not submit the seller application. Check your shop name.", error: true },
  "product-saved": { text: "Listing saved." },
  "product-error": { text: "Could not update the listing. Check the fields and whether the listing is still editable.", error: true },
  "duplicate-slug": { text: "This URL slug is already in use.", error: true },
  submitted: { text: "Listing submitted for review." },
  unpublished: { text: "Listing unpublished." },
};

async function SellerListings({ client, ownerId }: {
  client: NonNullable<ReturnType<typeof privateDatabase>>;
  ownerId: string;
}) {
  const [products, categories, subcategories] = await Promise.all([
    client.from("products").select("id,name,slug,status,review_status,preview_url,category_id,subcategory_slug,summary,description,documentation,changelog,author,version,technologies,included_files,features,supported_formats,license_info,price_amount,price_currency,featured,images:product_screenshots(id,alt_text)")
      .eq("owner_id", ownerId).order("name").order("sort_position", { referencedTable: "images", nullsFirst: false })
      .order("created_at", { referencedTable: "images" }).order("id", { referencedTable: "images" }),
    client.from("categories").select("id,name").order("name"),
    client.from("subcategories").select("category_id,slug,name").order("name"),
  ]);
  if (products.error || categories.error || subcategories.error) return <p role="alert">Could not load your catalog.</p>;

  return <>
    <details className="market-panel mt-6">
      <summary className="cursor-pointer font-bold">Add a product</summary>
      <form action={createSellerProduct} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label>Product name<input name="name" required maxLength={120} className="field" /></label>
        <label>URL slug<input name="slug" required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="field" /></label>
        <label>Category<select name="category_id" required className="field">{categories.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Live preview URL (optional)<input name="preview_url" type="url" maxLength={2048} className="field" /></label>
        <label className="sm:col-span-2">Summary<textarea name="summary" required maxLength={1000} className="field" /></label>
        <button className="market-button justify-self-start">Create draft</button>
      </form>
    </details>
    <section className="market-section">
      <h2>Your listings</h2>
      {!products.data.length && <p className="mt-2">You haven’t created a listing yet.</p>}
      <ul className="mt-3 grid gap-3">
        {products.data.map(product => {
          const editable = sellerCanEdit(product.status, product.review_status);
          return <li key={product.id} className="market-panel grid gap-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-lg font-bold">{product.name}</h3>
              <span className="market-label">{product.status === "published" ? "Published" :
                product.status === "archived" ? "Archived" : sellerReviewLabels[product.review_status] ?? product.status}</span>
            </div>
            {product.status === "published" && <div className="flex flex-wrap items-center gap-4">
              <Link href={`/products/${product.slug}`} className="underline">View product</Link>
              <form action={unpublishSellerProduct}><input type="hidden" name="id" value={product.id} /><button className="market-outline">Unpublish to edit</button></form>
            </div>}
            {editable && <>
              <ProductDetailsForm product={product} categories={categories.data} subcategories={subcategories.data} sellerAction={updateSellerProduct} />
              <details className="rounded-xl border border-ink/10 p-4">
                <summary className="cursor-pointer font-semibold">Screenshots and live preview</summary>
                <div className="mt-3 grid gap-4">
                  {product.images.length > 0 && <ul className="flex flex-wrap gap-3">
                    {product.images.map(image => <li key={image.id} className="max-w-36">
                      <img src={`/seller/screenshots/${image.id}`} loading="lazy" alt={image.alt_text} className="aspect-video rounded-md bg-paper object-cover" />
                    </li>)}
                  </ul>}
                  <ScreenshotUpload productId={product.id} />
                  <form action={updateSellerPreview} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={product.id} />
                    <label className="min-w-0 flex-auto">Live preview URL
                      <input name="preview_url" type="url" defaultValue={product.preview_url ?? ""} maxLength={2048} className="field" />
                    </label>
                    <button className="action">Save preview</button>
                  </form>
                </div>
              </details>
              <form action={submitSellerProduct}>
                <input type="hidden" name="id" value={product.id} />
                <button className="market-button">Submit for review</button>
              </form>
            </>}
          </li>;
        })}
      </ul>
    </section>
  </>;
}

export default async function SellerDashboard({ searchParams }: { searchParams: Promise<{ feedback?: string }> }) {
  const user = await confirmedUser();
  if (!user) redirect("/account/login");
  const client = privateDatabase();
  const profile = await client?.from("catalog_owners").select("id,name,seller_status").eq("user_id", user.id).maybeSingle();
  const { feedback } = await searchParams;
  const message = feedback && Object.hasOwn(feedbackMessages, feedback) ? feedbackMessages[feedback] : null;
  const approved = profile?.data?.seller_status === "approved";

  return <div className="market">
    <MarketHeader />
    <main className="market-width market-browse">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><h1>Seller dashboard</h1>{profile?.data && <p className="market-muted mt-2">{profile.data.name}</p>}</div>
        <div className="flex flex-wrap gap-2">
          <Link href="/account" className="market-outline">Buyer dashboard</Link>
          <form action={signOutAccount}><button className="market-outline">Sign out</button></form>
        </div>
      </header>
      {message && <p className="mt-4" role={message.error ? "alert" : "status"}>{message.text}</p>}
      {!client || !profile || profile.error ? <p role="alert" className="mt-4">Could not load your seller account.</p> :
        approved && profile.data ? <SellerListings client={client} ownerId={profile.data.id} /> :
          <section className="market-panel mt-6 grid gap-3">
            <h2 className="text-xl font-bold">{profile.data?.seller_status === "pending" ? "Application in review" : "Apply to sell"}</h2>
            {profile.data?.seller_status === "pending" ? <p>Super admin reviews applications before sellers can create listings.</p> :
              <form action={applyToSell} className="grid max-w-md gap-3">
                {profile.data?.seller_status === "declined" && <p>Your previous application was declined. You can apply again.</p>}
                <label>Shop name<input name="name" defaultValue={profile.data?.name} required minLength={2} maxLength={100} className="field" /></label>
                <button className="market-button justify-self-start">Submit application</button>
              </form>}
          </section>}
    </main>
    <StorefrontFooter />
  </div>;
}
