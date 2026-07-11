# Record System IT 文件

更新日期：2026-07-12

技術棧：

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage
- Supabase Realtime
- Vercel

---

## 1. 專案定位

Record System 是多人使用的 B2B 茶產業資料管理系統。

第一版重點：

- 快速建檔
- 廠家管理
- 樣品管理
- 樣品庫存
- 報價單
- 任務管理
- 儀表板
- 帳號登入
- 角色權限
- 系統選項

目前仍屬測試階段，資料庫 table 與欄位後續仍可調整。  
正式上線前可接受清空測試資料後重新套用 migration。

---

## 2. 專案結構概念

本專案採三層式 / 分層式概念。

```text
Page / Component
  ↓
Actions / Route Handlers
  ↓
Service
  ↓
Repository
  ↓
Supabase PostgreSQL
```

職責劃分：

| 層級 | 位置 | 用途 |
|---|---|---|
| Page / Component | `src/app`, `src/components` | 畫面顯示與使用者互動 |
| Actions / Route Handlers | `src/features/*/actions.ts` | 接收表單提交或使用者操作 |
| Service | `src/features/*/service.ts` | 商業邏輯、權限判斷、流程規則 |
| Repository | `src/features/*/repository.ts` | 資料庫存取 |
| Schema / Types | `schema.ts`, `types.ts` | Zod 驗證與 TypeScript 型別 |

原則：

- 不要把正式業務邏輯直接寫在 `page.tsx`
- Page 只負責組畫面
- 資料庫操作集中在 Repository
- 驗證邏輯集中在 Schema

---

## 3. 環境變數

本機 `.env.local` 與 Vercel Environment Variables 需設定：

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
DATABASE_URL
NEXT_PUBLIC_APP_URL
```

安全規則：

- `.env.local` 不可 commit
- `SUPABASE_SERVICE_ROLE_KEY` 只能用於 Server 端
- Client Component 不可讀取 service role key
- 只有 `NEXT_PUBLIC_` 開頭的變數可暴露給前端

---

## 4. Auth 與角色權限資料流

登入後系統會取得：

- 使用者 ID
- 使用者名稱
- Email
- 使用者狀態
- 角色
- 權限清單

流程：

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant A as Supabase Auth
  participant D as PostgreSQL

  B->>A: Email / Password 登入
  A-->>B: Session
  B->>N: 進入系統
  N->>A: getUser 驗證 session
  N->>D: 查詢 user_profiles / roles / permissions
  D-->>N: 回傳角色與權限
  N-->>B: 顯示可使用功能
```

---

## 5. Auth / RBAC 主要資料表

```mermaid
erDiagram
  AUTH_USERS ||--|| USER_PROFILES : has
  AUTH_USERS ||--o{ USER_ROLES : assigned
  ROLES ||--o{ USER_ROLES : contains
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : contains

  AUTH_USERS {
    uuid id PK
    text email
  }

  USER_PROFILES {
    uuid id PK_FK
    text display_name
    boolean is_active
  }

  ROLES {
    uuid id PK
    text code UK
    text name
    boolean is_default
  }

  USER_ROLES {
    uuid user_id FK
    uuid role_id FK
  }

  PERMISSIONS {
    uuid id PK
    text code UK
    text name
    text category
  }

  ROLE_PERMISSIONS {
    uuid role_id FK
    uuid permission_id FK
  }
```

---

## 6. 權限設計原則

權限不建議完全由後台動態新增。

建議模式：

```text
程式定義權限代碼
後台分配角色擁有哪些權限
```

原因：

- 權限會對應程式裡的判斷
- 後台新增權限代碼不代表功能會自動出現
- 新功能通常需要新增 UI、Action、Service、Repository 與權限判斷

新增權限時建議流程：

1. 新增 permission code
2. 更新 TypeScript 權限型別
3. 更新 access-control mapping
4. 在需要的頁面或 action 加入權限判斷
5. 更新 migration 或 seed
6. 到後台角色權限頁勾選給對應角色

範例：

```text
quotes.approve
```

此權限若要生效，程式需實作：

- 顯示審核按鈕
- Server Action 檢查是否有權限
- Repository 執行更新
- 寫入 log

---

## 7. 系統選項設計原則

系統選項適合做成資料庫可調整。

例如：

- `customer_type`
- `customer_source`
- `development_status`
- `task_type`
- `task_status`
- `quote_status`
- `sample_category`
- `sample_status`

