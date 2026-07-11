begin;

-- Reusable authorization helper for business-table RLS policies.
create or replace function public.has_permission(required_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as memberships
    join public.role_permissions as grants
      on grants.role_id = memberships.role_id
    join public.permissions as permissions
      on permissions.id = grants.permission_id
    where memberships.user_id = (select auth.uid())
      and permissions.code = required_permission
  );
$$;

revoke all on function public.has_permission(text) from public;
grant execute on function public.has_permission(text) to authenticated;

create sequence public.customer_record_no_seq;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  record_no text not null unique default (
    'CUS-' || to_char(now(), 'YYYYMMDD') || '-' ||
    lpad(nextval('public.customer_record_no_seq')::text, 6, '0')
  ),
  name text not null,
  region text not null,
  contact_name text not null,
  phone text not null,
  sample_requests text[] not null default array[]::text[],
  primary_photo_path text,
  notes text,

  address text,
  email text,
  website text,
  customer_type text,
  customer_source text,
  assigned_sales text,

  development_status text not null default '新名單',
  customer_grade text not null default 'C',
  next_follow_up_date date,
  completion_status text not null default '待補資料',

  tea_suppliers text[] not null default array[]::text[],
  tea_products text[] not null default array[]::text[],
  monthly_usage text,

  has_oem boolean not null default false,
  oem_factory_name text,
  has_delivery boolean not null default false,
  delivery_vehicle_count integer,
  is_chain boolean not null default false,
  branch_count integer,
  chain_regions text,
  operation_mode text,

  customer_pain_points text,
  long_term_strategy text,

  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  version integer not null default 1,
  is_deleted boolean not null default false,

  constraint customers_name_not_blank check (length(btrim(name)) > 0),
  constraint customers_region_not_blank check (length(btrim(region)) > 0),
  constraint customers_contact_not_blank check (length(btrim(contact_name)) > 0),
  constraint customers_phone_not_blank check (length(btrim(phone)) > 0),
  constraint customers_samples_required check (cardinality(sample_requests) > 0),
  constraint customers_development_status_check check (
    development_status in ('新名單', '已建立聯絡', '寄樣試用中', '報價談判中', '已成交', '結單', '停止追蹤')
  ),
  constraint customers_grade_check check (customer_grade in ('A', 'B', 'C')),
  constraint customers_completion_status_check check (completion_status in ('待補資料', '資料完整')),
  constraint customers_operation_mode_check check (
    operation_mode is null or operation_mode in ('直營', '加盟', '合作', '混合')
  ),
  constraint customers_delivery_count_check check (delivery_vehicle_count is null or delivery_vehicle_count >= 0),
  constraint customers_branch_count_check check (branch_count is null or branch_count >= 1),
  constraint customers_version_positive check (version > 0)
);

create trigger customers_set_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

create index customers_active_updated_idx
  on public.customers (updated_at desc)
  where is_deleted = false;

create index customers_active_status_idx
  on public.customers (development_status, updated_at desc)
  where is_deleted = false;

create index customers_active_region_idx
  on public.customers (region, name)
  where is_deleted = false;

create index customers_created_by_idx on public.customers (created_by, created_at desc);
create index customers_sample_requests_gin_idx on public.customers using gin (sample_requests);

alter table public.customers enable row level security;

create policy "authorized users can read customers"
on public.customers for select to authenticated
using (public.has_permission('records.view'));

create policy "authorized users can create customers"
on public.customers for insert to authenticated
with check (
  public.has_permission('records.create')
  and created_by = (select auth.uid())
);

create policy "authorized users can update customers"
on public.customers for update to authenticated
using (public.has_permission('records.edit'))
with check (public.has_permission('records.edit'));

create policy "authorized users can delete customers"
on public.customers for delete to authenticated
using (public.has_permission('records.delete'));

grant select, insert, update, delete on public.customers to authenticated;
grant usage, select on sequence public.customer_record_no_seq to authenticated;

comment on table public.customers is
  'Shared customer/vendor master used by both quick entry and back-office editing.';

commit;
