# Record System 人工測試流程

最後更新：2026-07-11

這份文件是給目前開發階段人工測試用。  
目前你實際已建立、可優先測試的資料表是：

```text
customers
sample_inventory
```

因此本輪測試只正式驗證：

```text
快速建檔 → customers
後台補資料 → customers
樣品庫存新增／編輯／刪除 → sample_inventory
```

其他模組，例如樣品紀錄、報價單、任務管理、動態選項，目前先不測資料寫入，後續等資料表與畫面正式串接後再補測。

---

## 1. 測試前準備

### 1.1 確認目前資料表

請到 Supabase SQL Editor 執行：

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
and table_name in (
  'customers',
  'sample_inventory',
  'sample_records',
  'quotations',
  'quotation_items',
  'customer_tasks',
  'system_options'
)
order by table_name;
```

目前預期至少要看到：

```text
customers
sample_inventory
```

如果只看到這兩張，代表本輪測試範圍正確。

如果 `sample_inventory` 沒有出現，請先執行：

```text
supabase/migrations/005_sample_inventory.sql
```

---

## 2. 測試帳號準備

請使用目前可登入系統的帳號測試。

此帳號至少需要有：

```text
records.view
records.create
records.edit
inventory.view
inventory.manage
```

如果你現在先不測權控，建議先用 Super Admin 或最高權限帳號測試，避免功能測試被權限擋住。

---

## 3. 快速建檔測試

### 測試 3.1：必填欄位驗證

操作步驟：

1. 登入系統。
2. 切到「快速建單」。
3. 點選「快速建檔」。
4. 故意不填其中一個必填欄位，例如店名或電話。
5. 嘗試送出。

預期結果：

```text
不能成功建立資料
```

必填欄位包含：

- 店名／廠商名稱
- 區域
- 聯絡人
- 電話
- 樣品需求至少一項

---

### 測試 3.2：正常快速建檔

請輸入以下測試資料：

```text
店名／廠商名稱：測試茶行 A
區域：新北
聯絡人：王先生
電話：0912-000-001
樣品需求：錫蘭300、阿薩姆180
備註：快速建檔測試
地址：新北市測試區測試路 1 號
Email：test-a@example.com
官網／社群：https://example.com
客戶類型：飲料店
```

操作步驟：

1. 填寫上述資料。
2. 點選「快速建立」。
3. 建立後確認是否進入詳細頁或列表。
4. 回到廠家列表確認是否看得到「測試茶行 A」。

預期結果：

```text
建立成功
快速建單列表看得到測試茶行 A
```

---

### 測試 3.3：確認 customers 是否真的寫入

到 Supabase SQL Editor 執行：

```sql
select
  id,
  record_no,
  name,
  region,
  contact_name,
  phone,
  sample_requests,
  notes,
  address,
  email,
  website,
  customer_type,
  created_at
from public.customers
where name = '測試茶行 A'
order by created_at desc;
```

預期結果：

```text
查得到測試茶行 A
sample_requests 有剛剛選擇的樣品
```

如果查不到，優先檢查：

- 登入帳號是否有 `records.create`
- `customers` table 是否存在
- RLS policy 是否擋住 insert
- 快速建檔畫面是否顯示錯誤訊息

---

## 4. 後台廠家資料測試

### 測試 4.1：後台是否看得到快速建檔資料

操作步驟：

1. 切到「後台管理」。
2. 進入「廠家管理」。
3. 搜尋或找到「測試茶行 A」。

預期結果：

```text
後台列表看得到快速建檔建立的資料
```

這項是確認快速建檔與後台是否共用 `customers` 的重要測試。

---

### 測試 4.2：後台補齊資料

操作步驟：

1. 從後台點進「測試茶行 A」。
2. 點選「編輯／補齊正式資料」。
3. 修改或補上以下資料：

```text
地址：新北市測試區測試路 99 號
Email：updated-a@example.com
官網／社群：https://updated.example.com
客戶類型：咖啡廳
客戶來源：陌生開發
負責業務：林業務
開發狀態：寄樣試用中
客戶等級：A
月用量：每月 50 箱
顧客痛點：目前茶湯穩定度不足
長期策略：先送樣建立信任，再推月供方案
```

4. 儲存。
5. 回到後台列表或重新進入該廠家。

預期結果：

```text
補齊資料可以儲存
再次進入可看到更新後資料
```

---

### 測試 4.3：確認 customers 是否更新

到 Supabase SQL Editor 執行：

```sql
select
  name,
  address,
  email,
  website,
  customer_type,
  customer_source,
  assigned_sales,
  development_status,
  customer_grade,
  monthly_usage,
  customer_pain_points,
  long_term_strategy,
  version,
  updated_at
