begin;

insert into public.system_options (option_group, code, label, color, sort_order, is_system)
values
  ('region', 'taipei', '台北', null, 10, true),
  ('region', 'new_taipei', '新北', null, 20, true),
  ('region', 'taoyuan', '桃園', null, 30, true),
  ('region', 'hsinchu', '新竹', null, 40, true),
  ('region', 'miaoli', '苗栗', null, 50, true),
  ('region', 'taichung', '台中', null, 60, true),
  ('region', 'changhua', '彰化', null, 70, true),
  ('region', 'nantou', '南投', null, 80, true),
  ('region', 'yunlin', '雲林', null, 90, true),
  ('region', 'chiayi', '嘉義', null, 100, true),
  ('region', 'tainan', '台南', null, 110, true),
  ('region', 'kaohsiung', '高雄', null, 120, true),
  ('region', 'pingtung', '屏東', null, 130, true),
  ('region', 'yilan', '宜蘭', null, 140, true),
  ('region', 'hualien', '花蓮', null, 150, true),
  ('region', 'taitung', '台東', null, 160, true),
  ('region', 'other', '其他', null, 900, true),

  ('sample_item', 'ceylon_300', '錫蘭300', 'green', 10, true),
  ('sample_item', 'assam_180', '阿薩姆180', 'green', 20, true),
  ('sample_item', 'assam_200', '阿薩姆200', 'green', 30, true),
  ('sample_item', 'ceylon_bag', '錫蘭', 'brown', 110, true),
  ('sample_item', 'assam_bag', '阿薩姆', 'brown', 120, true),
  ('sample_item', 'barley_vietnam', '大麥越南', 'brown', 130, true),
  ('sample_item', 'coffee_black_vietnam', '咖啡紅越南', 'brown', 140, true),
  ('sample_item', 'barley_indonesia', '大麥印尼', 'brown', 150, true),
  ('sample_item', 'classic_indonesia', '復刻印尼', 'brown', 160, true),
  ('sample_item', 'p', 'P', 'pink', 210, true),
  ('sample_item', 'l', 'L', 'pink', 220, true),
  ('sample_item', 'e', 'E', 'pink', 230, true),

  ('customer_source', 'cold_call', '陌生開發', null, 10, true),
  ('customer_source', 'exhibition', '展覽', null, 20, true),
  ('customer_source', 'referral', '介紹', null, 30, true),
  ('customer_source', 'website', '官網', null, 40, true),
  ('customer_source', 'social', '社群', null, 50, true),
  ('customer_source', 'existing_customer', '既有客戶轉介', null, 60, true),
  ('customer_source', 'other', '其他', null, 900, true),

  ('development_status', 'new_lead', '新名單', 'sky', 10, true),
  ('development_status', 'contacted', '已建立聯絡', 'purple', 20, true),
  ('development_status', 'sample_trial', '寄樣試用中', 'amber', 30, true),
  ('development_status', 'quotation', '報價談判中', 'orange', 40, true),
  ('development_status', 'won', '已成交', 'green', 50, true),
  ('development_status', 'closed', '結單', 'slate', 60, true),
  ('development_status', 'stopped', '停止追蹤', 'slate', 70, true),

  ('completion_status', 'incomplete', '資料未完整', 'amber', 10, true),
  ('completion_status', 'complete', '資料完整', 'green', 20, true),

  ('operation_mode', 'direct', '直營', null, 10, true),
  ('operation_mode', 'franchise', '加盟', null, 20, true),
  ('operation_mode', 'cooperation', '合作', null, 30, true),
  ('operation_mode', 'mixed', '混合', null, 40, true),

  ('tea_supplier', 'yu_zhan', '裕展', null, 10, true),
  ('tea_supplier', 't_family', 'T世家', null, 20, true),
  ('tea_supplier', 'jie_yang', '桔揚', null, 30, true),
  ('tea_supplier', 'dong_jue', '東爵', null, 40, true),
  ('tea_supplier', 'da_zhong_he', '大中和', null, 50, true),
  ('tea_supplier', 'ten_ren', '天仁', null, 60, true),
  ('tea_supplier', 'ming_fang', '明芳', null, 70, true),
  ('tea_supplier', 'lipton', '立頓', null, 80, true),

  ('tea_product', 'assam', '阿薩姆', null, 10, true),
  ('tea_product', 'ceylon', '錫蘭', null, 20, true),
  ('tea_product', 'earl_grey', '伯爵', null, 30, true),
  ('tea_product', 'barley', '麥香', null, 40, true),
  ('tea_product', 'coffee', '咖啡', null, 50, true),

  ('inventory_unit', 'bag', '包', null, 10, true),
  ('inventory_unit', 'box', '盒', null, 20, true),
  ('inventory_unit', 'pouch', '袋', null, 30, true),
  ('inventory_unit', 'can', '罐', null, 40, true),
  ('inventory_unit', 'carton', '箱', null, 50, true),
  ('inventory_unit', 'kg', 'kg', null, 60, true),
  ('inventory_unit', 'g', 'g', null, 70, true),
  ('inventory_unit', 'portion', '份', null, 80, true),

  ('quotation_status', 'waiting_reply', '待回覆', 'amber', 10, true),
  ('quotation_status', 'negotiating', '議價中', 'orange', 20, true),
  ('quotation_status', 'won', '已成交', 'green', 30, true),
  ('quotation_status', 'lost', '未成交', 'slate', 40, true),

  ('task_status', 'todo', '待處理', 'amber', 10, true),
  ('task_status', 'in_progress', '進行中', 'sky', 20, true),
  ('task_status', 'done', '已完成', 'green', 30, true),
  ('task_status', 'postponed', '延後', 'slate', 40, true)
on conflict (option_group, code) do update
set
  label = excluded.label,
  color = excluded.color,
  sort_order = excluded.sort_order,
  is_system = excluded.is_system;

create table if not exists public.customer_tasks (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  task_type text not null,
  title text not null,
  start_date date,
  due_date date,
  status text not null default '待處理',
  assigned_to uuid references auth.users (id) on delete set null,
  note text,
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

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'customer_tasks_set_updated_at') then
    create trigger customer_tasks_set_updated_at
    before update on public.customer_tasks
    for each row execute function public.set_updated_at();
  end if;
end $$;

create index if not exists customer_tasks_customer_due_idx
  on public.customer_tasks (customer_id, due_date)
  where is_deleted = false;

create index if not exists customer_tasks_status_due_idx
  on public.customer_tasks (status, due_date)
  where is_deleted = false;

alter table public.customer_tasks enable row level security;

drop policy if exists "authorized users can read customer tasks" on public.customer_tasks;
create policy "authorized users can read customer tasks"
on public.customer_tasks for select to authenticated
using (public.has_permission('tasks.view'));

drop policy if exists "authorized users can create customer tasks" on public.customer_tasks;
create policy "authorized users can create customer tasks"
on public.customer_tasks for insert to authenticated
with check (
  public.has_permission('tasks.manage')
  and created_by = (select auth.uid())
);

drop policy if exists "authorized users can update customer tasks" on public.customer_tasks;
create policy "authorized users can update customer tasks"
on public.customer_tasks for update to authenticated
using (public.has_permission('tasks.manage'))
with check (public.has_permission('tasks.manage'));

grant select, insert, update on public.customer_tasks to authenticated;

comment on table public.customer_tasks is
  'Follow-up tasks linked to customers. Task type and status labels are managed by system_options.';

commit;
