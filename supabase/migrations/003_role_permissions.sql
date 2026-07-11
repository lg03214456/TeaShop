begin;

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint permissions_code_format check (code ~ '^[a-z][a-z0-9_.]*$'),
  constraint permissions_name_not_blank check (length(btrim(name)) > 0)
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null,
  primary key (role_id, permission_id)
);

create index role_permissions_permission_idx
  on public.role_permissions (permission_id, role_id);

create trigger permissions_set_updated_at
before update on public.permissions
for each row execute function public.set_updated_at();

insert into public.permissions (code, name, category, description, sort_order)
values
  ('dashboard.view', '查看儀表板', '儀表板', '查看統計數據及圖表', 10),
  ('records.view', '查看廠家資料', '廠家管理', '查看廠家列表與詳細資料', 20),
  ('records.create', '新增廠家資料', '廠家管理', '建立快速或完整廠家資料', 21),
  ('records.edit', '編輯廠家資料', '廠家管理', '修改廠家及商業資訊', 22),
  ('records.delete', '刪除廠家資料', '廠家管理', '刪除或封存廠家資料', 23),
  ('samples.view', '查看樣品紀錄', '樣品管理', '查看樣品需求與送樣紀錄', 30),
  ('samples.manage', '管理樣品紀錄', '樣品管理', '新增及修改送樣紀錄', 31),
  ('inventory.view', '查看樣品庫存', '樣品庫存', '查看樣品現有庫存', 40),
  ('inventory.manage', '管理樣品庫存', '樣品庫存', '新增及調整樣品庫存', 41),
  ('quotes.view', '查看報價單', '報價管理', '查看廠家報價單', 50),
  ('quotes.manage', '管理報價單', '報價管理', '新增及修改報價單', 51),
  ('tasks.view', '查看任務', '任務管理', '查看客戶任務', 60),
  ('tasks.manage', '管理任務', '任務管理', '新增及修改任務', 61),
  ('attachments.upload', '上傳附件', '附件', '上傳名片、照片與其他附件', 70),
  ('attachments.delete', '刪除附件', '附件', '刪除已上傳附件', 71),
  ('exports.execute', '匯出資料', '匯出', '匯出廠家與報價資料', 80),
  ('users.manage', '管理使用者', '系統管理', '新增帳號及指定角色', 90),
  ('roles.manage', '管理角色權限', '系統管理', '設定各角色的操作權限', 91);

-- Seed the current business rules. Super Admin always receives every permission.
insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles as roles
cross join public.permissions as permissions
where
  roles.code = 'super_admin'
  or (
    roles.code = 'admin'
    and permissions.code not in ('users.manage', 'roles.manage')
  )
  or (
    roles.code = 'project_manager'
    and permissions.code in (
      'dashboard.view', 'records.view', 'records.create', 'records.edit',
      'samples.view', 'samples.manage', 'inventory.view', 'inventory.manage',
      'quotes.view', 'quotes.manage', 'tasks.view', 'tasks.manage',
      'attachments.upload', 'exports.execute'
    )
  )
  or (
    roles.code = 'sales'
    and permissions.code in (
      'records.view', 'records.create', 'records.edit',
      'samples.view', 'samples.manage', 'inventory.view',
      'quotes.view', 'quotes.manage', 'tasks.view', 'tasks.manage',
      'attachments.upload'
    )
  )
  or (
    roles.code = 'assistant'
    and permissions.code in (
      'records.view', 'records.create', 'records.edit',
      'samples.view', 'samples.manage', 'inventory.view', 'inventory.manage',
      'quotes.view', 'quotes.manage', 'tasks.view',
      'attachments.upload'
    )
  )
  or (
    roles.code = 'owner'
    and permissions.code in (
      'dashboard.view', 'records.view', 'samples.view', 'inventory.view',
      'quotes.view', 'tasks.view', 'exports.execute'
    )
  );

alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;

create policy "authenticated users can read permissions"
on public.permissions for select to authenticated using (true);

create policy "authenticated users can read role permissions"
on public.role_permissions for select to authenticated using (true);

grant select on public.permissions to authenticated;
grant select on public.role_permissions to authenticated;

-- Atomic role-permission replacement. The database independently verifies that
-- the caller is a Super Admin; hiding the UI is not the security boundary.
create or replace function public.replace_role_permissions(
  target_role_code text,
  new_permission_codes text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role_id uuid;
begin
  if not exists (
    select 1
    from public.user_roles as memberships
    join public.roles as roles on roles.id = memberships.role_id
    where memberships.user_id = (select auth.uid())
      and roles.code = 'super_admin'
  ) then
    raise exception 'Only Super Admin can manage role permissions';
  end if;

  if target_role_code = 'super_admin' then
    raise exception 'Super Admin permissions are protected';
  end if;

  select id into target_role_id
  from public.roles
  where code = target_role_code;

  if target_role_id is null then
    raise exception 'Role not found';
  end if;

  delete from public.role_permissions
  where role_id = target_role_id;

  insert into public.role_permissions (role_id, permission_id, granted_by)
  select target_role_id, permissions.id, (select auth.uid())
  from public.permissions as permissions
  where permissions.code = any(coalesce(new_permission_codes, array[]::text[]));
end;
$$;

revoke all on function public.replace_role_permissions(text, text[]) from public;
grant execute on function public.replace_role_permissions(text, text[]) to authenticated;

-- Any future permission is automatically granted to Super Admin.
create or replace function public.grant_new_permission_to_super_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.role_permissions (role_id, permission_id)
  select roles.id, new.id
  from public.roles as roles
  where roles.code = 'super_admin'
  on conflict do nothing;
  return new;
end;
$$;

create trigger grant_new_permission_to_super_admin
after insert on public.permissions
for each row execute function public.grant_new_permission_to_super_admin();

commit;
