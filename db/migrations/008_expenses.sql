-- Expenses.
--
-- Every change goes through these functions, not direct table writes, so that each one is checked
-- against the plan (expenses are a Growth/Business feature) and leaves an audit trail. Reading
-- stays open to owners and managers even after a downgrade.

revoke insert, update, delete on expenses from naijabiz_app;

create function app.assert_can_record_expenses(p_business uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if app.current_user_id() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner,manager}') then
    raise exception 'You do not have permission to manage expenses' using errcode = '42501';
  end if;
  if not exists (
    select 1 from subscriptions s join plans pl on pl.code = s.plan_code
    where s.business_id = p_business and 'expenses' = any (pl.features)
  ) then
    raise exception 'Expense tracking is part of the Growth and Business plans. Upgrade to use it.'
      using errcode = 'NB402';
  end if;
end;
$$;

create function app.create_expense(
  p_business    uuid,
  p_category    uuid,
  p_description text,
  p_amount      numeric,
  p_method      payment_method,
  p_label       text,
  p_date        date
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid;
begin
  perform app.assert_can_record_expenses(p_business);

  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter an amount greater than zero' using errcode = 'NB400';
  end if;
  if p_method not in ('cash', 'bank_transfer', 'pos', 'other') then
    raise exception 'Unsupported payment method' using errcode = 'NB400';
  end if;
  if p_method = 'other' and nullif(trim(p_label), '') is null then
    raise exception 'Say what the other payment method is' using errcode = 'NB400';
  end if;
  if p_date is null or p_date > (now() at time zone 'Africa/Lagos')::date then
    raise exception 'The date cannot be in the future' using errcode = 'NB400';
  end if;
  if not exists (select 1 from expense_categories where business_id = p_business and id = p_category) then
    raise exception 'Choose a category' using errcode = 'NB404';
  end if;

  insert into expenses (business_id, category_id, description, amount, method, method_label,
                        expense_date, recorded_by)
  values (p_business, p_category, trim(p_description), p_amount, p_method,
          case when p_method = 'other' then trim(p_label) end, p_date, app.current_user_id())
  returning id into v_id;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, app.current_user_id(), 'expense.created', 'expense', v_id,
          jsonb_build_object('amount', p_amount, 'description', trim(p_description), 'date', p_date));
  return v_id;
end;
$$;

create function app.update_expense(
  p_business    uuid,
  p_expense     uuid,
  p_category    uuid,
  p_description text,
  p_amount      numeric,
  p_method      payment_method,
  p_label       text,
  p_date        date
) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_before jsonb;
begin
  perform app.assert_can_record_expenses(p_business);

  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter an amount greater than zero' using errcode = 'NB400';
  end if;
  if p_method not in ('cash', 'bank_transfer', 'pos', 'other') then
    raise exception 'Unsupported payment method' using errcode = 'NB400';
  end if;
  if p_method = 'other' and nullif(trim(p_label), '') is null then
    raise exception 'Say what the other payment method is' using errcode = 'NB400';
  end if;
  if p_date is null or p_date > (now() at time zone 'Africa/Lagos')::date then
    raise exception 'The date cannot be in the future' using errcode = 'NB400';
  end if;
  if not exists (select 1 from expense_categories where business_id = p_business and id = p_category) then
    raise exception 'Choose a category' using errcode = 'NB404';
  end if;

  select jsonb_build_object('amount', amount, 'description', description, 'date', expense_date,
                            'category', category_id)
    into v_before
  from expenses where business_id = p_business and id = p_expense for update;
  if not found then
    raise exception 'Expense not found' using errcode = 'NB404';
  end if;

  update expenses
     set category_id = p_category, description = trim(p_description), amount = p_amount,
         method = p_method, method_label = case when p_method = 'other' then trim(p_label) end,
         expense_date = p_date
   where business_id = p_business and id = p_expense;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, before_data, after_data)
  values (p_business, app.current_user_id(), 'expense.updated', 'expense', p_expense, v_before,
          jsonb_build_object('amount', p_amount, 'description', trim(p_description), 'date', p_date,
                             'category', p_category));
end;
$$;

create function app.delete_expense(p_business uuid, p_expense uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_before jsonb;
begin
  perform app.assert_can_record_expenses(p_business);

  select jsonb_build_object('amount', amount, 'description', description, 'date', expense_date,
                            'category', category_id)
    into v_before
  from expenses where business_id = p_business and id = p_expense for update;
  if not found then
    raise exception 'Expense not found' using errcode = 'NB404';
  end if;

  delete from expenses where business_id = p_business and id = p_expense;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, before_data)
  values (p_business, app.current_user_id(), 'expense.deleted', 'expense', p_expense, v_before);
end;
$$;

revoke all on function app.assert_can_record_expenses(uuid) from public;
revoke all on function app.create_expense(uuid, uuid, text, numeric, payment_method, text, date) from public;
revoke all on function app.update_expense(uuid, uuid, uuid, text, numeric, payment_method, text, date) from public;
revoke all on function app.delete_expense(uuid, uuid) from public;
grant execute on function app.create_expense(uuid, uuid, text, numeric, payment_method, text, date) to naijabiz_app;
grant execute on function app.update_expense(uuid, uuid, uuid, text, numeric, payment_method, text, date) to naijabiz_app;
grant execute on function app.delete_expense(uuid, uuid) to naijabiz_app;
