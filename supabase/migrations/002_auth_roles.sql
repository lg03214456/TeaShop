begin;

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_system boolean not null default true,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint roles_code_format check (code ~ '^[a-z][a-z0-9_]*$'),
  constraint roles_name_not_blank check (length(btrim(name)) > 0)
);

create unique index roles_one_default_idx
  on public.roles (is_default)
  where is_default = true;

insert into public.roles (code, name, description, is_default)
values
  ('super_admin', 'Super Admin', '系統最高管理者', false),
  ('admin', '管理者', '管理所有業務資料', false),
  ('project_manager', '專案經理', '管理專案與業務進度', false),
  ('sales', '業務', '建立及維護客戶與業務資料', true),
  ('assistant', '助理', '補齊資料及維護紀錄', false),
  ('owner', '主管／老闆', '查看所有資料與儀表板', false);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,
  assigned_by uuid references auth.users (id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create index user_roles_role_id_idx on public.user_roles (role_id, user_id);

-- user_roles is the role source of truth and supports multiple roles per user.
alter table public.user_profiles drop column role;

create trigger roles_set_updated_at
before update on public.roles
for each row execute function public.set_updated_at();

-- Automatically create a profile and assign the default role to new Auth users.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_role_id uuid;
begin
  insert into public.user_profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      '未命名使用者'
    )
  )
  on conflict (id) do nothing;

  select id into default_role_id
  from public.roles
  where is_default = true
  limit 1;

  if default_role_id is not null then
    insert into public.user_roles (user_id, role_id)
    values (new.id, default_role_id)
    on conflict do nothing;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Backfill Auth users that existed before this migration.
insert into public.user_profiles (id, display_name)
select
  users.id,
  coalesce(
    nullif(users.raw_user_meta_data ->> 'display_name', ''),
    nullif(split_part(coalesce(users.email, ''), '@', 1), ''),
    '未命名使用者'
  )
from auth.users as users
on conflict (id) do nothing;

insert into public.user_roles (user_id, role_id)
select users.id, roles.id
from auth.users as users
cross join public.roles as roles
where roles.is_default = true
  and not exists (
    select 1
    from public.user_roles as existing
    where existing.user_id = users.id
  );

alter table public.roles enable row level security;
alter table public.user_roles enable row level security;

create policy "authenticated users can read roles"
on public.roles for select to authenticated using (true);

create policy "users can read their profile"
on public.user_profiles for select to authenticated
using ((select auth.uid()) = id);

create policy "users can read their role memberships"
on public.user_roles for select to authenticated
using ((select auth.uid()) = user_id);

grant select on public.roles to authenticated;
grant select on public.user_profiles to authenticated;
grant select on public.user_roles to authenticated;

comment on table public.roles is
  'Application roles. Fine-grained permissions and board access are added in later phases.';
comment on table public.user_roles is
  'Many-to-many membership between Supabase Auth users and application roles.';

commit;
