-- Subscription billing with Paystack.
--
-- The payment functions below are called only by the server with the owner connection (checkout
-- and the Paystack webhook), never by a signed-in user, so they are not granted to naijabiz_app.
-- What a business may do is decided from the dates here, not from the stored status, because
-- nothing runs when a trial ends:
--   trialing  : until trial_ends_at
--   active    : until the paid period ends, plus 3 days to let a renewal go through
--   past_due  : until grace_ends_at
--   cancelled : until the period already paid for ends
-- After that the business is read-only: it can see everything but cannot add records.

alter table subscriptions add column provider_email_token text;

-- Paystack plan codes differ between test and live mode, so they are stored per mode.
create table paystack_plans (
  plan_code          text not null references plans(code),
  mode               text not null check (mode in ('test', 'live')),
  paystack_plan_code text not null,
  created_at         timestamptz not null default now(),
  primary key (plan_code, mode)
);
alter table paystack_plans enable row level security;
revoke all on paystack_plans from naijabiz_app;

-- ---------------------------------------------------------------------------
-- Can this business add records right now?
-- ---------------------------------------------------------------------------
create function app.subscription_writable(p_business uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((
    select case s.status
      when 'trialing'  then coalesce(s.trial_ends_at, now()) > now()
      when 'active'    then s.current_period_end is null or s.current_period_end + interval '3 days' > now()
      when 'past_due'  then coalesce(s.grace_ends_at, s.current_period_end + interval '3 days', now()) > now()
      when 'cancelled' then coalesce(s.current_period_end, now()) > now()
      else false
    end
    from subscriptions s where s.business_id = p_business
  ), false);
$$;

-- What the billing banner and page show. Any member may read it.
create function app.billing_state(p_business uuid)
returns table (writable boolean, trial_ends_at timestamptz, current_period_end timestamptz,
               cancel_at_period_end boolean, has_card boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select app.subscription_writable(p_business), s.trial_ends_at, s.current_period_end,
         s.cancel_at_period_end, s.provider_subscription_code is not null
  from subscriptions s
  where s.business_id = p_business and app.is_member(p_business);
$$;

-- ---------------------------------------------------------------------------
-- Read-only mode: new records are refused once the subscription has lapsed.
-- ---------------------------------------------------------------------------
create function app.block_writes_when_locked() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not app.subscription_writable(new.business_id) then
    raise exception 'Your free trial or subscription has ended, so this business is read-only. Choose a plan on the Billing page to add records again.'
      using errcode = 'NB402';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'sales', 'sale_refunds', 'products', 'customers', 'customer_payments', 'suppliers',
    'supplier_payments', 'expenses', 'purchase_orders', 'invoices', 'invoice_payments',
    'inventory_movements'
  ] loop
    execute format(
      'create trigger %I before insert on %I for each row execute function app.block_writes_when_locked()',
      t || '_locked', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Checkout: remember a pending payment and return the plan price.
-- ---------------------------------------------------------------------------
create function app.begin_payment(p_business uuid, p_plan text, p_reference text)
returns numeric
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_price numeric(14,2);
  v_sub   uuid;
begin
  select price_monthly into v_price from plans where code = p_plan and is_active;
  if v_price is null or v_price <= 0 then
    raise exception 'Plan not found' using errcode = 'NB404';
  end if;
  select id into v_sub from subscriptions where business_id = p_business;
  if v_sub is null then
    raise exception 'Business not found' using errcode = 'NB404';
  end if;

  insert into subscription_payments (business_id, subscription_id, plan_code, amount, provider, reference)
  values (p_business, v_sub, p_plan, v_price, 'paystack', p_reference);
  return v_price;
end;
$$;

-- ---------------------------------------------------------------------------
-- A payment succeeded (the customer returned from checkout, or Paystack sent charge.success).
-- Safe to call twice for the same reference. Returns the Paystack subscription that this payment
-- replaces, when the customer switched plans, so the caller can cancel it and avoid double billing.
-- ---------------------------------------------------------------------------
create function app.record_payment_success(
  p_business uuid, p_plan text, p_reference text, p_amount numeric, p_paid_at timestamptz,
  p_transaction_id text, p_customer_code text, p_subscription_code text, p_raw jsonb)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_sub      subscriptions%rowtype;
  v_pay      subscription_payments%rowtype;
  v_plan     text;
  v_paid_at  timestamptz := coalesce(p_paid_at, now());
  v_replaced jsonb := null;
begin
  select * into v_sub from subscriptions where business_id = p_business for update;
  if not found then
    raise exception 'Business not found' using errcode = 'NB404';
  end if;
  v_plan := coalesce(p_plan, v_sub.plan_code);
  if not exists (select 1 from plans where code = v_plan) then
    raise exception 'Plan not found' using errcode = 'NB404';
  end if;

  select * into v_pay from subscription_payments where reference = p_reference;
  if found then
    if v_pay.business_id <> p_business then
      raise exception 'Payment belongs to another business' using errcode = 'NB400';
    end if;
    if v_pay.status = 'success' then
      return jsonb_build_object('applied', false);
    end if;
    update subscription_payments
       set status = 'success', paid_at = v_paid_at, verified_at = now(), amount = p_amount,
           provider_transaction_id = p_transaction_id, raw_response = p_raw, updated_at = now()
     where id = v_pay.id;
    v_plan := v_pay.plan_code;
  else
    insert into subscription_payments (business_id, subscription_id, plan_code, amount, provider,
                                       reference, provider_transaction_id, status, paid_at,
                                       verified_at, raw_response)
    values (p_business, v_sub.id, v_plan, p_amount, 'paystack', p_reference, p_transaction_id,
            'success', v_paid_at, now(), p_raw);
  end if;

  if v_sub.provider_subscription_code is not null
     and p_subscription_code is not null
     and v_sub.provider_subscription_code <> p_subscription_code then
    v_replaced := jsonb_build_object('code', v_sub.provider_subscription_code,
                                     'token', v_sub.provider_email_token);
  end if;

  update subscriptions
     set plan_code = v_plan,
         status = 'active',
         current_period_start = v_paid_at,
         current_period_end = v_paid_at + interval '1 month',
         grace_ends_at = null,
         cancel_at_period_end = false,
         cancelled_at = null,
         provider = 'paystack',
         provider_customer_code = coalesce(p_customer_code, provider_customer_code),
         provider_subscription_code = coalesce(p_subscription_code, provider_subscription_code),
         provider_email_token = case when p_subscription_code is not null
                                      and p_subscription_code is distinct from provider_subscription_code
                                     then null else provider_email_token end,
         updated_at = now()
   where id = v_sub.id;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, before_data, after_data)
  values (p_business, null, 'subscription.paid', 'subscription', v_sub.id,
          jsonb_build_object('plan', v_sub.plan_code, 'status', v_sub.status),
          jsonb_build_object('plan', v_plan, 'amount', p_amount, 'reference', p_reference));

  return jsonb_build_object('applied', true, 'replaced', v_replaced);
end;
$$;

-- ---------------------------------------------------------------------------
-- Other subscription events from Paystack.
--   created        : remember the subscription code and the token needed to cancel it
--   payment_failed : a renewal was declined, 3 days to put it right
--   ended          : the customer cancelled; access continues until the paid period ends
-- ---------------------------------------------------------------------------
create function app.record_subscription_event(
  p_business uuid, p_event text, p_subscription_code text, p_email_token text, p_customer_code text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_sub subscriptions%rowtype;
begin
  select * into v_sub from subscriptions where business_id = p_business for update;
  if not found then
    return;
  end if;

  if p_event = 'created' then
    update subscriptions
       set provider_subscription_code = coalesce(p_subscription_code, provider_subscription_code),
           provider_email_token = coalesce(p_email_token, provider_email_token),
           provider_customer_code = coalesce(p_customer_code, provider_customer_code),
           provider = 'paystack', updated_at = now()
     where id = v_sub.id;

  elsif p_event = 'payment_failed' then
    if v_sub.status in ('active', 'past_due') then
      update subscriptions
         set status = 'past_due',
             grace_ends_at = coalesce(grace_ends_at, now() + interval '3 days'),
             updated_at = now()
       where id = v_sub.id;
      insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
      values (p_business, null, 'subscription.payment_failed', 'subscription', v_sub.id,
              jsonb_build_object('plan', v_sub.plan_code));
    end if;

  elsif p_event = 'ended' then
    -- Ignore the end of a subscription we already replaced with a new one.
    if v_sub.provider_subscription_code is not distinct from p_subscription_code then
      update subscriptions
         set status = 'cancelled', cancel_at_period_end = true,
             cancelled_at = coalesce(cancelled_at, now()), updated_at = now()
       where id = v_sub.id;
      insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
      values (p_business, null, 'subscription.cancelled', 'subscription', v_sub.id,
              jsonb_build_object('plan', v_sub.plan_code, 'access_until', v_sub.current_period_end));
    end if;
  end if;
end;
$$;

-- Used by the app to find a business for a renewal that carries no metadata.
create function app.find_business_for_renewal(p_customer_code text, p_plan text, p_paid_at timestamptz)
returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select s.business_id from subscriptions s
  where s.provider_customer_code = p_customer_code
    and (p_plan is null or s.plan_code = p_plan)
  order by abs(extract(epoch from (coalesce(s.current_period_end, p_paid_at) - p_paid_at)))
  limit 1;
$$;

revoke all on function app.subscription_writable(uuid) from public;
revoke all on function app.billing_state(uuid) from public;
revoke all on function app.block_writes_when_locked() from public;
revoke all on function app.begin_payment(uuid, text, text) from public;
revoke all on function app.record_payment_success(uuid, text, text, numeric, timestamptz, text, text, text, jsonb) from public;
revoke all on function app.record_subscription_event(uuid, text, text, text, text) from public;
revoke all on function app.find_business_for_renewal(text, text, timestamptz) from public;

grant execute on function app.billing_state(uuid) to naijabiz_app;
