alter table public.products
  add column description text not null default '' check (char_length(description) <= 8000),
  add column author text not null default 'tplace' check (char_length(trim(author)) between 1 and 120),
  add column version text not null default '' check (char_length(version) <= 40),
  add column technologies text[] not null default '{}' check (cardinality(technologies) <= 30),
  add column included_files text[] not null default '{}' check (cardinality(included_files) <= 30),
  add column features text[] not null default '{}' check (cardinality(features) <= 30),
  add column supported_formats text[] not null default '{}' check (cardinality(supported_formats) <= 30),
  add column license_info text not null default '' check (char_length(license_info) <= 4000),
  add column price_amount numeric(12, 2),
  add column price_currency text,
  add column featured boolean not null default false,
  add constraint products_valid_price check (
    (price_amount is null and price_currency is null) or
    (price_amount is not null and price_amount >= 0 and price_currency is not null and price_currency ~ '^[A-Z]{3}$')
  );

create index products_published_featured_name_idx
  on public.products (name, slug) where status = 'published' and featured;
