begin;

alter table public.catalog_owners
  drop constraint catalog_owner_seller_identity,
  drop constraint catalog_owners_user_id_fkey,
  add constraint catalog_owners_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null,
  add constraint catalog_owner_seller_identity check (
    (user_id is null and seller_status is null) or (
      seller_status is not null
      and (seller_status = 'removed' or (
        user_id is not null and seller_status in ('pending', 'approved', 'declined', 'suspended')
      ))
      and char_length(trim(name)) between 2 and 100
      and lower(trim(name)) <> 'tplace'
    )
  );

create or replace function public.check_product_owner_review()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.catalog_owners
    where id = new.owner_id and (seller_status is null) is distinct from (new.review_status is null)
  ) then
    raise check_violation using message = 'Seller products require a review state.';
  end if;
  return new;
end;
$$;

commit;