重要觀念：

```text
選項內容可以後台新增 / 停用 / 排序
但新 type 要出現在哪個欄位，仍需程式綁定
```

例如程式指定：

```ts
optionLabels(systemOptions, "task_type", ["寄樣品", "回覆報價"]);
```

代表任務管理會讀取 `task_type` 的選項。  
如果後台新增 `delivery_method`，但沒有頁面讀取它，畫面不會自動出現。

---

## 8. 主要業務資料表

第一版常用資料表：

| Table | 用途 |
|---|---|
| `customers` | 廠家 / 客戶主資料 |
| `sample_inventory` | 樣品庫存 |
| `sample_records` | 送樣紀錄 |
| `quotations` | 報價單主檔 |
| `quotation_items` | 報價單品項 |
| `customer_tasks` | 任務管理 |
| `system_options` | 系統選項 |
| `user_profiles` | 使用者基本資料 |
| `roles` | 角色 |
| `permissions` | 權限 |
| `role_permissions` | 角色擁有哪些權限 |
| `user_roles` | 使用者被指派哪些角色 |

---

## 9. 快速建檔與後台資料關係

快速建檔與後台廠家管理應共用同一份 `customers` 資料。

設計原則：

- 快速建檔只要求必要欄位
- 後台可補齊完整欄位
- 不應建立兩套不同資料表
- 權限不足時只能觀看，不可編輯

快速建檔常見必填：

- 廠商名稱
- 區域
- 聯絡人
- 電話
- 樣品需求

後台可補齊：

- 地址
- Email
- 官網 / 社群
- 客戶類型
- 客戶來源
- 負責業務
- 商業價值欄位
- 策略思考
- 附件

---

## 10. 側邊欄與後台入口

管理後台目前使用左側導覽列。

主導覽：

- 儀表板
- 廠家管理
- 樣品管理
- 樣品庫存
- 報價單
- 任務管理

底部區塊：

- 系統管理
- 使用者帳號 / 登出

Super Admin 才可看到系統管理。

系統管理下拉項：

- `/admin/users`
- `/admin/roles`
- `/admin/settings`

快速建檔模式不顯示後台管理入口，避免業務建檔畫面過度複雜。

---

## 11. Migration 執行原則

目前專案 migrations 放在：

```text
supabase/migrations
```

測試階段如果資料結構調整，可以新增 migration 或直接清空測試資料後重建。

正式上線前需注意：

- 不可任意 drop 正式資料表
- migration 需可追蹤
- 欄位改名需考慮資料轉換
- RLS policy 需同步檢查

---

## 12. 常用查詢：查看使用者角色與權限

```sql
select
  users.email,
  profiles.display_name,
  profiles.is_active,
  array_agg(distinct roles.code)
    filter (where roles.code is not null) as roles,
  array_agg(distinct permissions.code)
    filter (where permissions.code is not null) as permissions
from auth.users as users
left join public.user_profiles as profiles
  on profiles.id = users.id
left join public.user_roles
  on user_roles.user_id = users.id
left join public.roles
  on roles.id = user_roles.role_id
left join public.role_permissions
  on role_permissions.role_id = roles.id
left join public.permissions
  on permissions.id = role_permissions.permission_id
where users.email = 'user@example.com'
group by users.id, users.email, profiles.display_name, profiles.is_active;
```

---

## 13. 開發 / 驗證指令

建置：

```bash
npm run build
```

若需分開確認：

```bash
npm run lint
npm run build
```

目前本專案也常用直接呼叫本機 Node runtime 的方式執行 TypeScript / ESLint / Next build。  
正式交付前至少需確認：

- TypeScript 無錯誤
- ESLint 無錯誤
- Next.js build 成功

---

## 14. 後續新增頁面的注意事項

新增功能頁面時請同步確認：

1. 是否需要新 table
2. 是否需要 system option type
3. 是否需要新 permission code
4. 是否需要 RLS policy
5. 是否需要附件上傳
6. 是否需要 log
7. 是否需要匯出
8. 是否需要顯示在儀表板
9. 是否需要加入側邊導覽列
10. 是否需要更新使用者文件與 IT 文件

建議新功能完成後同步更新：

- `docs/USER_GUIDE.md`
- `docs/IT_MANUAL.md`
- `docs/TEST_PLAN.md`

