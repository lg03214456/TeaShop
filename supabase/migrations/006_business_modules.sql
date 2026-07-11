begin;

-- Dynamic option registry. This allows future screens to manage labels,
-- statuses, categories, and selectable buttons without changing application code
-- for every small wording adjustment.
insert into public.permissions (code, name, category, description, sort_order)
values
  ('settings.view', '查看系統選項', '系統設定', '查看系統可調整選項與分類', 90),
  ('settings.manage', '管理系統選項', '系統設定', '新增、調整或停用系統選項', 91)
on conflict (code) do nothing;

create table public.system_options (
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

create trigger system_options_set_updated_at
before update on public.system_options
for each row execute function public.set_updated_at();

create index system_options_group_sort_idx
  on public.system_options (option_group, sort_order, label)
  where is_active = true;

alter table public.system_options enable row level security;

create policy "authenticated users can read active system options"
on public.system_options for select to authenticated
using (is_active = true or public.has_permission('settings.manage'));

create policy "authorized users can create system options"
on public.system_options for insert to authenticated
with check (
  public.has_permission('settings.manage')
  and created_by = (select auth.uid())
);

create policy "authorized users can update system options"
on public.system_options for update to authenticated
using (public.has_permission('settings.manage'))
with check (public.has_permission('settings.manage'));

grant select, insert, update on public.system_options to authenticated;

-- Default dynamic options. These are seeds only; future management screens can
-- activate, rename, sort, or add options.
insert into public.system_options (option_group, code, label, color, sort_order, is_system)
values
  ('sample_category', 'tea_leaf', '茶葉', 'green', 10, true),
  ('sample_category', 'tea_bag', '茶包', 'brown', 20, true),
  ('sample_category', 'flavored_tea', '調味茶', 'pink', 30, true),
  ('sample_category', 'special_oem', '特殊OEM/其他', 'purple', 40, true),
  ('sample_category', 'other', '其他', 'slate', 90, true),

  ('sample_status', 'pending_prepare', '待準備', 'amber', 10, true),
  ('sample_status', 'sent', '已寄出', 'sky', 20, true),
  ('sample_status', 'received', '已收到', 'emerald', 30, true),
  ('sample_status', 'waiting_reply', '待回覆', 'orange', 40, true),
  ('sample_status', 'completed', '完成', 'green', 50, true),

  ('quote_status', 'waiting_reply', '待回覆', 'amber', 10, true),
  ('quote_status', 'negotiating', '議價中', 'orange', 20, true),
  ('quote_status', 'won', '已成交', 'emerald', 30, true),
  ('quote_status', 'lost', '未成交', 'slate', 40, true),

  ('task_status', 'todo', '待處理', 'amber', 10, true),
  ('task_status', 'in_progress', '進行中', 'sky', 20, true),
  ('task_status', 'done', '已完成', 'emerald', 30, true),
  ('task_status', 'postponed', '延後', 'slate', 40, true),

  ('task_type', 'send_sample', '寄樣品', 'emerald', 10, true),
  ('task_type', 'reply_quote', '回覆報價', 'sky', 20, true),
  ('task_type', 'visit', '安排拜訪', 'amber', 30, true),
  ('task_type', 'follow_feedback', '追蹤試喝回饋', 'orange', 40, true),
  ('task_type', 'complete_customer_data', '補齊客戶資料', 'violet', 50, true),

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
  ('customer_type', 'other', '其他', null, 900, true),

  ('development_status', 'new_lead', '新名單', 'sky', 10, true),
  ('development_status', 'contacted', '已建立聯絡', 'violet', 20, true),
  ('development_status', 'sampling', '寄樣試用中', 'amber', 30, true),
  ('development_status', 'quoting', '報價談判中', 'orange', 40, true),
  ('development_status', 'won', '已成交', 'emerald', 50, true),
  ('development_status', 'closed', '結單', 'slate', 60, true),
  ('development_status', 'stopped', '停止追蹤', 'rose', 70, true)
on conflict (option_group, code) do update set
  label = excluded.label,
  color = excluded.color,
  sort_order = excluded.sort_order,
  is_system = excluded.is_system;

-- Sample delivery records. Customer sample_requests remains the quick-entry
-- demand summary; this table records actual sending and follow-up history.
create table public.sample_records (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  sample_requests text[] not null default array[]::text[],
  sent_at date,
  sent_by uuid references auth.users (id) on delete set null,
  sent_by_name text,
  status text not null default '待準備',
  customer_feedback text,
  next_follow_up_date date,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  version integer not null default 1,
  is_deleted boolean not null default false,

  constraint sample_records_samples_required check (cardinality(sample_requests) > 0),
  constraint sample_records_status_not_blank check (length(btrim(status)) > 0),
  constraint sample_records_metadata_is_object check (jsonb_typeof(metadata) = 'object'),
  constraint sample_records_version_positive check (version > 0)
);

create trigger sample_records_set_updated_at
before update on public.sample_records
for each row execute function public.set_updated_at();

create index sample_records_customer_created_idx
  on public.sample_records (customer_id, created_at desc)
  where is_deleted = false;

create index sample_records_status_follow_idx
  on public.sample_records (status, next_follow_up_date)
  where is_deleted = false;

create index sample_records_samples_gin_idx
  on public.sample_records using gin (sample_requests);

alter table public.sample_records enable row level security;

create policy "authorized users can read sample records"
on public.sample_records for select to authenticated
using (public.has_permission('samples.view'));

create policy "authorized users can create sample records"
on public.sample_records for insert to authenticated
with check (
  public.has_permission('samples.manage')
  and created_by = (select auth.uid())
);

create policy "authorized users can update sample records"
on public.sample_records for update to authenticated
using (public.has_permission('samples.manage'))
with check (public.has_permission('samples.manage'));

grant select, insert, update on public.sample_records to authenticated;

-- Quotations: one quotation belongs to one customer and contains many line
-- items. File bytes should live in Supabase Storage; quotation_attachment_path
-- stores the file pointer.
create sequence public.quotation_number_seq;

create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  quotation_no text not null unique default (
    'QT-' || to_char(now(), 'YYYYMMDD') || '-' ||
    lpad(nextval('public.quotation_number_seq')::text, 6, '0')
  ),
  quote_date date not null default current_date,
  status text not null default '待回覆',
  quotation_attachment_path text,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  version integer not null default 1,
  is_deleted boolean not null default false,

  constraint quotations_status_not_blank check (length(btrim(status)) > 0),
  constraint quotations_metadata_is_object check (jsonb_typeof(metadata) = 'object'),
  constraint quotations_version_positive check (version > 0)
);

