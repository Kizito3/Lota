-- Super admins and the public blog.
--
-- Platform admins are designated by user id in `platform_admins` (see `npm run make-admin`).
-- Nothing the app connects as can read or change that table directly; it can only ask
-- `app.is_platform_admin()` whether the signed-in user is on it.
--
-- Anyone may read published posts. Only a platform admin sees drafts or writes posts.
-- Public pages read published posts as the database owner with an explicit status filter;
-- the policies below govern everything that runs as a signed-in user.

create table platform_admins (
  user_id    uuid primary key references neon_auth."user"(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table platform_admins enable row level security;
revoke all on platform_admins from naijabiz_app;

create function app.is_platform_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from platform_admins where user_id = app.current_user_id());
$$;
revoke all on function app.is_platform_admin() from public;
grant execute on function app.is_platform_admin() to naijabiz_app;

create table blog_posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120),
  title        text not null check (length(trim(title)) between 1 and 160),
  excerpt      text not null check (length(trim(excerpt)) between 1 and 320),
  content_md   text not null check (length(trim(content_md)) > 0 and length(content_md) <= 100000),
  tags         text[] not null default '{}' check (cardinality(tags) <= 8),
  status       text not null default 'draft' check (status in ('draft', 'published')),
  author_id    uuid references profiles(id) on delete set null,
  author_name  text not null check (length(trim(author_name)) between 1 and 120),
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);
create unique index blog_posts_slug_idx on blog_posts (slug);
create index blog_posts_published_idx on blog_posts (published_at desc) where status = 'published';
create index blog_posts_updated_idx on blog_posts (updated_at desc);

create trigger blog_posts_updated_at before update on blog_posts
  for each row execute function app.set_updated_at();

alter table blog_posts enable row level security;
grant select, insert, update, delete on blog_posts to naijabiz_app;

create policy blog_posts_select on blog_posts for select to naijabiz_app
  using (status = 'published' or app.is_platform_admin());
create policy blog_posts_insert on blog_posts for insert to naijabiz_app
  with check (app.is_platform_admin());
create policy blog_posts_update on blog_posts for update to naijabiz_app
  using (app.is_platform_admin()) with check (app.is_platform_admin());
create policy blog_posts_delete on blog_posts for delete to naijabiz_app
  using (app.is_platform_admin());
