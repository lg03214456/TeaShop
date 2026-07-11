begin;

alter table public.sample_records
add column if not exists sample_items jsonb not null default '[]'::jsonb;

update public.sample_records
set sample_items = (
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'sampleInventoryId', null,
        'sampleName', sample_name,
        'category', null,
        'quantity', 1,
        'unit', null
      )
    ),
    '[]'::jsonb
  )
  from unnest(sample_records.sample_requests) as sample_name
)
where sample_items = '[]'::jsonb
  and cardinality(sample_requests) > 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'sample_records_items_is_array'
      and conrelid = 'public.sample_records'::regclass
  ) then
    alter table public.sample_records
    add constraint sample_records_items_is_array
    check (jsonb_typeof(sample_items) = 'array');
  end if;
end $$;

commit;
