-- Suppliers and purchases.
--
-- An order is placed ("ordered"), then received in one or more deliveries. Receiving is what
-- adds stock, records the cost and makes the business owe the supplier, all in one step.
-- Paying a supplier settles the oldest delivered orders first, so the balance always equals what
-- the delivered, unpaid orders add up to.
-- Everything here needs the "suppliers" plan feature (Growth and Business).

create function app.assert_feature(p_business uuid, p_feature text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (
    select 1 from subscriptions s join plans pl on pl.code = s.plan_code
    where s.business_id = p_business and p_feature = any (pl.features)
  ) then
    raise exception 'This is part of the Growth and Business plans. Upgrade to use it.'
      using errcode = 'NB402';
  end if;
end;
$$;

revoke all on function app.assert_feature(uuid, text) from public;
grant execute on function app.assert_feature(uuid, text) to naijabiz_app;

-- ---------------------------------------------------------------------------
-- Receive goods against an order. p_items is [{item_id, quantity}], or null for "everything left".
-- ---------------------------------------------------------------------------
create function app.receive_purchase_order(p_business uuid, p_po uuid, p_items jsonb)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user     uuid := app.current_user_id();
  v_po       purchase_orders%rowtype;
  v_line     record;
  v_item     purchase_order_items%rowtype;
  v_qty      numeric;
  v_balance  numeric;
  v_owed     numeric(14,2) := 0;
  v_open     int;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,inventory_manager}') then
    raise exception 'You do not have permission to receive stock' using errcode = '42501';
  end if;
  perform app.assert_feature(p_business, 'suppliers');

  select * into v_po from purchase_orders where business_id = p_business and id = p_po for update;
  if not found then
    raise exception 'Order not found' using errcode = 'NB404';
  end if;
  if v_po.status not in ('ordered', 'partially_received') then
    raise exception 'This order can no longer be received' using errcode = 'NB400';
  end if;

  if p_items is null then
    p_items := (
      select coalesce(jsonb_agg(jsonb_build_object('item_id', id, 'quantity', quantity_ordered - quantity_received)), '[]')
      from purchase_order_items
      where purchase_order_id = p_po and quantity_ordered > quantity_received
    );
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Enter how much arrived' using errcode = 'NB400';
  end if;
  if (select count(distinct e->>'item_id') from jsonb_array_elements(p_items) e) <> jsonb_array_length(p_items) then
    raise exception 'An item appears twice' using errcode = 'NB400';
  end if;

  for v_line in
    select (e->>'item_id')::uuid as item_id, (e->>'quantity')::numeric as qty
    from jsonb_array_elements(p_items) e
    order by 1
  loop
    v_qty := v_line.qty;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Enter a quantity greater than zero' using errcode = 'NB400';
    end if;

    select * into v_item from purchase_order_items
    where id = v_line.item_id and purchase_order_id = p_po and business_id = p_business for update;
    if not found then
      raise exception 'Item not found on this order' using errcode = 'NB404';
    end if;
    if v_qty > v_item.quantity_ordered - v_item.quantity_received then
      raise exception 'Only % are still expected for one of the items',
        v_item.quantity_ordered - v_item.quantity_received using errcode = 'NB400';
    end if;

    update purchase_order_items set quantity_received = quantity_received + v_qty where id = v_item.id;

    insert into branch_stock (business_id, branch_id, product_id, quantity)
    values (p_business, v_po.branch_id, v_item.product_id, 0)
    on conflict (branch_id, product_id) do nothing;

    update branch_stock set quantity = quantity + v_qty, updated_at = now()
    where branch_id = v_po.branch_id and product_id = v_item.product_id
    returning quantity into v_balance;

    insert into inventory_movements (business_id, branch_id, product_id, type, quantity_change,
                                     balance_after, unit_cost, reference_type, reference_id, created_by)
    values (p_business, v_po.branch_id, v_item.product_id, 'purchase', v_qty, v_balance,
            v_item.unit_cost, 'purchase_order', p_po, v_user);

    -- The latest cost is what a new sale's profit is measured against.
    update products set cost_price = v_item.unit_cost
    where business_id = p_business and id = v_item.product_id;

    v_owed := v_owed + round((v_item.quantity_received + v_qty) * v_item.unit_cost, 2)
                     - round(v_item.quantity_received * v_item.unit_cost, 2);
  end loop;

  select count(*) into v_open from purchase_order_items
  where purchase_order_id = p_po and quantity_received < quantity_ordered;

  update purchase_orders
     set status = case when v_open = 0 then 'received' else 'partially_received' end::purchase_order_status,
         received_at = case when v_open = 0 then now() else received_at end
   where id = p_po;

  update suppliers set outstanding_balance = outstanding_balance + v_owed
  where business_id = p_business and id = v_po.supplier_id;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'purchase.received', 'purchase_order', p_po,
          jsonb_build_object('po_number', v_po.po_number, 'value', v_owed));
