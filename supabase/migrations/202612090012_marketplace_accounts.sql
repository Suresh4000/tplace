alter table public.catalog_owners
  add column user_id uuid unique references auth.users (id),
  add column seller_status text,
  add constraint catalog_owner_seller_identity check (
    (user_id is null and seller_status is null) or (
      user_id is not null and seller_status is not null
      and seller_status in ('pending', 'approved', 'declined')
      and char_length(trim(name)) between 2 and 100
      and lower(trim(name)) <> 'tplace'
    )
  );

alter table public.products
  add column review_status text check (review_status in ('draft', 'pending', 'approved', 'changes_requested')),
  add constraint products_published_review_check
    check (review_status is null or status <> 'published' or review_status = 'approved');

create index products_owner_idx on public.products (owner_id);
create index products_pending_review_idx on public.products (name) where review_status = 'pending';

create function public.check_product_owner_review()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.catalog_owners
    where id = new.owner_id and (user_id is null) is distinct from (new.review_status is null)
  ) then
    raise check_violation using message = 'Seller products require a review state.';
  end if;
  return new;
end;
$$;
revoke execute on function public.check_product_owner_review() from public, anon, authenticated;

create trigger product_owner_review_check
  before insert or update of owner_id, review_status on public.products
  for each row execute function public.check_product_owner_review();

alter table public.enquiries add column buyer_user_id uuid references auth.users (id) on delete set null;
create index enquiries_buyer_recent_idx on public.enquiries (buyer_user_id, created_at desc, id desc)
  where buyer_user_id is not null;

create function public.submit_marketplace_enquiry(
  product_slug text,
  customer_name text,
  customer_email text,
  customer_company text,
  customer_message text,
  buyer_user uuid
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_product uuid;
begin
  if buyer_user is not null and not exists (
    select 1 from auth.users
    where id = buyer_user and email_confirmed_at is not null and lower(email) = lower(customer_email)
  ) then return 'invalid_buyer'; end if;

  if product_slug is not null then
    select id into selected_product from public.products
      where slug = product_slug and status = 'published' for share;
    if selected_product is null then return 'unavailable'; end if;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(lower(customer_email), 0));
  if (
    select count(*) from public.enquiries
    where lower(email) = lower(customer_email) and created_at >= now() - interval '1 hour'
  ) >= 5 then return 'rate_limited'; end if;

  insert into public.enquiries (product_id, name, email, company, message, buyer_user_id)
    values (selected_product, customer_name, lower(customer_email), customer_company, customer_message, buyer_user);
  return 'saved';
end;
$$;

revoke execute on function public.submit_marketplace_enquiry(text, text, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.submit_marketplace_enquiry(text, text, text, text, text, uuid) to service_role;

create or replace function public.submit_product_enquiry(
  product_slug text, customer_name text, customer_email text, customer_company text, customer_message text
) returns text
language sql set search_path = ''
as $$
  select public.submit_marketplace_enquiry(product_slug, customer_name, customer_email, customer_company, customer_message, null);
$$;

create function public.register_seller_screenshot(
  seller_owner uuid, target_product uuid, screenshot_id uuid, target_key text, screenshot_alt text
) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform p.id from public.products p
    join public.catalog_owners o on o.id = p.owner_id
    where p.id = target_product and p.owner_id = seller_owner and o.seller_status = 'approved'
      and p.status in ('draft', 'unpublished')
      and p.review_status in ('draft', 'approved', 'changes_requested')
    for update of p;
  if not found then return false; end if;

  insert into public.product_screenshots (id, product_id, object_key, alt_text)
    values (screenshot_id, target_product, target_key, screenshot_alt)
    on conflict (id) do nothing;
  if found then
    update public.products set review_status = 'draft' where id = target_product;
  end if;
  return exists (
    select 1 from public.product_screenshots
    where id = screenshot_id and product_id = target_product and object_key = target_key
  );
end;
$$;
revoke execute on function public.register_seller_screenshot(uuid, uuid, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.register_seller_screenshot(uuid, uuid, uuid, text, text) to service_role;
