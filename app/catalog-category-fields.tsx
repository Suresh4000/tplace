"use client";

import { useState } from "react";

export function CatalogCategoryFields({ categories, subcategories, initialCategory, initialSubcategory, admin = false, fixed = false }: {
  categories: { id: string; name: string }[];
  subcategories: { category_id: string; slug: string; name: string }[];
  initialCategory: string;
  initialSubcategory: string;
  admin?: boolean;
  fixed?: boolean;
}) {
  const [category, setCategory] = useState(initialCategory);
  const [subcategory, setSubcategory] = useState(initialSubcategory);
  const groups = category ? categories.filter(item => item.id === category) : categories;

  return <>
    {!fixed && <label className="text-sm font-semibold">Category
      <select name={admin ? "category_id" : "category"} value={category} required={admin} className="field font-normal"
        onChange={event => {
          const next = event.target.value;
          setCategory(next);
          if (next && !subcategories.some(item => item.category_id === next && item.slug === subcategory)) setSubcategory("");
        }}>
        {!admin && <option value="">All categories</option>}
        {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>}
    <label className="text-sm font-semibold">Subcategory
      <select name={admin ? "subcategory_slug" : "subcategory"} value={subcategory} className="field font-normal"
        onChange={event => setSubcategory(event.target.value)}>
        <option value="">{admin ? "No subcategory" : "All subcategories"}</option>
        {groups.map(group => {
          const options = subcategories.filter(item => item.category_id === group.id);
          return options.length > 0 && <optgroup key={group.id} label={group.name}>
            {options.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </optgroup>;
        })}
      </select>
    </label>
  </>;
}
