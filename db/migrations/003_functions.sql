-- Transactional business operations. Each function runs atomically inside the caller's
-- transaction, checks the caller's role itself, and is the only path for writes the RLS
-- policies do not allow directly.
--
-- Error codes the API maps to HTTP responses:
--   28000 not signed in (401)   42501 forbidden (403)   NB400 invalid input (422)
--   NB402 plan limit reached (402)   NB404 not found (404)

-- ---------------------------------------------------------------------------
-- Integrity: a business always keeps at least one active owner.
-- ---------------------------------------------------------------------------
create function app.keep_an_owner() returns trigger
language plpgsql as $$
declare
  v_business uuid := old.business_id;
begin
  -- Deleting the whole business cascades to its members; allow that.
  if not exists (select 1 from businesses where id = v_business) then
    return coalesce(new, old);
  end if;
  if old.role = 'owner' and old.status = 'active'
     and (tg_op = 'DELETE' or new.role <> 'owner' or new.status <> 'active') then
    if not exists (
      select 1 from business_members
      where business_id = v_business and role = 'owner' and status = 'active' and id <> old.id
    ) then
      raise exception 'A business must keep at least one active owner' using errcode = 'NB400';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger business_members_keep_owner
  before update or delete on business_members
  for each row execute function app.keep_an_owner();

-- ---------------------------------------------------------------------------
-- Document numbers: SAL-000001, INV-000001 ... gap-free per business.
-- ---------------------------------------------------------------------------
create function app.next_document_number(p_business uuid, p_type document_type) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_prefix text;
  v_value  bigint;