end;
$$;

-- ---------------------------------------------------------------------------
-- Place an order. With p_receive the goods are treated as delivered straight away.
-- p_items is [{product_id, quantity, unit_cost}].
-- ---------------------------------------------------------------------------
create function app.create_purchase_order(
  p_business uuid,
  p_supplier uuid,
  p_items    jsonb,
  p_expected date,
  p_notes    text,
  p_receive  boolean
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user   uuid := app.current_user_id();
  v_branch uuid;
  v_po     uuid;
  v_number text;
  v_line   record;
  v_total  numeric(14,2) := 0;
  v_cost   numeric(14,2);
  v_today  date := (now() at time zone 'Africa/Lagos')::date;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,inventory_manager}') then
    raise exception 'You do not have permission to place orders' using errcode = '42501';
  end if;
  perform app.assert_feature(p_business, 'suppliers');

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one product' using errcode = 'NB400';
  end if;
  if (select count(distinct e->>'product_id') from jsonb_array_elements(p_items) e) <> jsonb_array_length(p_items) then
    raise exception 'A product appears twice. Combine the quantities.' using errcode = 'NB400';
  end if;
  if p_expected is not null and p_expected < v_today then
    raise exception 'The expected date cannot be in the past' using errcode = 'NB400';
  end if;
  if not exists (select 1 from suppliers where business_id = p_business and id = p_supplier and archived_at is null) then
    raise exception 'Supplier not found' using errcode = 'NB404';
  end if;
  select id into v_branch from branches where business_id = p_business and is_main;

  v_number := app.next_document_number(p_business, 'purchase_order');
  insert into purchase_orders (business_id, branch_id, supplier_id, po_number, status, order_date,
                               expected_date, notes, created_by)
  values (p_business, v_branch, p_supplier, v_number, 'ordered', v_today, p_expected,
          nullif(trim(p_notes), ''), v_user)
  returning id into v_po;

  for v_line in
    select (e->>'product_id')::uuid as product_id, (e->>'quantity')::numeric as qty,
           (e->>'unit_cost')::numeric as cost
    from jsonb_array_elements(p_items) e
    order by 1
  loop
    if v_line.qty is null or v_line.qty <= 0 then
      raise exception 'Enter a quantity greater than zero' using errcode = 'NB400';
    end if;
    if v_line.cost is null or v_line.cost < 0 then
      raise exception 'Enter the cost of each item' using errcode = 'NB400';
    end if;
    if not exists (
      select 1 from products
      where business_id = p_business and id = v_line.product_id and archived_at is null and track_stock
    ) then
      raise exception 'One of the products was not found, or does not track stock' using errcode = 'NB404';
    end if;

    v_cost := round(v_line.cost, 2);
    insert into purchase_order_items (business_id, purchase_order_id, product_id, quantity_ordered,
                                      unit_cost, line_total)
    values (p_business, v_po, v_line.product_id, v_line.qty, v_cost, round(v_line.qty * v_cost, 2));
    v_total := v_total + round(v_line.qty * v_cost, 2);
  end loop;

  update purchase_orders set total = v_total where id = v_po;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'purchase.created', 'purchase_order', v_po,
          jsonb_build_object('po_number', v_number, 'total', v_total));

  if p_receive then
    perform app.receive_purchase_order(p_business, v_po, null);
  end if;
  return v_po;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cancel an order nothing has arrived for.
