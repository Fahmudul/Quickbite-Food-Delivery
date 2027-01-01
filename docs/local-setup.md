# Local Setup

Assumes Apache + PHP + MySQL, e.g. XAMPP.

## 1. Put repo under Apache root

Example:

```text
C:\xampp\htdocs\quickbite
```

## 2. Start Apache and MySQL

## 3. Create DB

In phpMyAdmin, open **Import** and run these two files in this order:

```text
database/schema.sql
database/seeds.sql
```

`schema.sql` creates `quickbite_local` and its 21 tables. `seeds.sql` adds the delivery zones, the delivery fee, and the Administrator and Auditor demo accounts.

If the tables change later, drop `quickbite_local` and import both files again. This deletes your local test data.

## 4. Configure backend

Copy:

```text
backend/config/local.example.php
```

to:

```text
backend/config/local.php
```

Update credentials if needed. `local.php` is ignored by Git.

## 5. Health check

Open:

```text
http://localhost/QuickBite-Food-Delivery/backend/public/api/health
```

Expected JSON:

```json
{
  "success": true,
  "message": "QuickBite API is running",
  "database": "connected",
  "environment": "local"
}
```

## 6. Frontend

Open:

```text
http://localhost/QuickBite-Food-Delivery/frontend/
```

Do not use `file://`.

If `/api/health` gives 404, verify Apache `mod_rewrite` and `.htaccess` support.
