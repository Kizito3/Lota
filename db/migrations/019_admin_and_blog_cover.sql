-- Super admin tools: user list, account suspension, support view log, marketing consent, and a
-- cover image for blog posts.

alter table blog_posts add column cover_image_url text
  check (cover_image_url is null or (cover_image_url ~ '^https://' and length(cover_image_url) <= 2000));

-- Null means the person has not agreed to marketing email.
alter table profiles add column marketing_opt_in_at timestamptz;

create table account_suspensions (
  user_id      uuid primary key references neon_auth."user"(id) on delete cascade,
  reason       text not null check (length(trim(reason)) between 3 and 500),
  suspended_by uuid not null,
  created_at   timestamptz not null default now()
);
alter table account_suspensions enable row level security;
revoke all on account_suspensions from naijabiz_app;

create table admin_actions (
  id             bigint generated always as identity primary key,
  admin_id       uuid not null,
  action         text not null,
  target_user_id uuid not null,
  detail         text,
  created_at     timestamptz not null default now()
);
create index admin_actions_target_idx on admin_actions (target_user_id, created_at desc);
alter table admin_actions enable row level security;
revoke all on admin_actions from naijabiz_app;

-- A business is frozen while its owner is suspended.
create function app.is_business_suspended(p_business uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from business_members m
    join account_suspensions s on s.user_id = m.user_id
    where m.business_id = p_business and m.role = 'owner'
  );
$$;

-- Every row level security policy goes through here, so this is where suspension bites.
-- `app.support_view` is set by the server only for a super admin's read-only view.
create or replace function app.has_role(p_business uuid, p_roles member_role[]) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1
    from business_members m
    where m.business_id = p_business
      and m.user_id = app.current_user_id()
      and m.status = 'active'
      and m.role = any (p_roles)
  )
  and (
    coalesce(current_setting('app.support_view', true), '') = 'on'
    or (
      not exists (select 1 from account_suspensions where user_id = app.current_user_id())
      and not app.is_business_suspended(p_business)
    )
  );
$$;

create function app.require_platform_admin() returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not app.is_platform_admin() then
    raise exception 'You do not have access to this.' using errcode = '42501';
  end if;
end $$;

create function app.admin_users(p_search text, p_limit integer, p_offset integer) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_result jsonb;
begin
  perform app.require_platform_admin();

  with matched as (
    select u.id, u.name, u.email, p.created_at as joined_at,
           p.marketing_opt_in_at is not null as opted_in,
           exists (select 1 from account_suspensions s where s.user_id = u.id) as suspended,
           exists (select 1 from platform_admins a where a.user_id = u.id) as is_admin
    from neon_auth."user" u
    left join profiles p on p.id = u.id
    where coalesce(p_search, '') = ''
       or position(lower(p_search) in lower(u.name || ' ' || u.email)) > 0
       or exists (
            select 1 from business_members m join businesses b on b.id = m.business_id
            where m.user_id = u.id and position(lower(p_search) in lower(b.name)) > 0
          )
  ), shown as (
    select * from matched order by joined_at desc nulls last, email limit p_limit offset p_offset
  )
  select jsonb_build_object(
    'total', (select count(*) from matched),
    'users', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'email', s.email, 'joinedAt', s.joined_at,
        'marketingOptIn', s.opted_in, 'suspended', s.suspended, 'isAdmin', s.is_admin,
        'businesses', coalesce((
          select jsonb_agg(b.name order by m.joined_at)
          from business_members m join businesses b on b.id = m.business_id
          where m.user_id = s.id and m.status = 'active'), '[]'::jsonb)
      ) order by s.joined_at desc nulls last, s.email)
      from shown s), '[]'::jsonb)
  ) into v_result;
  return v_result;
end $$;

create function app.admin_user(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_result jsonb;
begin
  perform app.require_platform_admin();

  select jsonb_build_object(
    'id', u.id, 'name', u.name, 'email', u.email, 'phone', p.phone, 'joinedAt', p.created_at,
    'marketingOptIn', p.marketing_opt_in_at is not null,
    'isAdmin', exists (select 1 from platform_admins a where a.user_id = u.id),
    'suspension', (select jsonb_build_object('reason', s.reason, 'since', s.created_at)
                   from account_suspensions s where s.user_id = u.id),
    'businesses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'name', b.name, 'slug', b.slug, 'role', m.role,
        'onboardingCompleted', b.onboarding_completed_at is not null,
        'planName', sub.plan_code, 'planStatus', sub.status
      ) order by m.joined_at)
      from business_members m
      join businesses b on b.id = m.business_id
      left join subscriptions sub on sub.business_id = b.id
      where m.user_id = u.id and m.status = 'active'), '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', h.id, 'action', h.action, 'detail', h.detail, 'at', h.created_at, 'by', au.email
      ) order by h.created_at desc, h.id desc)
      from (select * from admin_actions where target_user_id = u.id order by created_at desc limit 20) h
      left join neon_auth."user" au on au.id = h.admin_id), '[]'::jsonb)
  ) into v_result
  from neon_auth."user" u
  left join profiles p on p.id = u.id
  where u.id = p_user;

  return v_result;
end $$;

create function app.admin_suspend(p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_platform_admin();
  if exists (select 1 from platform_admins where user_id = p_user) then
    raise exception 'A super admin cannot be suspended.' using errcode = 'NB400';
  end if;
  insert into account_suspensions (user_id, reason, suspended_by)
  values (p_user, trim(p_reason), app.current_user_id())
  on conflict (user_id) do update set reason = excluded.reason;
  insert into admin_actions (admin_id, action, target_user_id, detail)
  values (app.current_user_id(), 'suspend', p_user, trim(p_reason));
end $$;

create function app.admin_unsuspend(p_user uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_platform_admin();
  delete from account_suspensions where user_id = p_user;
  if not found then
    raise exception 'This account is not suspended.' using errcode = 'NB404';
  end if;
  insert into admin_actions (admin_id, action, target_user_id)
  values (app.current_user_id(), 'unsuspend', p_user);
end $$;

create function app.admin_log_view(p_user uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app.require_platform_admin();
  if exists (select 1 from platform_admins where user_id = p_user) then
    raise exception 'You cannot view another super admin''s account.' using errcode = 'NB400';
  end if;
  insert into admin_actions (admin_id, action, target_user_id)
  values (app.current_user_id(), 'view', p_user);
end $$;

create function app.admin_marketing_list() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_result jsonb;
begin
  perform app.require_platform_admin();
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', u.name, 'email', u.email, 'optedInAt', p.marketing_opt_in_at
  ) order by p.marketing_opt_in_at desc), '[]'::jsonb) into v_result
  from profiles p
  join neon_auth."user" u on u.id = p.id
  where p.marketing_opt_in_at is not null
    and not exists (select 1 from account_suspensions s where s.user_id = u.id);
  return v_result;
end $$;

revoke all on function app.is_business_suspended(uuid), app.require_platform_admin(),
  app.admin_users(text, integer, integer), app.admin_user(uuid), app.admin_suspend(uuid, text),
  app.admin_unsuspend(uuid), app.admin_log_view(uuid), app.admin_marketing_list() from public;
grant execute on function app.admin_users(text, integer, integer), app.admin_user(uuid),
  app.admin_suspend(uuid, text), app.admin_unsuspend(uuid), app.admin_log_view(uuid),
  app.admin_marketing_list() to naijabiz_app;
