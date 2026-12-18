-- AI assistant: a chat helper that fills in products, customers and expenses from plain text.
-- It is part of the Business plan only, with a monthly message allowance per business so one
-- busy shop cannot run up the model bill. The assistant never writes on its own: it proposes
-- a record and the user confirms it, so the writes go through the same checks as the forms.

alter table plans add column ai_messages_per_month integer check (ai_messages_per_month >= 0);
update plans
   set features = array_append(features, 'ai_assistant'), ai_messages_per_month = 300
 where code = 'business' and not ('ai_assistant' = any (features));

create table ai_usage (
  business_id uuid not null references businesses(id) on delete cascade,
  month       date not null,
  messages    integer not null default 0 check (messages >= 0),
  primary key (business_id, month)
);
alter table ai_usage enable row level security;
revoke all on ai_usage from naijabiz_app;

-- Counts one assistant message for this business and returns how many are left this month.
-- The plan check and the count happen in one statement, so two requests at once cannot overshoot.
create function app.use_ai_message(p_business uuid) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_limit integer;
  v_used  integer;
begin
  if not app.is_member(p_business) then
    raise exception 'Business not found' using errcode = 'NB404';
  end if;

  select pl.ai_messages_per_month into v_limit
  from subscriptions s join plans pl on pl.code = s.plan_code
  where s.business_id = p_business and 'ai_assistant' = any (pl.features);
  if v_limit is null then
    raise exception 'The AI assistant is part of the Business plan. Upgrade to use it.' using errcode = 'NB402';
  end if;

  insert into ai_usage (business_id, month, messages)
  values (p_business, date_trunc('month', now())::date, 1)
  on conflict (business_id, month) do update set messages = ai_usage.messages + 1
    where ai_usage.messages < v_limit
  returning messages into v_used;

  if v_used is null then
    raise exception 'You have used all % assistant messages for this month. They reset on the 1st.', v_limit
      using errcode = 'NB402';
  end if;
  return v_limit - v_used;
end;
$$;

revoke all on function app.use_ai_message(uuid) from public;
grant execute on function app.use_ai_message(uuid) to naijabiz_app;
