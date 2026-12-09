create function public.submit_product_enquiry(
  product_slug text,
  customer_name text,
  customer_email text,
  customer_company text,
  customer_message text
) returns text
language plpgsql
set search_path = ''
as $$
declare
  selected_product uuid;
begin
  select id into selected_product
    from public.products
    where slug = product_slug and status = 'published'
    for share;

  if selected_product is null then return 'unavailable'; end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(lower(customer_email), 0)
  );

  if (
    select count(*) from public.enquiries
    where lower(email) = lower(customer_email)
      and created_at >= now() - interval '1 hour'
  ) >= 5 then return 'rate_limited'; end if;

  insert into public.enquiries (product_id, name, email, company, message)
    values (selected_product, customer_name, lower(customer_email), customer_company, customer_message);
  return 'saved';
end;
$$;

create index enquiries_email_recent_idx on public.enquiries (lower(email), created_at desc);

revoke execute on function public.submit_product_enquiry(text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_product_enquiry(text, text, text, text, text)
  to service_role;
