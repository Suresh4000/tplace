"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isAdmin, privateDatabase } from "../../lib/supabase";

const nameField = z.string().trim().min(1).max(100);
const slugField = z.string().trim().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const returnPath = "/admin?view=categories";

export async function saveCategory(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const client = privateDatabase();
  const name = nameField.safeParse(form.get("name"));
  if (!client || !name.success) redirect(`${returnPath}&error=category#taxonomy`);

  if (form.has("id")) {
    const id = z.uuid().safeParse(form.get("id"));
    if (!id.success) redirect(`${returnPath}&error=category#taxonomy`);
    const { data, error } = await client.from("categories").update({ name: name.data })
      .eq("id", id.data).select("id").maybeSingle();
    redirect(error || !data ? `${returnPath}&error=category#taxonomy` : `${returnPath}&saved=category#taxonomy`);
  }

  const slug = slugField.safeParse(form.get("slug"));
  if (!slug.success) redirect(`${returnPath}&error=category#taxonomy`);
  const { error } = await client.from("categories").insert({ name: name.data, slug: slug.data });
  if (error?.code === "23505") redirect(`${returnPath}&error=category-slug#taxonomy`);
  redirect(error ? `${returnPath}&error=category#taxonomy` : `${returnPath}&saved=category#taxonomy`);
}

export async function saveSubcategory(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const client = privateDatabase();
  const input = z.object({ name: nameField, slug: slugField, category_id: z.uuid() })
    .safeParse(Object.fromEntries(form));
  if (!client || !input.success) redirect(`${returnPath}&error=subcategory#taxonomy`);

  const { name, slug, category_id } = input.data;
  if (form.has("rename")) {
    const { data, error } = await client.from("subcategories").update({ name })
      .eq("category_id", category_id).eq("slug", slug).select("slug").maybeSingle();
    redirect(error || !data ? `${returnPath}&error=subcategory#taxonomy` : `${returnPath}&saved=subcategory#taxonomy`);
  }

  const { error } = await client.from("subcategories").insert(input.data);
  if (error?.code === "23505") redirect(`${returnPath}&error=subcategory-slug#taxonomy`);
  redirect(error ? `${returnPath}&error=subcategory#taxonomy` : `${returnPath}&saved=subcategory#taxonomy`);
}
