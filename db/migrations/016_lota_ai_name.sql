-- The assistant is called Lota AI. Only the messages a user can see change.
create or replace function app.use_ai_message(p_business uuid) returns integer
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
    raise exception 'Lota AI is part of the Business plan. Upgrade to use it.' using errcode = 'NB402';
  end if;

  insert into ai_usage (business_id, month, messages)
  values (p_business, date_trunc('month', now())::date, 1)
  on conflict (business_id, month) do update set messages = ai_usage.messages + 1
    where ai_usage.messages < v_limit
  returning messages into v_used;

  if v_used is null then
    raise exception 'You have used all % Lota AI messages for this month. They reset on the 1st.', v_limit
      using errcode = 'NB402';
  end if;
  return v_limit - v_used;
end;
$$;
