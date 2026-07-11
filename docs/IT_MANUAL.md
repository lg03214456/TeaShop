# Record System IT 使用手冊

> 文件版本：2026-06-20  
> 適用系統：Next.js + Supabase + Vercel

## 1. 文件目的

本文件提供 IT、系統管理者及後續開發人員查閱系統架構、資料關聯、登入權限、Migration、部署與故障排除方式。

目前狀態：

- **已完成**：登入、登出、帳號建立、角色指派、動態角色權限管理、廠家主檔新增與編輯。
- **介面原型**：樣品、樣品庫存、報價單、任務、搜尋、匯出及進階儀表板。
- **尚未完成**：上述業務模組的正式 Supabase CRUD、Storage 上傳、Realtime 與完整 RLS。

## 2. 系統技術架構

```mermaid
flowchart LR
  U[使用者瀏覽器] --> V[Vercel / Next.js App Router]
  V --> SC[Server Components]
  V --> SA[Server Actions]
  SC --> S[Service 商業邏輯]
  SA --> S
  S --> R[Repository 資料存取]
  R --> A[Supabase Auth]
  R --> P[Supabase PostgreSQL]
  R -. 未來 .-> ST[Supabase Storage]
  R -. 未來 .-> RT[Supabase Realtime]
```

### 分層規則

| 層級 | 位置 | 責任 |
|---|---|---|
| Page / Component | `src/app`、`src/components` | 顯示畫面、收集輸入 |
| Actions / Route Handlers | `src/features/*/actions.ts` | 接收使用者操作、建立伺服器邊界 |
| Service | `src/features/*/service.ts` | 權限判斷、商業規則、流程協調 |
| Repository | `src/features/*/repository.ts` | Supabase 與資料庫存取 |
| Schema / Types | `schema.ts`、`types.ts` | Zod 驗證與 TypeScript 型別 |

Page 不應直接呼叫 Repository，也不應把商業規則寫在 `page.tsx`。

## 3. 環境變數

本機放在 `.env.local`，Vercel 放在 Project Settings → Environment Variables。

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
DATABASE_URL
NEXT_PUBLIC_APP_URL
```

注意事項：

- `SUPABASE_SERVICE_ROLE_KEY` 只允許在 Server 端使用。
- 不可加上 `NEXT_PUBLIC_` 前綴。
- `.env.local` 不可提交 Git。
- Service Role Key 若曾外洩，應立即在 Supabase 重新產生並更新 Vercel。

## 4. 登入與 Session 流程

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant A as Supabase Auth
  participant D as PostgreSQL
  B->>A: Email / Password 登入
  A-->>B: Auth Session Cookie
  B->>N: 開啟受保護頁面
  N->>A: getUser 驗證 Session
  N->>D: 查詢 user_profiles / roles / permissions
  D-->>N: 使用者角色與有效權限
  N-->>B: 依權限顯示頁面與選單
```

新 Auth 使用者建立後，`handle_new_auth_user()` Trigger 會自動：

1. 建立 `user_profiles`。
2. 指派預設 `sales` 角色。
3. Super Admin 可在 `/admin/users` 修改角色。

## 5. 帳號、角色與權限 ER 圖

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
    uuid user_id PK_FK
    uuid role_id PK_FK
    uuid assigned_by
  }
  PERMISSIONS {
    uuid id PK
    text code UK
    text name
    text category
    integer sort_order
  }
  ROLE_PERMISSIONS {
    uuid role_id PK_FK
    uuid permission_id PK_FK
    uuid granted_by
  }
