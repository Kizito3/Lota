-- Stock adjustments.
--
-- Counting stock again, receiving goods outside a purchase order or writing off damaged items all
-- go through one function, so the count and its ledger row always change together. The row is
-- locked while it changes, so two people adjusting the same product cannot overwrite each other.
--
-- p_mode is 'add' (p_quantity more in stock), 'remove' (p_quantity fewer) or 'set' (the shelf
-- count is p_quantity). Returns the new quantity.

create function app.adjust_stock(
  p_business uuid,
  p_product  uuid,
  p_branch   uuid,
  p_mode     text,
  p_quantity numeric,
  p_reason   text
) returns numeric
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user    uuid := app.current_user_id();
  v_branch  uuid;
  v_track   boolean;
  v_cost    numeric;
  v_current numeric;
  v_delta   numeric;
  v_new     numeric;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,inventory_manager}') then
    raise exception 'You do not have permission to change stock' using errcode = '42501';
  end if;
  if p_mode not in ('add', 'remove', 'set') then
    raise exception 'Unknown adjustment' using errcode = 'NB400';
  end if;
  if p_quantity is null or p_quantity < 0 or (p_mode <> 'set' and p_quantity = 0) then
    raise exception 'Enter a quantity greater than zero' using errcode = 'NB400';
  end if;

  select track_stock, cost_price into v_track, v_cost
  from products
  where business_id = p_business and id = p_product and archived_at is null;
  if not found then
    raise exception 'Product not found' using errcode = 'NB404';
  end if;
  if not v_track then
    raise exception 'This product does not track stock' using errcode = 'NB400';
  end if;

  if p_branch is null then
    select id into v_branch from branches where business_id = p_business and is_main;
  else
    select id into v_branch from branches
    where business_id = p_business and id = p_branch and archived_at is null;
  end if;
  if v_branch is null then
    raise exception 'Branch not found' using errcode = 'NB404';
  end if;

  insert into branch_stock (business_id, branch_id, product_id, quantity)
  values (p_business, v_branch, p_product, 0)
  on conflict (branch_id, product_id) do nothing;

  select quantity into v_current
  from branch_stock where branch_id = v_branch and product_id = p_product
  for update;

  v_delta := case p_mode
    when 'add' then p_quantity
    when 'remove' then -p_quantity
    else p_quantity - v_current
  end;
  if v_delta = 0 then
    raise exception 'The stock count is already %', v_current using errcode = 'NB400';
  end if;

  v_new := v_current + v_delta;
  if v_new < 0 then
    raise exception 'You only have % in stock, so you cannot remove %', v_current, p_quantity
      using errcode = 'NB400';
  end if;

  update branch_stock set quantity = v_new, updated_at = now()
  where branch_id = v_branch and product_id = p_product;

  insert into inventory_movements (business_id, branch_id, product_id, type, quantity_change,
                                   balance_after, unit_cost, reference_type, reference_id,
                                   reason, created_by)
  values (p_business, v_branch, p_product,
          case when v_delta > 0 then 'adjustment_in' else 'adjustment_out' end::movement_type,
          v_delta, v_new, v_cost, 'product', p_product,
          coalesce(nullif(trim(p_reason), ''), 'Stock adjustment'), v_user);

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'stock.adjusted', 'product', p_product,
          jsonb_build_object('mode', p_mode, 'change', v_delta, 'balance', v_new,
                             'reason', nullif(trim(p_reason), '')));

  return v_new;
end;
$$;

revoke all on function app.adjust_stock(uuid, uuid, uuid, text, numeric, text) from public;
grant execute on function app.adjust_stock(uuid, uuid, uuid, text, numeric, text) to naijabiz_app;

-- A product that was removed from the catalogue (archived) no longer reserves its SKU or barcode.
drop index products_sku_idx;
drop index products_barcode_idx;
create unique index products_sku_idx on products (business_id, sku)
  where sku is not null and archived_at is null;
create unique index products_barcode_idx on products (business_id, barcode)
  where barcode is not null and archived_at is null;
