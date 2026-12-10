import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin, privateDatabase } from "../../lib/supabase";
import { createProduct, logout, updateEnquiry, updateProductPreview, updateProductStatus } from "../actions";
import { ScreenshotUpload } from "./screenshot-upload";
import { ProductDetailsForm } from "./product-details-form";
import { CatalogTaxonomy } from "./catalog-taxonomy";

export const dynamic = "force-dynamic";

const statuses = { new: "New", contacted: "Contacted", in_discussion: "In discussion", converted: "Converted", closed: "Closed" };
const productStatuses = { draft: "Draft", published: "Published", unpublished: "Unpublished", archived: "Archived" };
const actionErrors: Record<string, string> = {
  update: "Could not update the enquiry.",
  preview: "Could not save the preview. Enter a valid HTTPS URL or leave the field blank.",
  product: "Could not save the product. Check the fields, use a unique slug, and provide an HTTPS URL for any preview.",
  details: "Could not save the product details. Check the field lengths, list entries, price, and currency code.",
  status: "Could not update the product status.",
};

export default async function Admin({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const client = privateDatabase();
  const { error: actionError, saved } = await searchParams;
  if (!client) return <main className="p-8">Admin database access is not configured.</main>;

  const [categories, products, enquiries, subcategories] = await Promise.all([
    client.from("categories").select("id,slug,name").order("name"),
    client.from("products").select("id,name,slug,status,preview_url,category_id,subcategory_slug,summary,description,documentation,changelog,author,version,technologies,included_files,features,supported_formats,license_info,price_amount,price_currency,featured,screenshots:product_screenshots(id,alt_text)").order("name"),
    client.from("enquiries").select("id,name,email,company,message,status,created_at,product:products(name)").order("created_at", { ascending: false }).limit(50),
    client.from("subcategories").select("category_id,slug,name").order("name"),
  ]);

  return (
    <main className="mx-auto grid max-w-4xl gap-8 px-5 py-8">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">tplace admin</h1>
        <form action={logout}><button className="action">Sign out</button></form>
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
                  <ul className="list-inside list-disc">
                    {product.screenshots.map(screenshot => <li key={screenshot.id}>{screenshot.alt_text}</li>)}
                  </ul>
                )}
                <ScreenshotUpload productId={product.id} />
              </div>
            </li>)}
          </ul>
        </>}
      </section>
      <section className="grid gap-4">
        <h2 className="text-2xl font-bold">Recent enquiries</h2>
        {enquiries.error && <p role="alert">Could not load enquiries.</p>}
        {enquiries.data?.length === 0 && <p>No enquiries yet.</p>}
        {enquiries.data?.map(enquiry => <article key={enquiry.id} className="grid gap-2 rounded-2xl bg-white p-6">
          <h3 className="text-lg font-bold">{enquiry.name} · {(enquiry.product as unknown as { name: string } | null)?.name ?? "General enquiry"}</h3>
          <a className="underline" href={`mailto:${encodeURIComponent(enquiry.email)}`}>{enquiry.email}</a>
          {enquiry.company && <p>{enquiry.company}</p>}
          <p className="whitespace-pre-wrap wrap-anywhere">{enquiry.message}</p>
          <form action={updateEnquiry} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="id" value={enquiry.id} />
            <label>Status<select name="status" defaultValue={enquiry.status} className="field">
              {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <button className="action">Update status</button>
          </form>
        </article>)}
      </section>
    </main>
  );
}