```

### 角色代碼

| 代碼 | 名稱 |
|---|---|
| `super_admin` | 系統最高管理者 |
| `admin` | 管理者 |
| `project_manager` | 專案經理 |
| `sales` | 業務 |
| `assistant` | 助理 |
| `owner` | 主管／老闆 |

### 權限類別

目前權限涵蓋：儀表板、廠家、樣品、樣品庫存、報價、任務、附件、匯出、使用者管理及角色權限管理。

Super Admin 永久擁有所有權限；`users.manage` 與 `roles.manage` 不開放其他角色取得。

## 6. 查詢使用者有效權限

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

## 7. 業務資料結構

```mermaid
erDiagram
  AUTH_USERS ||--o{ CUSTOMERS : creates
  USER_PROFILES ||--o{ MAIN_RECORDS : creates
  MAIN_RECORDS ||--o{ RECORD_DETAILS : contains
  MAIN_RECORDS ||--o{ RECORD_LOGS : changes
  MAIN_RECORDS ||--o{ RECORD_ATTACHMENTS : owns
  USER_PROFILES ||--o{ EDIT_LOCKS : locks
  USER_PROFILES ||--o{ USER_ACTIVITY_LOGS : generates

  CUSTOMERS {
    uuid id PK
    text record_no UK
    text name
    text region
    text contact_name
    text phone
    text_array sample_requests
    text development_status
    text completion_status
    integer version
  }

  MAIN_RECORDS {
    uuid id PK
    text title
    text status
    text description
    integer version
    boolean is_deleted
  }
  RECORD_DETAILS {
    uuid id PK
    uuid record_id FK
    text field_key
    jsonb field_value
  }
  EDIT_LOCKS {
    text table_name
    uuid record_id
    uuid locked_by
    timestamptz expires_at
    uuid lock_token
  }
  RECORD_LOGS {
    uuid id PK
    uuid record_id FK
    jsonb old_data
    jsonb new_data
  }
  RECORD_ATTACHMENTS {
    uuid id PK
    uuid record_id FK
    text storage_path
  }
```

`customers` 是快速建檔與後台共用的正式廠家主檔。樣品、庫存、報價與任務尚未建立正式關聯資料表；`main_records` 等初始通用表保留作為早期骨架。

## 8. Migration 套用順序

到 Supabase Dashboard → SQL Editor 依序執行：

1. `001_initial_schema.sql`
2. `002_auth_roles.sql`
3. `003_role_permissions.sql`
4. `004_customers.sql`

每份 Migration 只執行一次。新增結構時建立下一個編號，例如：

```text
005_sample_management.sql
006_quote_management.sql
```

不要直接修改已在正式環境執行過的 Migration。

## 9. 新增頁面或功能的權限流程

若新頁面可沿用既有權限，不需新增 `permissions` 資料。例如報價詳細頁沿用 `quotes.view`。

若是新的獨立能力：

1. 建立新 Migration，新增 permission code。
2. 更新 `PermissionCode` TypeScript 型別。
3. 更新 Zod `permissionCodeSchema`。
4. 在 Page 檢查查看權限。
5. 在 Server Action / Service 再次檢查新增、修改或刪除權限。
6. 建立對應 RLS Policy。
7. 到 `/admin/roles` 指派給角色。

範例：

```sql
insert into public.permissions
  (code, name, category, description, sort_order)
values
  ('quotes.approve', '審核報價單', '報價管理', '允許審核報價', 52);
```

新權限會由 Trigger 自動授予 Super Admin。

## 10. 部署檢查

```bash
npm run build
```

部署前確認：

- Migration 已先套用到 Supabase。
- Vercel 環境變數完整。
- `.env.local` 未被 Git 追蹤。
- Service Role Key 未出現在 Client Component。
- 新增、修改及刪除操作都有 Server 端權限驗證。
- RLS 已啟用並完成必要 Policy。

## 11. 常見故障

### PGRST205：找不到資料表

```text
Could not find the table 'public.permissions' in the schema cache
```

原因：程式已部署，但 Migration 尚未套用。請執行缺少的 Migration，再重新整理或重新登入。

### 登入後被導回登入頁

檢查：

- Auth 使用者是否存在。
- `user_profiles.is_active` 是否為 `true`。
- `user_roles` 是否有角色。
- 該角色是否存在於 `roles`。

### 看不到帳號／權限管理

只有 `super_admin` 角色可以進入 `/admin/users` 與 `/admin/roles`。

### 權限更新後畫面沒有變化

重新整理頁面或登出後重新登入，讓 Server Component 重新取得有效權限。

## 12. 維護紀錄

每次新增模組時，至少同步更新：

- 本文件的架構、資料表與權限章節。
- `USER_GUIDE.md` 對應模組操作。
- Migration 編號與部署注意事項。
