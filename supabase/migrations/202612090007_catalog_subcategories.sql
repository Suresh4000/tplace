create table public.subcategories (
  category_id uuid not null references public.categories (id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(trim(name)) between 1 and 100),
  primary key (category_id, slug)
);

alter table public.subcategories enable row level security;
revoke all on public.subcategories from anon, authenticated;
grant select on public.subcategories to anon, authenticated, service_role;
create policy "Public catalog subcategories" on public.subcategories
  for select to anon, authenticated using (true);

alter table public.products add column subcategory_slug text;
alter table public.products add constraint products_subcategory_category_fkey
  foreign key (category_id, subcategory_slug) references public.subcategories (category_id, slug);

create index products_published_subcategory_idx on public.products (subcategory_slug)
  where status = 'published' and subcategory_slug is not null;

insert into public.subcategories (category_id, slug, name)
select categories.id, entries.slug, entries.name
from (values
  ('figma-design-files', 'ui-kits', 'UI kits'),
  ('figma-design-files', 'design-systems', 'Design systems'),
  ('figma-design-files', 'wireframes-prototypes', 'Wireframes & prototypes'),
  ('code-templates', 'landing-pages', 'Landing pages'),
  ('code-templates', 'dashboard-templates', 'Dashboard templates'),
  ('code-templates', 'website-starters', 'Website starters'),
  ('wordpress-templates', 'wordpress-themes', 'WordPress themes'),
  ('wordpress-templates', 'elementor-templates', 'Elementor templates'),
  ('wordpress-templates', 'block-patterns', 'Block patterns'),
  ('images-and-graphics', 'icons', 'Icons'),
  ('images-and-graphics', 'illustrations', 'Illustrations'),
  ('images-and-graphics', 'mockups', 'Mockups')
) as entries(category_slug, slug, name)
join public.categories on categories.slug = entries.category_slug;