-- ---------------------------------------------------------------------------
create function app.cancel_purchase_order(p_business uuid, p_po uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_po purchase_orders%rowtype;
begin
  if app.current_user_id() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,inventory_manager}') then
    raise exception 'You do not have permission to cancel orders' using errcode = '42501';
  end if;
  perform app.assert_feature(p_business, 'suppliers');

  select * into v_po from purchase_orders where business_id = p_business and id = p_po for update;
  if not found then
    raise exception 'Order not found' using errcode = 'NB404';
  end if;
  if v_po.status <> 'ordered' then
    raise exception 'Only an order with nothing delivered can be cancelled' using errcode = 'NB400';
  end if;

  update purchase_orders set status = 'cancelled' where id = p_po;
  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, app.current_user_id(), 'purchase.cancelled', 'purchase_order', p_po,
          jsonb_build_object('po_number', v_po.po_number));
end;
$$;

-- ---------------------------------------------------------------------------
-- Pay a supplier. The oldest delivered, unpaid orders are settled first.
-- ---------------------------------------------------------------------------
create function app.record_supplier_payment(
  p_business  uuid,
  p_supplier  uuid,
  p_amount    numeric,
  p_method    payment_method,
  p_label     text,
  p_reference text
) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user      uuid := app.current_user_id();
  v_owed      numeric(14,2);
  v_remaining numeric(14,2) := p_amount;
  v_po        record;
  v_apply     numeric(14,2);
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager}') then
    raise exception 'You do not have permission to pay suppliers' using errcode = '42501';
  end if;
  perform app.assert_feature(p_business, 'suppliers');

  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter an amount greater than zero' using errcode = 'NB400';
  end if;
  if p_method not in ('cash', 'bank_transfer', 'pos', 'other') then
    raise exception 'Unsupported payment method' using errcode = 'NB400';
  end if;
  if p_method = 'other' and nullif(trim(p_label), '') is null then
    raise exception 'Say what the other payment method is' using errcode = 'NB400';
  end if;

  select outstanding_balance into v_owed from suppliers
  where business_id = p_business and id = p_supplier and archived_at is null for update;
  if not found then
    raise exception 'Supplier not found' using errcode = 'NB404';
  end if;
  if v_owed <= 0 then
    raise exception 'You do not owe this supplier anything' using errcode = 'NB400';
  end if;
  if p_amount > v_owed then
    raise exception 'You only owe %. Enter that or less.', v_owed using errcode = 'NB400';
  end if;

  for v_po in
    select po.id, rv.value - po.amount_paid as due
    from purchase_orders po
    cross join lateral (
      select coalesce(sum(round(quantity_received * unit_cost, 2)), 0) as value
      from purchase_order_items i where i.purchase_order_id = po.id
    ) rv
    where po.business_id = p_business and po.supplier_id = p_supplier
      and po.status in ('partially_received', 'received') and rv.value > po.amount_paid
    order by po.order_date, po.created_at, po.id
    for update of po
  loop
    exit when v_remaining <= 0;
    v_apply := least(v_po.due, v_remaining);

    insert into supplier_payments (business_id, supplier_id, purchase_order_id, amount, method,
                                   method_label, reference, recorded_by)
    values (p_business, p_supplier, v_po.id, v_apply, p_method, nullif(trim(p_label), ''),
            nullif(trim(p_reference), ''), v_user);

    update purchase_orders set amount_paid = amount_paid + v_apply where id = v_po.id;
    v_remaining := v_remaining - v_apply;
  end loop;

  if v_remaining > 0 then
    raise exception 'The supplier balance does not match the delivered orders' using errcode = 'NB400';
  end if;

  update suppliers set outstanding_balance = outstanding_balance - p_amount
  where business_id = p_business and id = p_supplier;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'supplier.payment', 'supplier', p_supplier,
          jsonb_build_object('amount', p_amount, 'method', p_method));
end;
$$;

revoke all on function app.receive_purchase_order(uuid, uuid, jsonb) from public;
revoke all on function app.create_purchase_order(uuid, uuid, jsonb, date, text, boolean) from public;
revoke all on function app.cancel_purchase_order(uuid, uuid) from public;
revoke all on function app.record_supplier_payment(uuid, uuid, numeric, payment_method, text, text) from public;
grant execute on function app.receive_purchase_order(uuid, uuid, jsonb) to naijabiz_app;
grant execute on function app.create_purchase_order(uuid, uuid, jsonb, date, text, boolean) to naijabiz_app;
grant execute on function app.cancel_purchase_order(uuid, uuid) to naijabiz_app;
grant execute on function app.record_supplier_payment(uuid, uuid, numeric, payment_method, text, text) to naijabiz_app;
