create table public.product_screenshots (
  id uuid primary key,
  product_id uuid not null references public.products (id),
  object_key text not null unique,
  alt_text text not null check (char_length(trim(alt_text)) between 1 and 160),
  created_at timestamptz not null default now()
);

create index product_screenshots_product_id_idx on public.product_screenshots (product_id, created_at);
alter table public.product_screenshots enable row level security;

revoke all on public.product_screenshots from anon, authenticated;
grant select on public.product_screenshots to anon, authenticated;
grant select, insert, update, delete on public.product_screenshots to service_role;

create policy "Screenshots of published products" on public.product_screenshots
  for select to anon, authenticated using (
    exists (select 1 from public.products
      where products.id = product_screenshots.product_id and products.status = 'published')
  );