create table public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations (id) on delete cascade,
  product_image_path text,
  product_name text not null,
  specification text,
  unit text not null default '包',
  quantity numeric(12, 2) not null default 1,
  unit_price numeric(12, 2) not null default 0,
  subtotal numeric(14, 2) generated always as (quantity * unit_price) stored,
  sort_order integer not null default 0,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1,
  is_deleted boolean not null default false,

  constraint quotation_items_product_name_not_blank check (length(btrim(product_name)) > 0),
  constraint quotation_items_unit_not_blank check (length(btrim(unit)) > 0),
  constraint quotation_items_quantity_positive check (quantity > 0),
  constraint quotation_items_unit_price_nonnegative check (unit_price >= 0),
  constraint quotation_items_metadata_is_object check (jsonb_typeof(metadata) = 'object'),
  constraint quotation_items_version_positive check (version > 0)
);

create trigger quotations_set_updated_at
before update on public.quotations
for each row execute function public.set_updated_at();

create trigger quotation_items_set_updated_at
before update on public.quotation_items
for each row execute function public.set_updated_at();

create index quotations_customer_date_idx
  on public.quotations (customer_id, quote_date desc)
  where is_deleted = false;

create index quotations_status_date_idx
  on public.quotations (status, quote_date desc)
  where is_deleted = false;

create index quotation_items_quotation_sort_idx
  on public.quotation_items (quotation_id, sort_order, created_at)
  where is_deleted = false;

create or replace view public.quotation_totals
with (security_invoker = true) as
select
  quotations.id as quotation_id,
  coalesce(sum(quotation_items.subtotal) filter (where quotation_items.is_deleted = false), 0)::numeric(14, 2) as total_amount
