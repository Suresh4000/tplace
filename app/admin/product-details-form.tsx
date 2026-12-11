import type { ProductDetails } from "../../lib/product-details";
import { SubmitButton } from "./submit-button";
import { updateProductDetails } from "../actions";
import { CatalogCategoryFields } from "../catalog-category-fields";
import type { CatalogSubcategory } from "../../lib/catalog";

const listFields = [
  ["technologies", "Technologies used"],
  ["included_files", "Included files"],
  ["features", "Features"],
  ["supported_formats", "Supported formats"],
] as const;

export function ProductDetailsForm({ product, categories, subcategories, sellerAction }: {
  product: ProductDetails & { id: string };
  categories: { id: string; name: string }[];
  subcategories: CatalogSubcategory[];
  sellerAction?: (form: FormData) => Promise<void>;
}) {
  return (
    <details className="w-full rounded-xl border border-ink/10 bg-paper/50 p-4">
      <summary className="cursor-pointer font-semibold">Edit product details</summary>
      <form action={sellerAction ?? updateProductDetails} className="mt-4 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="id" value={product.id} />
        <label>Product name<input name="name" defaultValue={product.name} maxLength={120} required className="field" /></label>
        <CatalogCategoryFields key={`${product.category_id}:${product.subcategory_slug ?? ""}`}
          categories={categories} subcategories={subcategories} initialCategory={product.category_id}
          initialSubcategory={product.subcategory_slug ?? ""} admin />
        <label className="sm:col-span-2">Short description<textarea name="summary" defaultValue={product.summary} maxLength={1000} required className="field" /></label>
        <label className="sm:col-span-2">Full description<textarea name="description" defaultValue={product.description} maxLength={8000} rows={5} className="field" /></label>
        <label className="sm:col-span-2">Documentation (optional)
          <textarea name="documentation" defaultValue={product.documentation} maxLength={12000} rows={6}
            placeholder="Setup steps, requirements, and usage instructions" className="field" />
        </label>
        <label className="sm:col-span-2">Changelog (optional)
          <textarea name="changelog" defaultValue={product.changelog} maxLength={12000} rows={6}
            placeholder="List release versions, dates, and changes, newest first" className="field" />
        </label>
        {!sellerAction && <label>Author<input name="author" defaultValue={product.author} maxLength={120} required className="field" /></label>}
        <label>Version<input name="version" defaultValue={product.version} maxLength={40} className="field" /></label>
        {listFields.map(([field, label]) => (
          <label key={field}>{label}
            <textarea name={field} defaultValue={product[field].join("\n")} placeholder="One item per line" maxLength={4800} rows={3} className="field" />
          </label>
        ))}
        <label className="sm:col-span-2">License information
          <textarea name="license_info" defaultValue={product.license_info} maxLength={4000} rows={4} className="field" />
        </label>
        <label>Listed price (optional)
          <input type="number" name="price_amount" defaultValue={product.price_amount ?? ""} min="0" max="9999999999.99" step="0.01" className="field" />
          <span className="text-sm text-ink/70">Leave blank to show Enquire for pricing.</span>
        </label>
        <label>Currency code
          <input name="price_currency" defaultValue={product.price_currency ?? "INR"} maxLength={3} pattern="[A-Za-z]{3}" className="field uppercase" />
        </label>
        {!sellerAction && <label className="flex items-start gap-2 sm:col-span-2">
          <input type="checkbox" name="featured" defaultChecked={product.featured} className="mt-1" />
          <span>Feature on the homepage when published</span>
        </label>}
        <SubmitButton className="action justify-self-start">Save product details</SubmitButton>
      </form>
    </details>
  );
}
