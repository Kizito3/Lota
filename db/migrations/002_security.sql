-- Row Level Security and the API's database role.
--
-- The API connects as the database owner but runs every user request inside a transaction that
-- does `SET LOCAL ROLE naijabiz_app` and `set_config('app.user_id', <uuid>, true)`.
-- naijabiz_app does not own any table, so RLS applies to it. Tables owned by the migration role
-- bypass RLS, which is what the SECURITY DEFINER functions below rely on.
--
-- Tenant isolation lives here. Role rules for direct table access live here too; multi-table
-- financial and stock operations run only through SECURITY DEFINER functions that check roles.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'naijabiz_app') then
    create role naijabiz_app nologin;
  end if;
  if current_setting('server_version_num')::int >= 160000 then
    execute format('grant naijabiz_app to %I with inherit false, set true', current_user);
  else
    execute format('grant naijabiz_app to %I', current_user);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create function app.current_user_id() returns uuid
language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid;
$$;

create function app.has_role(p_business uuid, p_roles member_role[]) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1
    from business_members m
    where m.business_id = p_business
      and m.user_id = app.current_user_id()
      and m.status = 'active'
      and m.role = any (p_roles)
  );
$$;

create function app.is_member(p_business uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select app.has_role(p_business, enum_range(null::member_role));
$$;

create function app.shares_business(p_user uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1
    from business_members me
    join business_members other on other.business_id = me.business_id
    where me.user_id = app.current_user_id()
      and me.status = 'active'
      and other.user_id = p_user
  );
$$;

-- ---------------------------------------------------------------------------
-- Grants. Policies narrow these down row by row.
-- ---------------------------------------------------------------------------
grant usage on schema public, app to naijabiz_app;
grant select, insert, update, delete on all tables in schema public to naijabiz_app;

revoke all on webhook_events, document_sequences from naijabiz_app;
revoke insert, update, delete on plans, subscriptions, subscription_payments from naijabiz_app;
revoke update, delete on inventory_movements, audit_logs from naijabiz_app;

revoke all on all functions in schema app from public;
grant execute on function app.current_user_id(), app.has_role(uuid, member_role[]),
  app.is_member(uuid), app.shares_business(uuid) to naijabiz_app;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------
-- Creates select/insert/update/delete policies for a table keyed by business_id.
-- p_write = null means no direct writes (the rows change only through functions).
create function app.tenant_policies(p_table text, p_read member_role[], p_write member_role[])
returns void language plpgsql as $$
begin
  execute format('alter table %I enable row level security', p_table);
  execute format(
    'create policy %I on %I for select to naijabiz_app using (app.has_role(business_id, %L))',
    p_table || '_select', p_table, p_read
  );
  if p_write is null then
    execute format('revoke insert, update, delete on %I from naijabiz_app', p_table);
  else
    execute format(
      'create policy %I on %I for insert to naijabiz_app with check (app.has_role(business_id, %L))',
      p_table || '_insert', p_table, p_write
    );
    execute format(
      'create policy %I on %I for update to naijabiz_app using (app.has_role(business_id, %L)) with check (app.has_role(business_id, %L))',
      p_table || '_update', p_table, p_write, p_write
    );
    execute format(
      'create policy %I on %I for delete to naijabiz_app using (app.has_role(business_id, %L))',
      p_table || '_delete', p_table, p_write
    );
  end if;
end;
$$;

do $$
declare
  all_roles  member_role[] := '{owner,manager,cashier,inventory_manager}';
  owner_only member_role[] := '{owner}';
  managers   member_role[] := '{owner,manager}';
  stock      member_role[] := '{owner,manager,inventory_manager}';
  selling    member_role[] := '{owner,manager,cashier}';
begin
  perform app.tenant_policies('branches',              all_roles,  owner_only);
  perform app.tenant_policies('business_members',      all_roles,  owner_only);
  perform app.tenant_policies('staff_invitations',     owner_only, owner_only);
  perform app.tenant_policies('subscriptions',         owner_only, null);
  perform app.tenant_policies('subscription_payments', owner_only, null);

  perform app.tenant_policies('product_categories',    all_roles,  stock);
  perform app.tenant_policies('products',              all_roles,  stock);
  perform app.tenant_policies('suppliers',             stock,      stock);
  perform app.tenant_policies('branch_stock',          all_roles,  null);
  perform app.tenant_policies('inventory_movements',   stock,      null);

  perform app.tenant_policies('customers',             selling,    selling);
  perform app.tenant_policies('customer_payments',     selling,    null);

  perform app.tenant_policies('sales',                 selling,    null);
  perform app.tenant_policies('sale_items',            selling,    null);
  perform app.tenant_policies('sale_payments',         selling,    null);
  perform app.tenant_policies('sale_refunds',          selling,    null);
  perform app.tenant_policies('sale_refund_items',     selling,    null);

  perform app.tenant_policies('expense_categories',    managers,   managers);
  perform app.tenant_policies('expenses',              managers,   managers);

  perform app.tenant_policies('purchase_orders',       stock,      null);
  perform app.tenant_policies('purchase_order_items',  stock,      null);
  perform app.tenant_policies('supplier_payments',     managers,   null);

  perform app.tenant_policies('invoices',              selling,    null);
  perform app.tenant_policies('invoice_items',         selling,    null);
  perform app.tenant_policies('invoice_payments',      selling,    null);

  perform app.tenant_policies('audit_logs',            managers,   null);
end;
$$;

drop function app.tenant_policies(text, member_role[], member_role[]);

-- Any active member may write audit entries for their own actions.
grant insert on audit_logs to naijabiz_app;
create policy audit_logs_insert on audit_logs for insert to naijabiz_app
  with check (app.is_member(business_id) and actor_id = app.current_user_id());

alter table businesses enable row level security;
create policy businesses_select on businesses for select to naijabiz_app
  using (app.is_member(id));
create policy businesses_update on businesses for update to naijabiz_app
  using (app.has_role(id, '{owner}')) with check (app.has_role(id, '{owner}'));

alter table profiles enable row level security;
create policy profiles_select on profiles for select to naijabiz_app
  using (id = app.current_user_id() or app.shares_business(id));
create policy profiles_insert on profiles for insert to naijabiz_app
  with check (id = app.current_user_id());
create policy profiles_update on profiles for update to naijabiz_app
  using (id = app.current_user_id()) with check (id = app.current_user_id());

alter table notifications enable row level security;
create policy notifications_select on notifications for select to naijabiz_app
  using (user_id = app.current_user_id() and app.is_member(business_id));
create policy notifications_update on notifications for update to naijabiz_app
  using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());

alter table webhook_events enable row level security;
alter table document_sequences enable row level security;
-- plans is public reference data: no RLS, select-only grant above.
