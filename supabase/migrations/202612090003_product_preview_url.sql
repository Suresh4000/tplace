alter table public.products
  add column preview_url text
  check (preview_url is null or (
    char_length(preview_url) <= 2048 and preview_url like 'https://%'
  ));
