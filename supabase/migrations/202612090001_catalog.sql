create table public.catalog_owners (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.catalog_owners (id),
  category_id uuid not null references public.categories (id),
  slug text not null unique,
  name text not null,
  summary text not null,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'unpublished', 'archived'))
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  created_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  email text not null check (char_length(trim(email)) between 3 and 254),
  company text check (char_length(company) <= 160),
  message text not null check (char_length(trim(message)) between 1 and 4000),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'in_discussion', 'converted', 'closed'))
);

alter table public.catalog_owners enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.enquiries enable row level security;

revoke all on public.catalog_owners, public.categories, public.products, public.enquiries from anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant select, insert, update, delete on public.catalog_owners, public.categories, public.products, public.enquiries to service_role;

create policy "Public catalog categories" on public.categories
  for select to anon, authenticated using (true);

create policy "Public published products" on public.products
  for select to anon, authenticated using (status = 'published');

insert into public.catalog_owners (name) values ('tplace');

insert into public.categories (slug, name) values
  ('figma-design-files', 'Figma Design Files'),
  ('code-templates', 'Code Templates'),
  ('wordpress-templates', 'WordPress Templates'),
  ('images-and-graphics', 'Images & Graphics');