begin
  update document_sequences
     set next_value = next_value + 1
   where business_id = p_business and doc_type = p_type
  returning prefix, next_value - 1 into v_prefix, v_value;

  if v_prefix is null then
    raise exception 'No % sequence for business', p_type using errcode = 'NB404';
  end if;

  return v_prefix || '-' || lpad(v_value::text, 6, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Plan limits for a business (null limit = unlimited).
-- ---------------------------------------------------------------------------
create function app.business_plan(p_business uuid)
returns table (plan_code text, status subscription_status, max_branches int, max_products int,
               max_staff int, features text[])
language sql stable security definer set search_path = public, pg_temp as $$
  select p.code, s.status, p.max_branches, p.max_products, p.max_staff, p.features
  from subscriptions s
  join plans p on p.code = s.plan_code
  where s.business_id = p_business
    and app.is_member(p_business);
$$;

-- ---------------------------------------------------------------------------
-- Onboarding: create a business with its owner membership, main branch, trial
-- subscription, document sequences and default expense categories.
-- ---------------------------------------------------------------------------
create function app.create_business(
  p_name     text,
  p_category business_category,
  p_phone    text,
  p_address  text,
  p_city     text,
  p_state    text,
  p_currency char(3),
  p_email    text
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user     uuid := app.current_user_id();
  v_base     text;
  v_slug     text;
  v_business uuid;
  v_attempt  int := 0;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not exists (select 1 from profiles where id = v_user) then
    raise exception 'Profile not found' using errcode = 'NB404';
  end if;

  v_base := trim(both '-' from regexp_replace(
    lower(regexp_replace(trim(p_name), '[''’]', '', 'g')), '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then
    v_base := 'business';
  end if;
  v_base := left(v_base, 48);
  v_slug := v_base;
  while exists (select 1 from businesses where slug = v_slug) loop
    v_attempt := v_attempt + 1;
    v_slug := v_base || '-' || substr(md5(random()::text), 1, 5);
    if v_attempt > 10 then
      raise exception 'Could not generate a unique business address' using errcode = 'NB400';
    end if;
  end loop;

  insert into businesses (name, slug, category, phone, address, city, state, currency, email, created_by)
  values (trim(p_name), v_slug, p_category, trim(p_phone), trim(p_address), nullif(trim(p_city), ''),
          nullif(trim(p_state), ''), coalesce(p_currency, 'NGN'), nullif(lower(trim(p_email)), ''), v_user)
  returning id into v_business;

  insert into business_members (business_id, user_id, role) values (v_business, v_user, 'owner');

  insert into branches (business_id, name, address, phone, is_main)
  values (v_business, 'Main branch', trim(p_address), trim(p_phone), true);

  insert into subscriptions (business_id, plan_code, status, trial_ends_at)
  values (v_business, 'growth', 'trialing', now() + interval '14 days');

  insert into document_sequences (business_id, doc_type, prefix) values
    (v_business, 'sale', 'SAL'),
    (v_business, 'invoice', 'INV'),
    (v_business, 'purchase_order', 'PO'),
    (v_business, 'refund', 'RFD');

  insert into expense_categories (business_id, name)
  select v_business, unnest(array['Transportation', 'Electricity', 'Rent', 'Staff salaries',
                                  'Stock purchases', 'Internet', 'Maintenance', 'Miscellaneous']);

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (v_business, v_user, 'business.created', 'business', v_business,
          jsonb_build_object('name', trim(p_name), 'slug', v_slug, 'category', p_category));

  return v_business;
end;
$$;

-- ---------------------------------------------------------------------------
-- Create a product with its opening stock in one step.
-- ---------------------------------------------------------------------------
create function app.create_product(
  p_business            uuid,
  p_name                text,
  p_selling_price       numeric,
  p_cost_price          numeric,
  p_opening_quantity    numeric,
  p_low_stock_threshold numeric,
  p_unit                text,
  p_sku                 text,
  p_barcode             text,
  p_description         text,
  p_category_id         uuid,
  p_branch_id           uuid
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user    uuid := app.current_user_id();
  v_limit   int;
  v_count   int;
  v_branch  uuid;
  v_product uuid;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,inventory_manager}') then
    raise exception 'You do not have permission to add products' using errcode = '42501';
  end if;
  if coalesce(p_opening_quantity, 0) < 0 then
    raise exception 'Opening stock cannot be negative' using errcode = 'NB400';
  end if;

  -- Serialise product creation per business so the plan limit cannot be raced past.
  perform 1 from businesses where id = p_business for update;

  select p.max_products into v_limit
  from subscriptions s join plans p on p.code = s.plan_code
  where s.business_id = p_business;

  if v_limit is not null then
    select count(*) into v_count from products where business_id = p_business and archived_at is null;
    if v_count >= v_limit then
      raise exception 'Your plan allows up to % products. Upgrade to add more.', v_limit
        using errcode = 'NB402';
    end if;
  end if;

  if p_branch_id is null then
    select id into v_branch from branches where business_id = p_business and is_main;
  else
    select id into v_branch from branches
    where business_id = p_business and id = p_branch_id and archived_at is null;
  end if;
  if v_branch is null then
    raise exception 'Branch not found' using errcode = 'NB404';
  end if;

  insert into products (business_id, name, selling_price, cost_price, low_stock_threshold, unit,
                        sku, barcode, description, category_id, created_by)
  values (p_business, trim(p_name), p_selling_price, coalesce(p_cost_price, 0),
          coalesce(p_low_stock_threshold, 0), coalesce(nullif(trim(p_unit), ''), 'pcs'),
          nullif(trim(p_sku), ''), nullif(trim(p_barcode), ''), nullif(trim(p_description), ''),
          p_category_id, v_user)
  returning id into v_product;

  insert into branch_stock (business_id, branch_id, product_id, quantity)
  select p_business, b.id, v_product,
         case when b.id = v_branch then coalesce(p_opening_quantity, 0) else 0 end
  from branches b
  where b.business_id = p_business and b.archived_at is null;

  if coalesce(p_opening_quantity, 0) > 0 then
    insert into inventory_movements (business_id, branch_id, product_id, type, quantity_change,
                                     balance_after, unit_cost, reference_type, reference_id,
                                     reason, created_by)
    values (p_business, v_branch, v_product, 'opening', p_opening_quantity, p_opening_quantity,
            coalesce(p_cost_price, 0), 'product', v_product, 'Opening stock', v_user);
  end if;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'product.created', 'product', v_product,
          jsonb_build_object('name', trim(p_name), 'selling_price', p_selling_price,
                             'opening_quantity', coalesce(p_opening_quantity, 0)));

  return v_product;
end;
$$;

revoke all on all functions in schema app from public;
grant execute on function
  app.current_user_id(),
  app.has_role(uuid, member_role[]),
  app.is_member(uuid),
  app.shares_business(uuid),
  app.business_plan(uuid),
  app.create_business(text, business_category, text, text, text, text, char, text),
  app.create_product(uuid, text, numeric, numeric, numeric, numeric, text, text, text, text, uuid, uuid)
to naijabiz_app;
