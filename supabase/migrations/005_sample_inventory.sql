begin;

create table public.sample_inventory (
  id uuid primary key default gen_random_uuid(),
  sample_name text not null,
  category text not null,
  quantity integer not null default 0,
  unit text not null default '包',
  storage_location text,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  version integer not null default 1,
  is_deleted boolean not null default false,

  constraint sample_inventory_name_not_blank check (length(btrim(sample_name)) > 0),
  constraint sample_inventory_category_not_blank check (length(btrim(category)) > 0),
  constraint sample_inventory_quantity_nonnegative check (quantity >= 0),
  constraint sample_inventory_unit_not_blank check (length(btrim(unit)) > 0),
  constraint sample_inventory_version_positive check (version > 0)
);

create trigger sample_inventory_set_updated_at
before update on public.sample_inventory
for each row execute function public.set_updated_at();

create index sample_inventory_active_category_idx
  on public.sample_inventory (category, sample_name)
  where is_deleted = false;

create index sample_inventory_active_updated_idx
  on public.sample_inventory (updated_at desc)
  where is_deleted = false;

alter table public.sample_inventory enable row level security;

create policy "authorized users can read sample inventory"
on public.sample_inventory for select to authenticated
using (public.has_permission('inventory.view'));

create policy "authorized users can create sample inventory"
on public.sample_inventory for insert to authenticated
with check (
  public.has_permission('inventory.manage')
  and created_by = (select auth.uid())
);

create policy "authorized users can update sample inventory"
on public.sample_inventory for update to authenticated
using (public.has_permission('inventory.manage'))
with check (public.has_permission('inventory.manage'));

grant select, insert, update on public.sample_inventory to authenticated;

comment on table public.sample_inventory is
  'Sample inventory master used to track available tea samples and storage locations.';

commit;
