begin;

insert into public.permissions (code, name, category, description, sort_order)
values
  ('settings.view', '查看系統選項', '系統設定', '可查看系統共用選項與分類', 92),
  ('settings.manage', '管理系統選項', '系統設定', '可新增、編輯、停用系統共用選項', 93)
on conflict (code) do update
set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  sort_order = excluded.sort_order;

create table if not exists public.system_options (
  id uuid primary key default gen_random_uuid(),
  option_group text not null,
  code text not null,
  label text not null,
  color text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_system boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,

  constraint system_options_group_not_blank check (length(btrim(option_group)) > 0),
  constraint system_options_code_not_blank check (length(btrim(code)) > 0),
  constraint system_options_label_not_blank check (length(btrim(label)) > 0),
  constraint system_options_metadata_is_object check (jsonb_typeof(metadata) = 'object'),
  constraint system_options_unique_code unique (option_group, code)
);

do $$
begin
  if not exists (
    select 1
    from pg_trigger
    where tgname = 'system_options_set_updated_at'
  ) then
    create trigger system_options_set_updated_at
    before update on public.system_options
    for each row execute function public.set_updated_at();
  end if;
end $$;

create index if not exists system_options_group_sort_idx
  on public.system_options (option_group, sort_order, label)
  where is_active = true;

alter table public.system_options enable row level security;

drop policy if exists "authenticated users can read active system options" on public.system_options;
create policy "authenticated users can read active system options"
on public.system_options for select to authenticated
using (is_active = true or public.has_permission('settings.manage'));

drop policy if exists "authorized users can create system options" on public.system_options;
create policy "authorized users can create system options"
on public.system_options for insert to authenticated
with check (
  public.has_permission('settings.manage')
  and created_by = (select auth.uid())
);

drop policy if exists "authorized users can update system options" on public.system_options;
create policy "authorized users can update system options"
on public.system_options for update to authenticated
using (public.has_permission('settings.manage'))
with check (public.has_permission('settings.manage'));

grant select, insert, update on public.system_options to authenticated;

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles as roles
join public.permissions as permissions
  on permissions.code in ('settings.view', 'settings.manage')
where roles.code in ('super_admin', 'admin')
on conflict do nothing;

insert into public.system_options (option_group, code, label, color, sort_order, is_system)
values
  ('sample_category', 'tea_leaf', '茶葉', 'green', 10, true),
  ('sample_category', 'tea_bag', '茶包', 'brown', 20, true),
  ('sample_category', 'flavored_tea', '調味茶', 'pink', 30, true),
  ('sample_category', 'special_oem', '特殊OEM/其他', 'purple', 40, true),
  ('sample_category', 'other', '其他', 'slate', 90, true),

  ('task_type', 'send_sample', '寄樣品', 'green', 10, true),
  ('task_type', 'reply_quote', '回覆報價', 'amber', 20, true),
  ('task_type', 'visit', '安排拜訪', 'brown', 30, true),
  ('task_type', 'follow_feedback', '追蹤試喝回饋', 'pink', 40, true),
  ('task_type', 'complete_customer_data', '補齊客戶資料', 'purple', 50, true),
  ('task_type', 'other', '其他', 'slate', 900, true),

  ('customer_type', 'breakfast', '早餐店', null, 10, true),
  ('customer_type', 'drink_shop', '飲料店', null, 20, true),
  ('customer_type', 'cafe', '咖啡廳', null, 30, true),
  ('customer_type', 'restaurant', '餐廳', null, 40, true),
  ('customer_type', 'hotel', '飯店', null, 50, true),
  ('customer_type', 'food_factory', '食品工廠', null, 60, true),
  ('customer_type', 'food_material', '食品原料商', null, 70, true),
  ('customer_type', 'dealer', '經銷商', null, 80, true),
  ('customer_type', 'baking_material', '烘焙原料商', null, 90, true),
  ('customer_type', 'warehouse', '倉庫', null, 100, true),
  ('customer_type', 'dry_goods', '南北貨', null, 110, true),
  ('customer_type', 'trader', '貿易商', null, 120, true),
  ('customer_type', 'other', '其他', null, 900, true)
on conflict (option_group, code) do update
set
  label = excluded.label,
  color = excluded.color,
  sort_order = excluded.sort_order,
  is_system = excluded.is_system;

comment on table public.system_options is
  'Dynamic labels, statuses, categories, and selectable buttons used by business modules.';

commit;