from public.customers
where name = '測試茶行 A'
order by updated_at desc;
```

預期結果：

```text
資料為後台修改後的內容
version 有增加
updated_at 有更新
```

---

## 5. 快速建檔與後台共用確認

目前已共用的資料來源：

```text
public.customers
```

| 欄位 | 快速建檔 | 後台管理 | 是否共用 |
|---|---:|---:|---:|
| 店名／廠商名稱 | 有 | 有 | 是 |
| 區域 | 有 | 有 | 是 |
| 聯絡人 | 有 | 有 | 是 |
| 電話 | 有 | 有 | 是 |
| 樣品需求 | 有 | 有 | 是 |
| 備註 | 有 | 有 | 是 |
| 地址 | 選填 | 有 | 是 |
| Email | 選填 | 有 | 是 |
| 官網／社群 | 選填 | 有 | 是 |
| 客戶類型 | 選填 | 有 | 是 |
| 開發狀態 | 預設值 | 有 | 是 |
| 客戶等級 | 預設值 | 有 | 是 |

測試重點：

```text
快速建檔建立 → 後台看得到
後台修改 → customers 查得到更新資料
```

---

## 6. 目前不能完全共用或尚未串接的地方

### 6.1 快速建檔樣品選項尚未動態讀取

目前快速建檔裡的樣品按鈕仍寫在前端程式裡。

所以：

```text
sample_inventory 新增一個樣品
不會自動出現在快速建檔的樣品需求按鈕
```

後續可調整成：

```text
快速建檔樣品需求選項
→ 從 sample_inventory 或 system_options 讀取
```

---

### 6.2 樣品需求不等於樣品庫存

目前：

```text
customers.sample_requests
```

代表客戶想要哪些樣品。

```text
sample_inventory
```

代表公司目前有哪些樣品與庫存數量。

目前快速建檔選樣品需求時：

```text
不會自動扣 sample_inventory 庫存
```

這是合理的，因為「有需求」不代表「已送樣」。

後續正式流程可改成：

```text
快速建檔選樣品需求
→ 後台建立送樣紀錄
→ 確認已送樣
→ 扣樣品庫存
```

---

### 6.3 其他模組目前不測正式寫入

如果目前資料庫只有：

```text
customers
sample_inventory
```

那以下模組先不測正式寫入：

| 模組 | 預計資料表 | 目前測試方式 |
|---|---|---|
| 樣品管理 | sample_records | 先看畫面，不測寫入 |
| 報價單 | quotations / quotation_items | 先看畫面，不測寫入 |
| 任務管理 | customer_tasks | 先看畫面，不測寫入 |
| 動態選項 | system_options | 先不測 |

---

## 7. 樣品庫存測試

### 測試 7.1：新增樣品

操作步驟：

1. 切到「後台管理」。
2. 點選「樣品庫存」。
3. 點選「＋ 新增樣品」。
4. 輸入：

```text
樣品名稱：測試錫蘭300
樣品類別：茶葉
現有庫存：20
單位：包
存放位置：A架
備註：人工測試新增
```

5. 點選「儲存」。

預期結果：

```text
列表出現測試錫蘭300
```

SQL 確認：

```sql
select
  id,
  sample_name,
  category,
  quantity,
  unit,
  storage_location,
  note,
  is_deleted,
  created_at
from public.sample_inventory
where sample_name = '測試錫蘭300'
order by created_at desc;
```

---

### 測試 7.2：編輯庫存

操作步驟：

1. 找到「測試錫蘭300」。
2. 點選「編輯」。
3. 將庫存改成：

```text
15
```

4. 點選「儲存」。

預期結果：

```text
列表顯示庫存 15
```

SQL 確認：

```sql
select
  sample_name,
  quantity,
  version,
  updated_at
from public.sample_inventory
where sample_name = '測試錫蘭300'
order by updated_at desc;
```

預期：

```text
quantity = 15
version 有增加
updated_at 有更新
```

---

### 測試 7.3：刪除樣品

操作步驟：

1. 點選「測試錫蘭300」的「編輯」。
2. 點選「刪除」。
3. 確認刪除。

預期結果：

```text
畫面列表不再顯示測試錫蘭300
```

SQL 確認：

```sql
select
  sample_name,
  is_deleted,
  updated_at
from public.sample_inventory
where sample_name = '測試錫蘭300'
order by updated_at desc;
```

預期：

```text
is_deleted = true
```

---

### 測試 7.4：快速端查看樣品庫存

操作步驟：

1. 切回「快速建單」。
2. 點選「樣品庫存」。

預期結果：

```text
快速端可以看到 sample_inventory 裡尚未刪除的樣品
```

注意：

```text
快速端目前只能查看庫存
新增／編輯／刪除請到後台管理操作
```

---

## 8. 本輪人工測試建議順序

建議照這個順序跑：

```text
1. 確認 customers / sample_inventory 存在
2. 登入
3. 快速建檔新增「測試茶行 A」
4. SQL 查 customers
5. 後台查看「測試茶行 A」
6. 後台補資料並儲存
7. SQL 查 customers 是否更新
8. 後台新增樣品庫存「測試錫蘭300」
9. SQL 查 sample_inventory
10. 編輯庫存數量
11. SQL 查 version / updated_at
12. 刪除樣品
13. SQL 查 is_deleted
14. 快速端查看樣品庫存
```

---

## 9. 問題回報格式

人工測試時，如果遇到問題，請記錄：

```text
測試步驟：
輸入資料：
畫面錯誤訊息：
Supabase SQL 查詢結果：
是否重新整理後仍發生：
```

範例：

```text
測試步驟：快速建檔建立測試茶行 A
輸入資料：店名、電話、樣品需求皆有填
畫面錯誤訊息：FORBIDDEN
SQL 查詢結果：customers 查不到資料
是否重新整理後仍發生：是
```

這樣後續比較快判斷是：

- 權限問題
- RLS 問題
- 資料表問題
- 前端表單問題
- Server Action 問題
