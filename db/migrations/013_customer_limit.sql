-- Customer limit per plan. A null limit means unlimited, like the product and branch limits.
-- Starter allows 20 customers. Archived customers do not count. A business that already has
-- more than the limit keeps its customers; it just cannot add new ones until it upgrades.

alter table plans add column max_customers integer check (max_customers > 0);
update plans set max_customers = 20 where code = 'starter';

-- Runs for every insert into customers, so it also covers customers added during a sale.
create function app.enforce_customer_limit() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_limit int;
  v_count int;
begin
  select p.max_customers into v_limit
  from subscriptions s join plans p on p.code = s.plan_code
  where s.business_id = new.business_id;

  if v_limit is null then
    return new;
  end if;

  -- Serialise per business so two simultaneous adds cannot both slip past the limit.
  perform 1 from businesses where id = new.business_id for update;
  select count(*) into v_count from customers where business_id = new.business_id and archived_at is null;
  if v_count >= v_limit then
    raise exception 'Your plan allows up to % customers. Upgrade to add more.', v_limit
      using errcode = 'NB402';
  end if;
  return new;
end;
$$;

revoke all on function app.enforce_customer_limit() from public;

create trigger customers_limit before insert on customers
  for each row execute function app.enforce_customer_limit();
