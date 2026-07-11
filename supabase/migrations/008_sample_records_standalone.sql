begin;

create table if not exists public.sample_records (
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

do $$
begin
  if not exists (
    select 1
    from pg_trigger
    where tgname = 'sample_records_set_updated_at'
  ) then
    create trigger sample_records_set_updated_at
    before update on public.sample_records
    for each row execute function public.set_updated_at();
  end if;
end $$;

create index if not exists sample_records_customer_created_idx
  on public.sample_records (customer_id, created_at desc)
  where is_deleted = false;

create index if not exists sample_records_status_follow_idx
  on public.sample_records (status, next_follow_up_date)
  where is_deleted = false;

create index if not exists sample_records_samples_gin_idx
  on public.sample_records using gin (sample_requests);

alter table public.sample_records enable row level security;

drop policy if exists "authorized users can read sample records" on public.sample_records;
create policy "authorized users can read sample records"
on public.sample_records for select to authenticated
using (public.has_permission('samples.view'));

drop policy if exists "authorized users can create sample records" on public.sample_records;
create policy "authorized users can create sample records"
on public.sample_records for insert to authenticated
with check (
  public.has_permission('samples.manage')
  and created_by = (select auth.uid())
);

drop policy if exists "authorized users can update sample records" on public.sample_records;
create policy "authorized users can update sample records"
on public.sample_records for update to authenticated
using (public.has_permission('samples.manage'))
with check (public.has_permission('samples.manage'));

grant select, insert, update on public.sample_records to authenticated;

comment on table public.sample_records is
  'Actual sample delivery and follow-up history for customers.';

commit;
