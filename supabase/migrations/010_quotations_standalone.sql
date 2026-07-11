begin;

create sequence if not exists public.quotation_number_seq;

create table if not exists public.quotations (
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

create table if not exists public.quotation_items (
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

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'quotations_set_updated_at') then
    create trigger quotations_set_updated_at
    before update on public.quotations
    for each row execute function public.set_updated_at();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'quotation_items_set_updated_at') then
    create trigger quotation_items_set_updated_at
    before update on public.quotation_items
    for each row execute function public.set_updated_at();
  end if;
end $$;

create index if not exists quotations_customer_date_idx
  on public.quotations (customer_id, quote_date desc)
  where is_deleted = false;

create index if not exists quotations_status_date_idx
  on public.quotations (status, quote_date desc)
  where is_deleted = false;

create index if not exists quotation_items_quotation_sort_idx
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

drop policy if exists "authorized users can read quotations" on public.quotations;
create policy "authorized users can read quotations"
on public.quotations for select to authenticated
using (public.has_permission('quotes.view'));

drop policy if exists "authorized users can create quotations" on public.quotations;
create policy "authorized users can create quotations"
on public.quotations for insert to authenticated
with check (
  public.has_permission('quotes.manage')
  and created_by = (select auth.uid())
);

drop policy if exists "authorized users can update quotations" on public.quotations;
create policy "authorized users can update quotations"
on public.quotations for update to authenticated
using (public.has_permission('quotes.manage'))
with check (public.has_permission('quotes.manage'));

drop policy if exists "authorized users can read quotation items" on public.quotation_items;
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

drop policy if exists "authorized users can create quotation items" on public.quotation_items;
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

drop policy if exists "authorized users can update quotation items" on public.quotation_items;
create policy "authorized users can update quotation items"
on public.quotation_items for update to authenticated
using (public.has_permission('quotes.manage'))
with check (public.has_permission('quotes.manage'));

grant select, insert, update on public.quotations to authenticated;
grant select, insert, update on public.quotation_items to authenticated;
grant select on public.quotation_totals to authenticated;
grant usage, select on sequence public.quotation_number_seq to authenticated;

comment on table public.quotations is
  'Quotation headers for customer pricing discussions; does not affect sample inventory.';
comment on table public.quotation_items is
  'Quotation line items; independent from sample inventory and shipment inventory.';

commit;
