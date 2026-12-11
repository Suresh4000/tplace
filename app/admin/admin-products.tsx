import Link from "next/link";
import { SubmitButton } from "./submit-button";
import { createProduct, updateProductPreview, updateProductStatus } from "../actions";
import type { InboxParams } from "../../lib/enquiry-inbox";
import type { privateDatabase } from "../../lib/supabase";
import { containsPattern } from "../../lib/postgrest-search";
import { ScreenshotUpload } from "./screenshot-upload";
import { ScreenshotLayout } from "./screenshot-layout";
import { ProductDetailsForm } from "./product-details-form";
import { sellerReviewLabels } from "../../lib/marketplace-accounts";

const productStatuses = { draft: "Draft", published: "Published", unpublished: "Unpublished", archived: "Archived" };
const actionErrors: Record<string, string> = {
  preview: "Could not save the preview. Enter a valid HTTPS URL or leave the field blank.",
  product: "Could not save the product. Check the fields, use a unique slug, and provide an HTTPS URL for any preview.",
  details: "Could not save the product details. Check the field lengths, list entries, price, and currency code.",
  status: "Could not update the product status.",
};

export async function AdminProducts({ client, params, query }: {
  client: NonNullable<ReturnType<typeof privateDatabase>>;
  params: InboxParams;
  query: string;
}) {
  const actionError = typeof params.error === "string" && Object.hasOwn(actionErrors, params.error) ? actionErrors[params.error] : undefined;
  let productQuery = client.from("products").select("id,name,slug,status,review_status,preview_url,category_id,subcategory_slug,summary,description,documentation,changelog,author,version,technologies,included_files,features,supported_formats,license_info,price_amount,price_currency,featured,screenshots:product_screenshots(id,alt_text,is_cover)").order("name")
      .order("sort_position", { referencedTable: "screenshots", nullsFirst: false })
      .order("created_at", { referencedTable: "screenshots" }).order("id", { referencedTable: "screenshots" });
  if (query) {
    const pattern = containsPattern(query);
    productQuery = productQuery.or(`name.ilike.${pattern},slug.ilike.${pattern}`);
  }
  const [categories, products, subcategories] = await Promise.all([
    client.from("categories").select("id,slug,name").order("name"),
    productQuery,
    client.from("subcategories").select("category_id,slug,name").order("name"),
  ]);

  return (
    <>
      {actionError && <p role="alert" className="admin-feedback">{actionError}</p>}
      {typeof params.saved === "string" && ["product", "status", "created", "preview"].includes(params.saved) &&
        <p role="status" className="admin-feedback">{{ product: "Product details saved.", status: "Product status saved.", created: "Product draft created.", preview: "Preview URL saved." }[params.saved]}</p>}
      <section className="grid gap-4 rounded-2xl bg-white p-6">
        {categories.error || products.error || subcategories.error ? <p role="alert">Could not load the catalog.</p> : <>
          <details id="new-product" className="admin-editor" open={params.new === "1" || params.error === "product"}>
            <summary>Add a product</summary>
            <form action={createProduct} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label>Name<input name="name" required maxLength={120} className="field" /></label>
              <label>URL slug<input name="slug" required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="field" /></label>
              <label>Category<select name="category_id" required className="field">{categories.data.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label className="sm:col-span-2">Summary<textarea name="summary" required maxLength={1000} className="field" /></label>
              <label className="sm:col-span-2">Live preview URL (optional)<input type="url" name="preview_url" placeholder="https://" maxLength={2048} className="field" /></label>
              <SubmitButton pendingLabel="Creating…" className="action justify-self-start">Create draft</SubmitButton>
            </form>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{products.data.length} {products.data.length === 1 ? "product" : "products"}</h2>
            {query && <Link href="/admin?view=products" className="admin-text-link">Clear search</Link>}
          </div>
          {!products.data.length && <p>{query ? "No products match your search." : "No products yet."}</p>}
          <ul className="grid gap-2">
            {products.data.map(product => <li key={product.id} id={`product-${product.id}`} className="admin-editor grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="wrap-anywhere text-lg font-bold">{product.name}</h3>
                  <p className="text-sm text-ink/70">{categories.data.find(category => category.id === product.category_id)?.name}
                    {product.featured && " · Featured"}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="admin-pill" data-status={product.status}>{productStatuses[product.status as keyof typeof productStatuses] ?? product.status}</span>
                  {product.review_status && <span className="admin-pill">{sellerReviewLabels[product.review_status]}</span>}
                </div>
              </div>
              {product.status === "published" && <Link className="underline" href={`/products/${product.slug}`}>View product</Link>}
              <form action={updateProductStatus} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={product.id} />
                <label>Status for {product.name}
                  <select name="status" defaultValue={product.status} className="field">
                    {Object.entries(productStatuses).map(([value, label]) => <option key={value} value={value}
                      disabled={value === "published" && Boolean(product.review_status && product.review_status !== "approved")}>{label}</option>)}
                  </select>
                </label>
                <SubmitButton className="action">Update product status</SubmitButton>
              </form>
              {product.review_status === "pending" && <Link href="/admin?view=sellers" className="admin-text-link">Review this seller listing</Link>}
              <ProductDetailsForm product={product} categories={categories.data} subcategories={subcategories.data} />
              <details className="admin-editor" open={params.screenshotProduct === product.id || params.mediaProduct === product.id}>
                <summary>Screenshots and live preview</summary>
                <div className="mt-4 grid gap-4">
                  <form action={updateProductPreview} className="flex w-full flex-wrap items-end gap-3">
                    <input type="hidden" name="id" value={product.id} />
                    <label className="min-w-52 flex-1">Preview URL for {product.name}
                      <input type="url" name="preview_url" placeholder="https://" defaultValue={product.preview_url ?? ""} maxLength={2048} className="field" />
                    </label>
                    <SubmitButton className="action">Save preview</SubmitButton>
                  </form>
                  <div className="grid w-full gap-2">
                    {product.screenshots.length > 0 && (
                      <ScreenshotLayout
                        key={product.screenshots.map(shot => `${shot.id}:${shot.is_cover}`).join(",")}
                        productId={product.id} screenshots={product.screenshots}
                        feedback={params.screenshotProduct === product.id && typeof params.screenshotLayout === "string" ? params.screenshotLayout : undefined} />
                    )}
                    <ScreenshotUpload productId={product.id} />
                  </div>
                </div>
              </details>
            </li>)}
          </ul>
        </>}
      </section>
    </>
  );
}
