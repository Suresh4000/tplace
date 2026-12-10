alter table public.product_screenshots
  add column sort_position integer check (sort_position > 0),
  add column is_cover boolean not null default false;

create unique index product_screenshots_one_cover
  on public.product_screenshots (product_id) where is_cover;

create function public.save_screenshot_layout(
  target_product uuid,
  expected_order uuid[],
  expected_cover uuid,
  new_order uuid[],
  new_cover uuid
) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  current_order uuid[];
  current_cover uuid;
begin
  -- Serialize layout changes and uploads that reference this product.
  perform id from public.products where id = target_product for update;
  if not found then return false; end if;
  perform id from public.product_screenshots where product_id = target_product for update;

  select array_agg(id order by sort_position nulls last, created_at, id),
         (array_agg(id) filter (where is_cover))[1]
    into current_order, current_cover
    from public.product_screenshots where product_id = target_product;

  if current_order is null
    or current_order is distinct from expected_order
    or current_cover is distinct from expected_cover
    or new_order is null
    or cardinality(new_order) <> cardinality(current_order)
    or not (current_order <@ new_order)
    or new_cover is null
    or not (new_cover = any(current_order))
  then return false; end if;

  update public.product_screenshots set is_cover = false
    where product_id = target_product and is_cover;

  update public.product_screenshots as screenshot
    set sort_position = requested.position::integer, is_cover = screenshot.id = new_cover
    from unnest(new_order) with ordinality as requested(id, position)
    where screenshot.product_id = target_product and screenshot.id = requested.id;

  return true;
end;
$$;

revoke execute on function public.save_screenshot_layout(uuid, uuid[], uuid, uuid[], uuid)
  from public, anon, authenticated;
grant execute on function public.save_screenshot_layout(uuid, uuid[], uuid, uuid[], uuid)
  to service_role;
