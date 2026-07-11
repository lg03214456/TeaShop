begin;

insert into public.permissions (code, name, category, description, sort_order)
values
  ('records.edit.basic', '編輯基本與補資料欄位', '廠家管理', '修改快速建檔、聯絡資料、地址、來源、資料完整度與備註', 221),
  ('records.edit.progress', '編輯開發進度欄位', '廠家管理', '修改開發狀態、客戶等級與下次追蹤日期', 222),
  ('records.edit.business', '編輯商業價值欄位', '廠家管理', '修改茶商、茶款、用量、OEM、配送與連鎖資訊', 223),
  ('records.edit.strategy', '編輯策略思考欄位', '廠家管理', '修改顧客痛點與長期策略', 224)
on conflict (code) do update
set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles as roles
join public.permissions as permissions
  on permissions.code in (
    'records.edit.basic',
    'records.edit.progress',
    'records.edit.business',
    'records.edit.strategy'
  )
where roles.code in ('super_admin', 'admin', 'project_manager', 'sales')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles as roles
join public.permissions as permissions
  on permissions.code in ('records.edit.basic', 'records.edit.business')
where roles.code = 'assistant'
on conflict do nothing;

commit;
