-- Pay for 6 months or a year at a time, as well as monthly.
--   monthly    : the plan's price_monthly (1 month of access)
--   biannually : price_biannual (6 months of access), 5.5 months' price: about 8% off
--   annually   : price_annual (12 months of access), 10 months' price: 2 months free
-- The interval names are Paystack's, so they map straight onto Paystack plans.

alter table plans add column price_biannual numeric(14,2) check (price_biannual >= 0);
alter table plans add column price_annual   numeric(14,2) check (price_annual >= 0);
update plans set price_biannual = round(price_monthly * 5.5), price_annual = price_monthly * 10;
alter table plans alter column price_biannual set not null;
alter table plans alter column price_annual set not null;

alter table subscriptions
  add column billing_interval text not null default 'monthly'
  check (billing_interval in ('monthly', 'biannually', 'annually'));
alter table subscription_payments
  add column billing_interval text not null default 'monthly'
  check (billing_interval in ('monthly', 'biannually', 'annually'));

-- One Paystack plan per (our plan, interval, mode).
alter table paystack_plans
  add column billing_interval text not null default 'monthly'
  check (billing_interval in ('monthly', 'biannually', 'annually'));
alter table paystack_plans drop constraint paystack_plans_pkey;
alter table paystack_plans add primary key (plan_code, billing_interval, mode);

-- ---------------------------------------------------------------------------
-- The billing banner and page now also need the interval being paid.
-- ---------------------------------------------------------------------------
drop function app.billing_state(uuid);
create function app.billing_state(p_business uuid)
returns table (writable boolean, trial_ends_at timestamptz, current_period_end timestamptz,
               cancel_at_period_end boolean, has_card boolean, billing_interval text)
language sql stable security definer set search_path = public, pg_temp as $$
  select app.subscription_writable(p_business), s.trial_ends_at, s.current_period_end,
         s.cancel_at_period_end, s.provider_subscription_code is not null, s.billing_interval
  from subscriptions s
  where s.business_id = p_business and app.is_member(p_business);
$$;

-- ---------------------------------------------------------------------------
-- Checkout: remember a pending payment and return the price for the chosen interval.
-- ---------------------------------------------------------------------------
drop function app.begin_payment(uuid, text, text);
create function app.begin_payment(p_business uuid, p_plan text, p_reference text, p_interval text)
returns numeric
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_price numeric(14,2);
  v_sub   uuid;
begin
  if p_interval not in ('monthly', 'biannually', 'annually') then
    raise exception 'Choose how often to pay' using errcode = 'NB400';
  end if;
  select case p_interval when 'annually' then price_annual
                         when 'biannually' then price_biannual
                         else price_monthly end
    into v_price from plans where code = p_plan and is_active;
  if v_price is null or v_price <= 0 then
    raise exception 'Plan not found' using errcode = 'NB404';
  end if;
  select id into v_sub from subscriptions where business_id = p_business;
  if v_sub is null then
    raise exception 'Business not found' using errcode = 'NB404';
  end if;

  insert into subscription_payments (business_id, subscription_id, plan_code, amount, provider, reference, billing_interval)
  values (p_business, v_sub, p_plan, v_price, 'paystack', p_reference, p_interval);
  return v_price;
end;
$$;

-- ---------------------------------------------------------------------------
-- A payment succeeded. The paid period is as long as the interval that was bought.
-- A renewal has no pending row, so the caller passes the interval of the Paystack plan it came from.
-- ---------------------------------------------------------------------------
drop function app.record_payment_success(uuid, text, text, numeric, timestamptz, text, text, text, jsonb);
create function app.record_payment_success(
  p_business uuid, p_plan text, p_reference text, p_amount numeric, p_paid_at timestamptz,
  p_transaction_id text, p_customer_code text, p_subscription_code text, p_raw jsonb,
  p_interval text default 'monthly')
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_sub      subscriptions%rowtype;
  v_pay      subscription_payments%rowtype;
  v_plan     text;
  v_interval text := coalesce(p_interval, 'monthly');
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
    v_interval := v_pay.billing_interval;
  else
    insert into subscription_payments (business_id, subscription_id, plan_code, amount, provider,
                                       reference, provider_transaction_id, status, paid_at,
                                       verified_at, raw_response, billing_interval)
    values (p_business, v_sub.id, v_plan, p_amount, 'paystack', p_reference, p_transaction_id,
            'success', v_paid_at, now(), p_raw, v_interval);
  end if;

  if v_sub.provider_subscription_code is not null
     and p_subscription_code is not null
     and v_sub.provider_subscription_code <> p_subscription_code then
    v_replaced := jsonb_build_object('code', v_sub.provider_subscription_code,
                                     'token', v_sub.provider_email_token);
  end if;

  update subscriptions
     set plan_code = v_plan,
         billing_interval = v_interval,
         status = 'active',
         current_period_start = v_paid_at,
         current_period_end = v_paid_at + case v_interval
                                            when 'annually' then interval '1 year'
                                            when 'biannually' then interval '6 months'
                                            else interval '1 month' end,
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
          jsonb_build_object('plan', v_plan, 'interval', v_interval, 'amount', p_amount, 'reference', p_reference));

  return jsonb_build_object('applied', true, 'replaced', v_replaced);
end;
$$;

revoke all on function app.billing_state(uuid) from public;
revoke all on function app.begin_payment(uuid, text, text, text) from public;
revoke all on function app.record_payment_success(uuid, text, text, numeric, timestamptz, text, text, text, jsonb, text) from public;
grant execute on function app.billing_state(uuid) to naijabiz_app;
