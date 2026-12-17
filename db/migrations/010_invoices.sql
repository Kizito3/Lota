-- Invoices.
--
-- An invoice is a numbered request for payment sent to a customer. It is issued the moment it is
-- created (so its number is never wasted), can be paid in parts, and can be cancelled while
-- nothing has been paid. Invoices are billing documents only: they do not move stock and are
-- kept apart from a customer's sales debts.
-- Each invoice also gets a private link token, so it can be opened without signing in.
-- Needs the "invoices" plan feature (Growth and Business).

alter table invoices add column share_token uuid not null default gen_random_uuid();
create unique index invoices_share_token_idx on invoices (share_token);

-- ---------------------------------------------------------------------------
-- Issue an invoice. p_items is [{product_id, description, quantity, unit_price}].
-- p_tax_rate is a percentage (7.5 for 7.5%) applied after the discount.
-- ---------------------------------------------------------------------------
create function app.create_invoice(
  p_business uuid,
  p_customer uuid,
  p_items    jsonb,
  p_discount numeric,
  p_tax_rate numeric,
  p_issue    date,
  p_due      date,
  p_notes    text,
  p_terms    text
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user     uuid := app.current_user_id();
  v_today    date := (now() at time zone 'Africa/Lagos')::date;
  v_branch   uuid;
  v_id       uuid;
  v_number   text;
  v_line     record;
  v_line_tot numeric(14,2);
  v_subtotal numeric(14,2) := 0;
  v_discount numeric(14,2) := coalesce(p_discount, 0);
  v_tax      numeric(14,2);
  v_total    numeric(14,2);
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,cashier}') then
    raise exception 'You do not have permission to create invoices' using errcode = '42501';
  end if;
  perform app.assert_feature(p_business, 'invoices');

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one item' using errcode = 'NB400';
  end if;
  if jsonb_array_length(p_items) > 200 then
    raise exception 'An invoice can have up to 200 items' using errcode = 'NB400';
  end if;
  if p_issue is null or p_due is null or p_issue > v_today then
    raise exception 'Check the invoice dates' using errcode = 'NB400';
  end if;
  if p_due < p_issue then
    raise exception 'The due date cannot be before the issue date' using errcode = 'NB400';
  end if;
  if v_discount < 0 or coalesce(p_tax_rate, 0) < 0 or coalesce(p_tax_rate, 0) > 100 then
    raise exception 'Check the discount and tax' using errcode = 'NB400';
  end if;
  if not exists (select 1 from customers where business_id = p_business and id = p_customer and archived_at is null) then
    raise exception 'Customer not found' using errcode = 'NB404';
  end if;

  select id into v_branch from branches where business_id = p_business and is_main;
  v_number := app.next_document_number(p_business, 'invoice');

  -- Totals first, so the header row satisfies its own checks when inserted.
  for v_line in
    select e->>'description' as description, (e->>'quantity')::numeric as qty, (e->>'unit_price')::numeric as price
    from jsonb_array_elements(p_items) e
  loop
    if nullif(trim(v_line.description), '') is null or length(trim(v_line.description)) > 300 then
      raise exception 'Describe each item (up to 300 characters)' using errcode = 'NB400';
    end if;
    if v_line.qty is null or v_line.qty <= 0 then
      raise exception 'Enter a quantity greater than zero' using errcode = 'NB400';
    end if;
    if v_line.price is null or v_line.price < 0 then
      raise exception 'Enter the price of each item' using errcode = 'NB400';
    end if;
    v_subtotal := v_subtotal + round(v_line.qty * round(v_line.price, 2), 2);
  end loop;

  if v_discount > v_subtotal then
    raise exception 'The discount cannot be more than the total' using errcode = 'NB400';
  end if;
  v_tax   := round((v_subtotal - v_discount) * coalesce(p_tax_rate, 0) / 100, 2);
  v_total := v_subtotal - v_discount + v_tax;
  if v_total <= 0 then
    raise exception 'The invoice total must be more than zero' using errcode = 'NB400';
  end if;

  insert into invoices (business_id, branch_id, invoice_number, customer_id, issue_date, due_date,
                        subtotal, discount_amount, tax_amount, total, status, notes, terms, created_by)
  values (p_business, v_branch, v_number, p_customer, p_issue, p_due, v_subtotal, v_discount, v_tax,
          v_total, 'unpaid', nullif(trim(p_notes), ''), nullif(trim(p_terms), ''), v_user)
  returning id into v_id;

  for v_line in
    select nullif(e->>'product_id', '')::uuid as product_id, trim(e->>'description') as description,
           (e->>'quantity')::numeric as qty, round((e->>'unit_price')::numeric, 2) as price
    from jsonb_array_elements(p_items) e
  loop
    v_line_tot := round(v_line.qty * v_line.price, 2);
    if v_line.product_id is not null and not exists (
      select 1 from products where business_id = p_business and id = v_line.product_id
    ) then
      raise exception 'One of the products was not found' using errcode = 'NB404';
    end if;
    insert into invoice_items (business_id, invoice_id, product_id, description, quantity, unit_price, line_total)
    values (p_business, v_id, v_line.product_id, v_line.description, v_line.qty, v_line.price, v_line_tot);
  end loop;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'invoice.created', 'invoice', v_id,
          jsonb_build_object('invoice_number', v_number, 'total', v_total));
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Record money received against an invoice.
-- ---------------------------------------------------------------------------
create function app.record_invoice_payment(
  p_business  uuid,
  p_invoice   uuid,
  p_amount    numeric,
  p_method    payment_method,
  p_label     text,
  p_reference text
) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user    uuid := app.current_user_id();
  v_invoice invoices%rowtype;
  v_due     numeric(14,2);
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager,cashier}') then
    raise exception 'You do not have permission to record payments' using errcode = '42501';
  end if;
  perform app.assert_feature(p_business, 'invoices');

  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter an amount greater than zero' using errcode = 'NB400';
  end if;
  if p_method not in ('cash', 'bank_transfer', 'pos', 'other') then
    raise exception 'Unsupported payment method' using errcode = 'NB400';
  end if;
  if p_method = 'other' and nullif(trim(p_label), '') is null then
    raise exception 'Say what the other payment method is' using errcode = 'NB400';
  end if;

  select * into v_invoice from invoices where business_id = p_business and id = p_invoice for update;
  if not found then
    raise exception 'Invoice not found' using errcode = 'NB404';
  end if;
  if v_invoice.status not in ('unpaid', 'partially_paid') then
    raise exception 'This invoice is not waiting for payment' using errcode = 'NB400';
  end if;
  v_due := v_invoice.total - v_invoice.amount_paid;
  if p_amount > v_due then
    raise exception 'Only % is still due. Enter that or less.', v_due using errcode = 'NB400';
  end if;

  insert into invoice_payments (business_id, invoice_id, method, method_label, amount, reference, received_by)
  values (p_business, p_invoice, p_method, case when p_method = 'other' then trim(p_label) end, p_amount,
          nullif(trim(p_reference), ''), v_user);

  update invoices
     set amount_paid = amount_paid + p_amount,
         status = case when amount_paid + p_amount = total then 'paid' else 'partially_paid' end::invoice_status
   where id = p_invoice;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'invoice.payment', 'invoice', p_invoice,
          jsonb_build_object('invoice_number', v_invoice.invoice_number, 'amount', p_amount, 'method', p_method));
