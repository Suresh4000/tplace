import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin, privateDatabase } from "../../lib/supabase";
import { createProduct, logout, updateProductPreview, updateProductStatus } from "../actions";
import type { InboxParams } from "../../lib/enquiry-inbox";
import { ScreenshotUpload } from "./screenshot-upload";
import { ScreenshotLayout } from "./screenshot-layout";
import { ProductDetailsForm } from "./product-details-form";
import { CatalogTaxonomy } from "./catalog-taxonomy";
import { EnquiryInbox } from "./enquiry-inbox";

export const dynamic = "force-dynamic";

const productStatuses = { draft: "Draft", published: "Published", unpublished: "Unpublished", archived: "Archived" };
const actionErrors: Record<string, string> = {
  preview: "Could not save the preview. Enter a valid HTTPS URL or leave the field blank.",
  product: "Could not save the product. Check the fields, use a unique slug, and provide an HTTPS URL for any preview.",
  details: "Could not save the product details. Check the field lengths, list entries, price, and currency code.",
  status: "Could not update the product status.",
};

export default async function Admin({ searchParams }: { searchParams: Promise<InboxParams> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const client = privateDatabase();
  const params = await searchParams;
  const actionError = typeof params.error === "string" ? params.error : undefined;
  const saved = typeof params.saved === "string" ? params.saved : undefined;
  if (!client) return <main className="p-8">Admin database access is not configured.</main>;

  const [categories, products, subcategories] = await Promise.all([
    client.from("categories").select("id,slug,name").order("name"),
    client.from("products").select("id,name,slug,status,preview_url,category_id,subcategory_slug,summary,description,documentation,changelog,author,version,technologies,included_files,features,supported_formats,license_info,price_amount,price_currency,featured,screenshots:product_screenshots(id,alt_text,is_cover)").order("name")
      .order("sort_position", { referencedTable: "screenshots", nullsFirst: false })
      .order("created_at", { referencedTable: "screenshots" }).order("id", { referencedTable: "screenshots" }),
    client.from("subcategories").select("category_id,slug,name").order("name"),
  ]);

  return (
    <main className="mx-auto grid max-w-4xl gap-8 px-5 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">tplace admin</h1>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="#enquiries" className="underline">Enquiry inbox</Link>
          <form action={logout}><button className="action">Sign out</button></form>
        </div>
      </header>
      {actionError && Object.hasOwn(actionErrors, actionError) && <p role="alert">{actionErrors[actionError]}</p>}
      {saved === "product" && <p role="status">Product details saved.</p>}
      {saved === "status" && <p role="status">Product status saved.</p>}
      {categories.error || subcategories.error
        ? <p role="alert">Could not load categories and subcategories.</p>
        : <CatalogTaxonomy categories={categories.data} subcategories={subcategories.data} saved={saved} error={actionError} />}
      <section className="grid gap-4 rounded-2xl bg-white p-6">
        <h2 className="text-2xl font-bold">Products</h2>
        {categories.error || products.error || subcategories.error ? <p role="alert">Could not load the catalog.</p> : <>
          <form action={createProduct} className="grid gap-3">
            <label>Name<input name="name" required maxLength={120} className="field" /></label>
            <label>URL slug<input name="slug" required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="field" /></label>
            <label>Category<select name="category_id" required className="field">{categories.data.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label>Summary<textarea name="summary" required maxLength={1000} className="field" /></label>
            <label>Live preview URL (optional)<input type="url" name="preview_url" placeholder="https://" maxLength={2048} className="field" /></label>
            <button className="action justify-self-start">Create draft</button>
          </form>
          <ul className="grid gap-2">
            {products.data.map(product => <li key={product.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
              <span>{product.name} · {product.status}{product.featured && " · Featured"}</span>
              {product.status === "published" && <Link className="underline" href={`/products/${product.slug}`}>View product</Link>}
              <form action={updateProductStatus} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={product.id} />
                <label>Status for {product.name}
                  <select name="status" defaultValue={product.status} className="field">
                    {Object.entries(productStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <button className="action">Update product status</button>
              </form>
              <ProductDetailsForm product={product} categories={categories.data} subcategories={subcategories.data} />
              <form action={updateProductPreview} className="flex w-full flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={product.id} />
                <label className="min-w-52 flex-1">Preview URL for {product.name}
                  <input type="url" name="preview_url" placeholder="https://" defaultValue={product.preview_url ?? ""} maxLength={2048} className="field" />
                </label>
                <button className="action">Save preview</button>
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
            </li>)}
          </ul>
        </>}
      </section>
      <EnquiryInbox client={client} params={params} />
    </main>
  );
}