from public.quotations
left join public.quotation_items
  on quotation_items.quotation_id = quotations.id
group by quotations.id;

alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;

create policy "authorized users can read quotations"
on public.quotations for select to authenticated
using (public.has_permission('quotes.view'));

create policy "authorized users can create quotations"
on public.quotations for insert to authenticated
with check (
  public.has_permission('quotes.manage')
  and created_by = (select auth.uid())
);

create policy "authorized users can update quotations"
on public.quotations for update to authenticated
using (public.has_permission('quotes.manage'))
with check (public.has_permission('quotes.manage'));

create policy "authorized users can read quotation items"
on public.quotation_items for select to authenticated
using (
  public.has_permission('quotes.view')
  and exists (
    select 1
    from public.quotations
    where quotations.id = quotation_items.quotation_id
      and quotations.is_deleted = false
  )
);

create policy "authorized users can create quotation items"
on public.quotation_items for insert to authenticated
with check (
  public.has_permission('quotes.manage')
  and exists (
    select 1
    from public.quotations
    where quotations.id = quotation_items.quotation_id
      and quotations.is_deleted = false
  )
);

create policy "authorized users can update quotation items"
on public.quotation_items for update to authenticated
using (public.has_permission('quotes.manage'))
with check (public.has_permission('quotes.manage'));

grant select, insert, update on public.quotations to authenticated;
grant select, insert, update on public.quotation_items to authenticated;
grant select on public.quotation_totals to authenticated;
grant usage, select on sequence public.quotation_number_seq to authenticated;

-- Customer tasks for follow-up work. Tasks are intentionally independent from
-- quotations and samples, but can link back through metadata if needed later.
create table public.customer_tasks (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  task_type text not null,
  title text not null,
  start_date date,
  due_date date,
  status text not null default '待處理',
  note text,
  assigned_to uuid references auth.users (id) on delete set null,
  assigned_to_name text,
  completed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  version integer not null default 1,
  is_deleted boolean not null default false,

  constraint customer_tasks_type_not_blank check (length(btrim(task_type)) > 0),
  constraint customer_tasks_title_not_blank check (length(btrim(title)) > 0),
  constraint customer_tasks_status_not_blank check (length(btrim(status)) > 0),
  constraint customer_tasks_due_after_start check (due_date is null or start_date is null or due_date >= start_date),
  constraint customer_tasks_metadata_is_object check (jsonb_typeof(metadata) = 'object'),
  constraint customer_tasks_version_positive check (version > 0)
);

create trigger customer_tasks_set_updated_at
before update on public.customer_tasks
for each row execute function public.set_updated_at();

create index customer_tasks_customer_due_idx
  on public.customer_tasks (customer_id, due_date)
  where is_deleted = false;

create index customer_tasks_status_due_idx
  on public.customer_tasks (status, due_date)
  where is_deleted = false;

create index customer_tasks_assignee_due_idx
  on public.customer_tasks (assigned_to, due_date)
  where is_deleted = false;

alter table public.customer_tasks enable row level security;

create policy "authorized users can read customer tasks"
on public.customer_tasks for select to authenticated
using (public.has_permission('tasks.view'));

create policy "authorized users can create customer tasks"
on public.customer_tasks for insert to authenticated
with check (
  public.has_permission('tasks.manage')
  and created_by = (select auth.uid())
);

create policy "authorized users can update customer tasks"
on public.customer_tasks for update to authenticated
using (public.has_permission('tasks.manage'))
with check (public.has_permission('tasks.manage'));

grant select, insert, update on public.customer_tasks to authenticated;

comment on table public.system_options is
  'Dynamic labels, statuses, categories, and button options used by business modules.';
comment on table public.sample_records is
  'Actual sample delivery and follow-up history for customers.';
comment on table public.quotations is
  'Quotation headers for customer pricing discussions.';
comment on table public.quotation_items is
  'Line items belonging to a quotation; subtotal is quantity multiplied by unit price.';
comment on table public.customer_tasks is
  'Follow-up tasks linked to customers.';

commit;
