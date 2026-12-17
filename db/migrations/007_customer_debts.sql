-- Customer debts.
--
-- A customer paying off what they owe is one operation that touches several rows: the payment
-- itself, the older sales it settles, and the customer's balance. `record_customer_payment` does
-- it all together and pays the oldest unpaid sales first, so the balance always equals what the
-- unpaid sales add up to.
--
-- Selling on credit is also now limited to plans that include it (customer_debts). Collecting
-- what is already owed is never blocked, even after a downgrade.

create or replace function app.create_sale(
  p_business uuid,
  p_branch   uuid,
  p_customer uuid,
  p_items    jsonb,
  p_payments jsonb,
  p_discount numeric,
  p_notes    text
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user       uuid := app.current_user_id();
  v_branch     uuid;
  v_sale       uuid := gen_random_uuid();
  v_negative   boolean;
  v_subtotal   numeric(14,2) := 0;
  v_discount   numeric(14,2) := coalesce(p_discount, 0);
  v_total      numeric(14,2);
  v_paid       numeric(14,2) := 0;
  v_line       numeric(14,2);
  v_status     settlement_status;
  v_number     text;
  v_item       record;
  v_pay        record;
  v_product    record;
  v_stock      numeric;
  v_new        numeric;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,cashier}') then
    raise exception 'You do not have permission to make sales' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one product to the sale' using errcode = 'NB400';
  end if;
  if jsonb_array_length(p_items) > 200 then
    raise exception 'A sale can have up to 200 different products' using errcode = 'NB400';
  end if;
  if v_discount < 0 then
    raise exception 'The discount cannot be negative' using errcode = 'NB400';
  end if;

  select allow_negative_stock into v_negative from businesses where id = p_business;

  if p_branch is null then
    select id into v_branch from branches where business_id = p_business and is_main;
  else
    select id into v_branch from branches
    where business_id = p_business and id = p_branch and archived_at is null;
  end if;
  if v_branch is null then
    raise exception 'Branch not found' using errcode = 'NB404';
  end if;

  if p_customer is not null then
    perform 1 from customers
    where business_id = p_business and id = p_customer and archived_at is null;
    if not found then
      raise exception 'Customer not found' using errcode = 'NB404';
    end if;
  end if;

  v_number := app.next_document_number(p_business, 'sale');

  -- The sale row goes in first (totals are filled in below) so its lines can point at it.
  insert into sales (id, business_id, branch_id, sale_number, customer_id, cashier_id,
                     subtotal, discount_amount, total, amount_paid, payment_status, notes)
  values (v_sale, p_business, v_branch, v_number, p_customer, v_user, 0, 0, 0, 0, 'paid',
          nullif(trim(p_notes), ''));

  -- Products are handled in id order, so two sales that share products lock them in the same
  -- order and cannot deadlock.
  for v_item in
    select (i ->> 'product_id')::uuid as product_id, (i ->> 'quantity')::numeric as quantity
    from jsonb_array_elements(p_items) i
    order by (i ->> 'product_id')::uuid
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'Enter a quantity greater than zero' using errcode = 'NB400';
    end if;

    select id, name, selling_price, cost_price, track_stock into v_product
    from products
    where business_id = p_business and id = v_item.product_id and archived_at is null;
    if not found then
      raise exception 'A product in this sale is no longer available' using errcode = 'NB404';
    end if;
    if exists (select 1 from sale_items where sale_id = v_sale and product_id = v_product.id) then
      raise exception '% is listed twice in the sale', v_product.name using errcode = 'NB400';
    end if;

    v_line := round(v_item.quantity * v_product.selling_price, 2);
    v_subtotal := v_subtotal + v_line;

    insert into sale_items (business_id, sale_id, product_id, product_name, quantity, unit_price,
                            unit_cost, discount_amount, line_total)
    values (p_business, v_sale, v_product.id, v_product.name, v_item.quantity,
            v_product.selling_price, v_product.cost_price, 0, v_line);

    if v_product.track_stock then
      insert into branch_stock (business_id, branch_id, product_id, quantity)
      values (p_business, v_branch, v_product.id, 0)
      on conflict (branch_id, product_id) do nothing;

      select quantity into v_stock from branch_stock
      where branch_id = v_branch and product_id = v_product.id for update;

      v_new := v_stock - v_item.quantity;
      if v_new < 0 and not v_negative then
        raise exception 'Only % of % in stock', v_stock, v_product.name using errcode = 'NB400';
      end if;

      update branch_stock set quantity = v_new, updated_at = now()
      where branch_id = v_branch and product_id = v_product.id;

      insert into inventory_movements (business_id, branch_id, product_id, type, quantity_change,
                                       balance_after, unit_cost, reference_type, reference_id,
                                       reason, created_by)
      values (p_business, v_branch, v_product.id, 'sale', -v_item.quantity, v_new,
              v_product.cost_price, 'sale', v_sale, 'Sale ' || v_number, v_user);
    end if;
  end loop;

  if v_discount > v_subtotal then
    raise exception 'The discount cannot be more than the total' using errcode = 'NB400';
  end if;
  v_total := v_subtotal - v_discount;
  if v_total <= 0 then
    raise exception 'The sale total must be more than zero' using errcode = 'NB400';
  end if;

  if p_payments is not null and jsonb_typeof(p_payments) = 'array' then
    for v_pay in
      select (p ->> 'method')::payment_method as method, (p ->> 'amount')::numeric as amount,
             nullif(trim(p ->> 'label'), '') as label, nullif(trim(p ->> 'reference'), '') as reference
      from jsonb_array_elements(p_payments) p
    loop
      if v_pay.method not in ('cash', 'bank_transfer', 'pos', 'other') then
        raise exception 'Unsupported payment method' using errcode = 'NB400';
      end if;
      if v_pay.amount is null or v_pay.amount <= 0 then
        raise exception 'Enter a payment amount greater than zero' using errcode = 'NB400';
      end if;
      if v_pay.method = 'other' and v_pay.label is null then
        raise exception 'Say what the other payment method is' using errcode = 'NB400';
      end if;
      v_paid := v_paid + v_pay.amount;
      insert into sale_payments (business_id, sale_id, method, method_label, amount, reference,
                                 received_by)
      values (p_business, v_sale, v_pay.method, v_pay.label, v_pay.amount, v_pay.reference, v_user);
    end loop;
  end if;

  if v_paid > v_total then
    raise exception 'The payments add up to more than the total' using errcode = 'NB400';
  end if;
  if v_paid < v_total and p_customer is null then
    raise exception 'Choose a customer to sell on credit' using errcode = 'NB400';
  end if;
  if v_paid < v_total and not exists (
    select 1 from subscriptions s join plans pl on pl.code = s.plan_code
    where s.business_id = p_business and 'customer_debts' = any (pl.features)
  ) then
    raise exception 'Selling on credit is part of the Growth and Business plans. Upgrade to use it.'
      using errcode = 'NB402';
  end if;

  v_status := case when v_paid = v_total then 'paid'
                   when v_paid = 0 then 'unpaid'
                   else 'partially_paid' end;

  update sales set subtotal = v_subtotal, discount_amount = v_discount, total = v_total,
                   amount_paid = v_paid, payment_status = v_status
  where id = v_sale;

  if p_customer is not null then
    update customers
       set total_spent = total_spent + v_total,
           outstanding_balance = outstanding_balance + (v_total - v_paid)
     where business_id = p_business and id = p_customer;
  end if;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'sale.created', 'sale', v_sale,
          jsonb_build_object('number', v_number, 'total', v_total, 'paid', v_paid));

  return v_sale;
