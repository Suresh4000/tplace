alter table public.products
  add column documentation text not null default '' check (char_length(documentation) <= 12000),
  add column changelog text not null default '' check (char_length(changelog) <= 12000);
