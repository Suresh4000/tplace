import type { CatalogCategory, CatalogSubcategory } from "../../lib/catalog";
import { SubmitButton } from "./submit-button";
import { saveCategory, saveSubcategory } from "./taxonomy-actions";

const taxonomyErrors: Record<string, string> = {
  category: "Could not save the category. Check the name and URL slug.",
  "category-slug": "This category slug is already in use.",
  subcategory: "Could not save the subcategory. Check the name, filter slug, and parent category.",
  "subcategory-slug": "This subcategory slug is already in use.",
};

export function CatalogTaxonomy({ categories, subcategories, saved, error }: {
  categories: CatalogCategory[];
  subcategories: CatalogSubcategory[];
  saved?: string;
  error?: string;
}) {
  return (
    <section id="taxonomy" aria-labelledby="taxonomy-heading" className="grid gap-4 rounded-2xl bg-white p-6">
      <h2 id="taxonomy-heading" className="text-2xl font-bold">Categories and subcategories</h2>
      {error && Object.hasOwn(taxonomyErrors, error) && <p role="alert">{taxonomyErrors[error]}</p>}
      {saved === "category" && <p role="status">Category saved.</p>}
      {saved === "subcategory" && <p role="status">Subcategory saved.</p>}
      <p className="text-sm text-ink/80">Display names can be edited. Slugs and parent categories stay fixed to preserve product assignments and links.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <form action={saveCategory} aria-labelledby="add-category-heading" className="grid content-start gap-3 rounded-xl border border-ink/10 p-4">
          <h3 id="add-category-heading" className="font-bold">Add category</h3>
          <label>Name<input name="name" required maxLength={100} className="field" /></label>
          <label>URL slug<input name="slug" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="e.g. audio-assets" className="field" /></label>
          <SubmitButton className="action justify-self-start">Add category</SubmitButton>
        </form>
        <form action={saveSubcategory} aria-labelledby="add-subcategory-heading" className="grid content-start gap-3 rounded-xl border border-ink/10 p-4">
          <h3 id="add-subcategory-heading" className="font-bold">Add subcategory</h3>
          <label>Parent category
            <select name="category_id" required defaultValue="" className="field">
              <option value="" disabled>Select a category</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label>Name<input name="name" required maxLength={100} className="field" /></label>
          <label>Filter slug<input name="slug" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="e.g. sound-effects" className="field" /></label>
          <SubmitButton className="action justify-self-start">Add subcategory</SubmitButton>
        </form>
      </div>
      <div className="grid gap-3">
        {categories.map(category => (
          <details key={category.id} className="rounded-xl border border-ink/10 bg-paper/50 p-4">
            <summary className="cursor-pointer font-semibold">{category.name}</summary>
            <p className="mt-3 break-all text-sm text-ink/75">/categories/{category.slug}</p>
            <form action={saveCategory} aria-label={`Edit category ${category.name}`} className="mt-2 flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={category.id} />
              <label className="min-w-0 flex-auto">Category name
                <input key={category.name} name="name" defaultValue={category.name} required maxLength={100} className="field" />
              </label>
              <SubmitButton className="action">Save category name</SubmitButton>
            </form>
            <h3 className="mt-5 font-semibold">Subcategories</h3>
            <ul className="mt-2 grid gap-3">
              {subcategories.filter(item => item.category_id === category.id).map(item => (
                <li key={item.slug}>
                  <form action={saveSubcategory} aria-label={`Edit subcategory ${item.name}`} className="flex flex-wrap items-end gap-3">
                    <input type="hidden" name="rename" value="1" />
                    <input type="hidden" name="slug" value={item.slug} />
                    <input type="hidden" name="category_id" value={category.id} />
                    <label className="min-w-0 flex-auto">Name for <span className="break-all">{item.slug}</span>
                      <input key={item.name} name="name" defaultValue={item.name} required maxLength={100} className="field" />
                    </label>
                    <SubmitButton className="action">Save subcategory name</SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}