end;
$$;

-- ---------------------------------------------------------------------------
-- Cancel an invoice nothing has been paid on. The number stays used.
-- ---------------------------------------------------------------------------
create function app.void_invoice(p_business uuid, p_invoice uuid, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_invoice invoices%rowtype;
begin
  if app.current_user_id() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager}') then
    raise exception 'Only an owner or manager can cancel an invoice' using errcode = '42501';
  end if;
  perform app.assert_feature(p_business, 'invoices');
  if nullif(trim(p_reason), '') is null then
    raise exception 'Say why the invoice is being cancelled' using errcode = 'NB400';
  end if;

  select * into v_invoice from invoices where business_id = p_business and id = p_invoice for update;
  if not found then
    raise exception 'Invoice not found' using errcode = 'NB404';
  end if;
  if v_invoice.status not in ('unpaid', 'draft') or v_invoice.amount_paid > 0 then
    raise exception 'An invoice with payments on it cannot be cancelled' using errcode = 'NB400';
  end if;

  update invoices set status = 'void' where id = p_invoice;
  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, app.current_user_id(), 'invoice.voided', 'invoice', p_invoice,
          jsonb_build_object('invoice_number', v_invoice.invoice_number, 'reason', trim(p_reason)));
end;
$$;

revoke all on function app.create_invoice(uuid, uuid, jsonb, numeric, numeric, date, date, text, text) from public;
revoke all on function app.record_invoice_payment(uuid, uuid, numeric, payment_method, text, text) from public;
revoke all on function app.void_invoice(uuid, uuid, text) from public;
grant execute on function app.create_invoice(uuid, uuid, jsonb, numeric, numeric, date, date, text, text) to naijabiz_app;
grant execute on function app.record_invoice_payment(uuid, uuid, numeric, payment_method, text, text) to naijabiz_app;
grant execute on function app.void_invoice(uuid, uuid, text) to naijabiz_app;
