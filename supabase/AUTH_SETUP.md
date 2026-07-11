# Phase 1 Auth setup

Apply migrations in order, then create the first user in Supabase Auth.

1. `001_initial_schema.sql`
2. `002_auth_roles.sql`
3. `003_role_permissions.sql`
4. `004_customers.sql`

`003_role_permissions.sql` must be applied before deploying the dynamic role
permission UI at `/admin/roles`.

To promote that user to Super Admin, run this once in the Supabase SQL editor,
replacing the email address:

```sql
delete from public.user_roles
where user_id = (select id from auth.users where email = 'owner@example.com');

insert into public.user_roles (user_id, role_id)
select users.id, roles.id
from auth.users as users
cross join public.roles as roles
where users.email = 'owner@example.com'
  and roles.code = 'super_admin';
```

New Auth users receive the default `sales` role. Public self-sign-up is not
exposed by the application in Phase 1.