end;
$$;

create function app.record_customer_payment(
  p_business  uuid,
  p_customer  uuid,
  p_amount    numeric,
  p_method    payment_method,
  p_label     text,
  p_reference text,
  p_notes     text
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user      uuid := app.current_user_id();
  v_owed      numeric(14,2);
  v_payment   uuid;
  v_remaining numeric(14,2) := p_amount;
  v_sale      record;
  v_apply     numeric(14,2);
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,cashier}') then
    raise exception 'You do not have permission to record payments' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter an amount greater than zero' using errcode = 'NB400';
  end if;
  if p_method not in ('cash', 'bank_transfer', 'pos', 'other') then
    raise exception 'Unsupported payment method' using errcode = 'NB400';
  end if;
  if p_method = 'other' and nullif(trim(p_label), '') is null then
    raise exception 'Say what the other payment method is' using errcode = 'NB400';
  end if;

  select outstanding_balance into v_owed
  from customers
  where business_id = p_business and id = p_customer and archived_at is null
  for update;
  if not found then
    raise exception 'Customer not found' using errcode = 'NB404';
  end if;
  if v_owed <= 0 then
    raise exception 'This customer does not owe anything' using errcode = 'NB400';
  end if;
  if p_amount > v_owed then
    raise exception 'They only owe %. Enter that or less.', v_owed using errcode = 'NB400';
  end if;

  insert into customer_payments (business_id, customer_id, amount, method, method_label, reference,
                                 notes, received_by)
  values (p_business, p_customer, p_amount, p_method, nullif(trim(p_label), ''),
          nullif(trim(p_reference), ''), nullif(trim(p_notes), ''), v_user)
  returning id into v_payment;

  for v_sale in
    select id, total, amount_paid
    from sales
    where business_id = p_business and customer_id = p_customer
      and status = 'completed' and amount_paid < total
    order by created_at, id
    for update
  loop
    exit when v_remaining <= 0;
    v_apply := least(v_sale.total - v_sale.amount_paid, v_remaining);

    insert into sale_payments (business_id, sale_id, customer_payment_id, method, method_label,
                               amount, reference, received_by)
    values (p_business, v_sale.id, v_payment, p_method, nullif(trim(p_label), ''), v_apply,
            nullif(trim(p_reference), ''), v_user);

    update sales
       set amount_paid = amount_paid + v_apply,
           payment_status = case when amount_paid + v_apply = total then 'paid'
                                 else 'partially_paid' end::settlement_status
     where id = v_sale.id;

    v_remaining := v_remaining - v_apply;
  end loop;

  if v_remaining > 0 then
    raise exception 'The customer''s balance does not match their unpaid sales' using errcode = 'NB400';
  end if;

  update customers set outstanding_balance = outstanding_balance - p_amount
  where business_id = p_business and id = p_customer;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'customer.payment', 'customer', p_customer,
          jsonb_build_object('amount', p_amount, 'method', p_method));

  return v_payment;
end;
$$;

revoke all on function app.record_customer_payment(uuid, uuid, numeric, payment_method, text, text, text) from public;
grant execute on function app.record_customer_payment(uuid, uuid, numeric, payment_method, text, text, text) to naijabiz_app;
