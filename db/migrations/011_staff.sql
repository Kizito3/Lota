-- Staff invitations and team management.
--
-- An owner invites someone by email and role, and shares the invitation link with them (the app
-- has no email sender yet). The link carries a random token; only its SHA-256 hash is stored.
-- The invited person signs in with that email and accepts. Everything goes through these
-- functions, so direct writes to the two tables are revoked.
-- The number of staff (active members plus open invitations) is limited by the plan's max_staff.

revoke insert, update, delete on business_members, staff_invitations from naijabiz_app;

-- ---------------------------------------------------------------------------
-- Invite someone. Inviting the same email again replaces the earlier link.
-- ---------------------------------------------------------------------------
create function app.create_staff_invitation(p_business uuid, p_email text, p_role member_role, p_token_hash text)
returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user  uuid := app.current_user_id();
  v_email text := lower(trim(coalesce(p_email, '')));
  v_max   int;
  v_used  int;
  v_id    uuid;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner}') then
    raise exception 'Only the owner can invite staff' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'Enter a valid email address' using errcode = 'NB400';
  end if;
  if p_role = 'owner' then
    raise exception 'Choose manager, cashier or inventory manager' using errcode = 'NB400';
  end if;
  if p_token_hash is null or length(p_token_hash) <> 64 then
    raise exception 'Invalid invitation' using errcode = 'NB400';
  end if;
  if exists (
    select 1 from business_members m join profiles pr on pr.id = m.user_id
    where m.business_id = p_business and m.status = 'active' and lower(pr.email) = v_email
  ) then
    raise exception 'This person is already on your team' using errcode = 'NB400';
  end if;

  update staff_invitations set revoked_at = now()
   where business_id = p_business and email = v_email and accepted_at is null and revoked_at is null;

  select max_staff into v_max from app.business_plan(p_business);
  select (select count(*) from business_members where business_id = p_business and status = 'active')
       + (select count(*) from staff_invitations
           where business_id = p_business and accepted_at is null and revoked_at is null and expires_at > now())
    into v_used;
  if v_max is not null and v_used >= v_max then
    raise exception 'Your plan allows % staff accounts. Upgrade to add more.', v_max using errcode = 'NB402';
  end if;

  insert into staff_invitations (business_id, email, role, token_hash, invited_by, expires_at)
  values (p_business, v_email, p_role, p_token_hash, v_user, now() + interval '7 days')
  returning id into v_id;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, v_user, 'staff.invited', 'staff_invitation', v_id,
          jsonb_build_object('email', v_email, 'role', p_role));
  return v_id;
end;
$$;

create function app.revoke_staff_invitation(p_business uuid, p_invitation uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_email text;
begin
  if app.current_user_id() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner}') then
    raise exception 'Only the owner can cancel invitations' using errcode = '42501';
  end if;
  update staff_invitations set revoked_at = now()
   where id = p_invitation and business_id = p_business and accepted_at is null and revoked_at is null
  returning email into v_email;
  if v_email is null then
    raise exception 'Invitation not found' using errcode = 'NB404';
  end if;
  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, app.current_user_id(), 'staff.invitation_cancelled', 'staff_invitation', p_invitation,
          jsonb_build_object('email', v_email));
end;
$$;

-- ---------------------------------------------------------------------------
-- Accept an invitation as the signed-in user. Returns the business slug.
-- ---------------------------------------------------------------------------
create function app.accept_staff_invitation(p_token_hash text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user   uuid := app.current_user_id();
  v_inv    staff_invitations%rowtype;
  v_email  text;
  v_max    int;
  v_active int;
  v_slug   text;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  select * into v_inv from staff_invitations where token_hash = p_token_hash for update;
  if not found then
    raise exception 'This invitation link is not valid' using errcode = 'NB404';
  end if;
  if v_inv.revoked_at is not null then
    raise exception 'This invitation was cancelled. Ask for a new one.' using errcode = 'NB400';
  end if;
  if v_inv.accepted_at is not null then
    raise exception 'This invitation has already been used' using errcode = 'NB400';
  end if;
  if v_inv.expires_at <= now() then
    raise exception 'This invitation has expired. Ask for a new one.' using errcode = 'NB400';
  end if;

  select lower(email) into v_email from neon_auth."user" where id = v_user;
  if v_email is distinct from v_inv.email then
    raise exception 'This invitation was sent to a different email address. Sign in with the email it was sent to.'
      using errcode = 'NB400';
  end if;

  if exists (select 1 from business_members where business_id = v_inv.business_id and user_id = v_user and status = 'active') then
    raise exception 'You are already on this team' using errcode = 'NB400';
  end if;

  select max_staff into v_max
    from plans p join subscriptions s on s.plan_code = p.code where s.business_id = v_inv.business_id;
  select count(*) into v_active from business_members where business_id = v_inv.business_id and status = 'active';
  if v_max is not null and v_active >= v_max then
    raise exception 'This business has reached its staff limit. Ask the owner to upgrade.' using errcode = 'NB402';
  end if;

  insert into business_members (business_id, user_id, role, status, invited_by)
  values (v_inv.business_id, v_user, v_inv.role, 'active', v_inv.invited_by)
  on conflict (business_id, user_id)
  do update set role = excluded.role, status = 'active', invited_by = excluded.invited_by, updated_at = now();

  update staff_invitations set accepted_at = now() where id = v_inv.id;

  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (v_inv.business_id, v_user, 'staff.joined', 'business_member', v_user,
          jsonb_build_object('email', v_inv.email, 'role', v_inv.role));

  select slug into v_slug from businesses where id = v_inv.business_id;
  return v_slug;
end;
$$;

-- ---------------------------------------------------------------------------
-- Change a team member's role, or switch their access off and on.
-- ---------------------------------------------------------------------------
create function app.change_member_role(p_business uuid, p_member uuid, p_role member_role) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_member business_members%rowtype;
begin
  if app.current_user_id() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner}') then
    raise exception 'Only the owner can change roles' using errcode = '42501';
  end if;
  if p_role = 'owner' then
    raise exception 'Choose manager, cashier or inventory manager' using errcode = 'NB400';
  end if;
  select * into v_member from business_members where id = p_member and business_id = p_business for update;
  if not found then
    raise exception 'Team member not found' using errcode = 'NB404';
  end if;
  if v_member.role = 'owner' then
    raise exception 'The owner''s role cannot be changed' using errcode = 'NB400';
  end if;

  update business_members set role = p_role, updated_at = now() where id = p_member;
  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, before_data, after_data)
  values (p_business, app.current_user_id(), 'staff.role_changed', 'business_member', v_member.user_id,
          jsonb_build_object('role', v_member.role), jsonb_build_object('role', p_role));
end;
$$;

create function app.set_member_active(p_business uuid, p_member uuid, p_active boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_member business_members%rowtype;
  v_max    int;
  v_active int;
begin
  if app.current_user_id() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not app.has_role(p_business, '{owner}') then
    raise exception 'Only the owner can change team access' using errcode = '42501';
  end if;
  select * into v_member from business_members where id = p_member and business_id = p_business for update;
  if not found then
    raise exception 'Team member not found' using errcode = 'NB404';
  end if;
  if v_member.role = 'owner' then
    raise exception 'The owner cannot be switched off' using errcode = 'NB400';
  end if;

  if p_active and v_member.status <> 'active' then
    select max_staff into v_max
      from plans p join subscriptions s on s.plan_code = p.code where s.business_id = p_business;
    select count(*) into v_active from business_members where business_id = p_business and status = 'active';
    if v_max is not null and v_active >= v_max then
      raise exception 'Your plan allows % staff accounts. Upgrade to add more.', v_max using errcode = 'NB402';
    end if;
  end if;

  update business_members
     set status = case when p_active then 'active' else 'deactivated' end::member_status, updated_at = now()
   where id = p_member;
  insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, after_data)
  values (p_business, app.current_user_id(),
          case when p_active then 'staff.reactivated' else 'staff.deactivated' end,
          'business_member', v_member.user_id, jsonb_build_object('role', v_member.role));
end;
$$;

revoke all on function app.create_staff_invitation(uuid, text, member_role, text) from public;
revoke all on function app.revoke_staff_invitation(uuid, uuid) from public;
revoke all on function app.accept_staff_invitation(text) from public;
revoke all on function app.change_member_role(uuid, uuid, member_role) from public;
revoke all on function app.set_member_active(uuid, uuid, boolean) from public;
grant execute on function app.create_staff_invitation(uuid, text, member_role, text) to naijabiz_app;
grant execute on function app.revoke_staff_invitation(uuid, uuid) to naijabiz_app;
grant execute on function app.accept_staff_invitation(text) to naijabiz_app;
grant execute on function app.change_member_role(uuid, uuid, member_role) to naijabiz_app;
grant execute on function app.set_member_active(uuid, uuid, boolean) to naijabiz_app;
