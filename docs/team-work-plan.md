# Team Work Plan

Who builds what, which files each person may change, and how the parts connect. Following it keeps our branches easy to merge, with nothing missing and nothing extra.

## 1. What to follow, in this order

1. `docs/srs-v1.3.md`: what the system must do (FR, BR and NFR numbers)
2. `docs/er-diagram.png` and `database/schema.sql`: the exact tables, columns and status words
3. `docs/trello-cards.md`: scope and acceptance criteria of each card
4. This file, `docs/architecture.md` and `docs/development-conventions.md`: how to build it
5. Figma and the existing pages in `frontend/pages/`: how it looks

If two of these disagree, the higher one wins. If something is unclear or missing, ask Fahmudul. Do not guess and do not add features.

## 2. Where the project is now

- All Customer, Restaurant Manager, Rider and Administrator pages exist, but they use fake data or `localStorage`.
- The only API endpoint so far is `GET /api/health`.
- There are no Auditor pages yet.
- SRS v1.3 made the project smaller. Some existing pages belong to features that are now Coming Soon (section 9).
- So a card in "Code Review" still needs its backend. Its owner finishes it.
- Pull requests 7 to 23 are from before the MVC structure. Do not merge them or continue on those branches. Start a new branch from `dev`.

## 3. Order of work

| Step | Work | Who |
|---|---|---|
| 0 | The 16 tables and this plan merged into `dev` | Fahmudul |
| 1 | Shared helpers (QB-DEV-001) | Yusha |
| 2 | Register, login, logout (QB-DEV-004) | Raiyan |
| 3 | 008, 011 (Hamza) / 009, 012 to 015 (Raiyan) / 007, 005, 006, 010, 029 (Ehatesam) / 040 to 042 (Yusha) / 017, 016 (Fahmudul) | Everyone |
| 4 | 018 cart, then 021 checkout, then 022 place order, then 026 and 034 | Fahmudul |
| 5 | 028 (Raiyan) / 030, 027 (Hamza) / 031, 032, 033 rider side (Ehatesam) / 033 Administrator side (Hamza) | Raiyan, Hamza, Ehatesam |
| 6 | 037 polish, 036 security review, 038 full test, 039 demo data | Yusha, Hamza, Fahmudul, Ehatesam |

Before starting a card, check that what it needs is already in `dev`. If it is not, do another of your cards first.

## 4. Who owns which files

Each person builds one role, plus a few shared parts. Change only your own files. If you need a change in someone else's file, ask the owner. A page's own script in `assets/js/pages/` belongs to the page's owner.

### Fahmudul (Customer): 002, 003, 016, 017, 018, 021, 022, 026, 034, 038
- Backend: `core/Database.php`, `Address`, `RestaurantBrowse`, `Cart`, `Checkout`, `OrderPlacement`, `Inventory`, `CustomerOrder`, with their controllers
- Pages: `restaurant-discovery`, `restaurant-menu`, `saved-addresses`, `active-cart`, `checkout`, `order-confirmation`, `current-order-tracking`, `order-history`
- Coming Soon pages: `expired-cart`, `payment-retry`, `sandbox-payment-return`
- JS: `features/cart/reservation-timer.js` (to delete), `features/orders/order-store.js`
- Database: `database/schema.sql`, `database/seeds.sql`
- Docs: everything in `docs/`

### Raiyan (Restaurant Manager): 004, 009, 012, 013, 014, 015, 028
- Backend: `User` + `AuthController`, `RestaurantApplication`, `Restaurant`, `MenuItem`, `OrderPreparation`, each with its controller
- Pages: `login`, `customer-registration`, `restaurant-application`, `admin-restaurant-applications`, `admin-restaurant-review`, `manager-dashboard`, `manager-restaurant-profile`, `manager-operating-status`, `manager-menu`, `manager-menu-item`, `manager-inventory`, `manager-orders`, `manager-order-details`
- Coming Soon page: `manager-analytics-dashboard`
- JS: `features/restaurant/restaurant-store.js`, `features/orders/order-preparation.js`

### Ehatesam (Delivery Rider): 005, 006, 007, 010, 029, 031, 032, 033 (rider side), 039
- Backend: `Account`, `PasswordReset`, `RiderApplication`, `Rider`, `Delivery`, `DeliveryIssue`, each with its controller
- Pages: `profile`, `forgot-password`, `reset-password`, `rider-application`, `admin-rider-applications`, `admin-rider-review`, `rider-dashboard`, `rider-current-delivery`, `rider-active-delivery`, `rider-report-delivery-problem`
- JS: `core/navigation.js`, `pages/rider-dashboard-statistics.js`
- Database: `database/demo-data.sql`

### Hamza (Administrator): 008, 011, 027, 030, 033 (Administrator side), 036
- Backend: `Zone`, `PlatformSettings`, `RiderAssignment`, `OrderCancellation`, `DeliveryIssueReview`, each with its controller
- Pages: `admin-dashboard`, `admin-delivery-zones`, `admin-delivery-fee`, `admin-orders-rider-assignment`, `admin-order-administration`, `admin-delivery-problem-resolution`
- Coming Soon pages: `admin-analytics-dashboard`, `admin-refunds`, `admin-refund-review`, and the old copies `refunds` and `refund-review`
- JS: `features/orders/order-cancellation.js`, `pages/admin-order-rider-controls.js`

### Yusha (Auditor): 001, 037, 040, 041, 042
- Backend: `core/HttpError.php`, `core/Request.php`, `core/Auth.php`, `core/Csrf.php`, `core/ImageUpload.php`, `public/index.php`, `SessionController`, `AuditSchedule` + `AuditScheduleController`
- Shared JS: `core/api.js`, `core/session.js`, `core/config.js`
- Home page: `frontend/index.html` and `pages/home.js`
- Pages (new, in `pages/auditor/`): `auditor-dashboard`, `auditor-schedules`, `auditor-schedule-form`, `auditor-audit-details`, `auditor-restaurant-history`
- Shared CSS: `base.css`, `layout.css`, `components/`

### Files more than one person touches
- `backend/routes/api.php`: add lines only inside your own commented section.
- `current-order-tracking` is Fahmudul's page. Hamza only connects its Cancel button, through `order-cancellation.js`.
- `schema.sql`: nobody else edits it. If you need a column, tell Fahmudul which one and why.

## 5. Shared rules

### Requests and replies
- Read with `GET`, create or do an action with `POST`, change with `PUT`, remove with `DELETE`. File uploads always use `POST`.
- IDs go in the address as `?id=2`. The router matches exact paths only.
- Success: `{"success": true, "data": ...}`. Error: `{"success": false, "message": "...", "errors": {"field": "..."}}`. `errors` is only for form fields.
- Codes: 200 fine, 201 created, 400 bad request, 401 not logged in, 403 not allowed, 404 not found or not yours, 409 conflict (already done, sold out, wrong status), 422 form errors, 500 server error.
- JSON fields use the same names as the database columns. Never send `password_hash`, or `stock_quantity` to customers.

### Backend
- The controller reads the request and sends JSON. The model holds the SQL and rules.
- Every controller method starts with `Auth::requireRole(...)`, except the public ones marked in section 7.
- Take the user's ID from the session, never from the request. Check ownership in the SQL, for example `WHERE order_id = ? AND customer_user_id = ?`.
- Prepared statements only. Never trust prices, totals, fees or statuses sent by the browser.
- Use the exact status words in `schema.sql`, such as `Ready for Pickup`. The old pages use others, such as `pickedup`.
- Compare dates with MySQL `NOW()`, not PHP `date()`, because their time zones can differ.
- Raw PHP, MySQL, HTML, CSS and JavaScript only: no frameworks or component libraries.

### Transactions
- When one action changes more than one table, use one transaction and lock the rows with `SELECT ... FOR UPDATE`.
- Lock in this order, so two requests cannot block each other: `carts`, `orders`, `rider_assignments`, `delivery_issues`, `menu_items` (lowest ID first).
- After locking, check the status again before changing it.
- The cart never holds stock. Stock goes down only when an order is placed, and up only when an order is cancelled before preparation.

### Frontend
- Keep the current HTML and design. Replace the fake data and `localStorage` with `apiRequest()`.
- Load a page script that uses `apiRequest()` with `<script type="module">`. Functions in a module are not global, so use `addEventListener`, not `onclick="..."`.
- Show user data with `textContent`, never `innerHTML`.
- Call `requireRole("Customer")` (or the page's role) first. This only helps the user. The real protection is in PHP.
- Show loading, empty and error messages.
- Delete an old store file only after no page uses it.

## 6. Shared functions

Use these exact names. If a function you need is not in `dev` yet, do not write your own version of it.

| Function | Owner | What it does |
|---|---|---|
| `throw new HttpError(int $status, string $message, array $errors = [])` | Yusha | `index.php` turns it into the JSON error |
| `Request::json(): array`, `Request::queryInt(string $name): int` | Yusha | Reads the JSON body, or a number from the address |
| `Auth::login(array $user): void`, `Auth::logout(): void` | Yusha | Starts the login with a new session ID, or destroys the session |
| `Auth::user(): ?array` | Yusha | `user_id`, `role`, `full_name`, or null. Reads the database, so a Disabled account stops working at once |
| `Auth::requireRole(string ...$roles): array` | Yusha | Returns the user, or stops with 401 or 403 |
| `Csrf::token(): string`, `Csrf::verify(): void` | Yusha | `index.php` verifies every POST, PUT and DELETE. No request is exempt |
| `ImageUpload::save(array $file, string $folder): string` | Yusha | JPG, PNG or WebP up to 2 MB, checks the real file type, gives a random name, returns the path to store |
| `User::create(array $data): int` | Raiyan | Creates the account with a hashed password. 409 if the email is used. Runs inside the caller's transaction |
| `Restaurant::findApprovedByManager(int $userId): array` | Raiyan | The manager's restaurant, or 403 |
| `Rider::findApprovedByUser(int $userId): array` | Ehatesam | The rider, or 403 |
| `PlatformSettings::get(): array` | Hamza | The delivery fee |
| `Inventory::take(int $menuItemId, int $quantity): void` | Fahmudul | Reduces the stock, or stops with 409 if the item is sold out. Runs inside the caller's transaction |
| `Inventory::restoreOrder(int $orderId): void` | Fahmudul | Puts a cancelled order's items back. Runs inside the caller's transaction |
| `apiRequest(path, options)` in `core/api.js` | Yusha | Adds the CSRF token, accepts `FormData`, and throws an error with `status` and `errors` |
| `requireRole(...roles)` in `core/session.js` | Yusha | Returns the user, or sends the visitor to the login page |

All model functions above are `static`.

## 7. API endpoints

| Endpoint | Role | Owner |
|---|---|---|
| `GET /api/session` | Public | Yusha |
| `POST /api/auth/register`, `POST /api/auth/login` | Public | Raiyan |
| `POST /api/auth/logout` | Any logged-in user | Raiyan |
| `GET`, `PUT`, `DELETE /api/account` | Any logged-in user | Ehatesam |
| `POST`, `DELETE /api/account/photo` | Any logged-in user | Ehatesam |
| `POST /api/password/forgot`, `POST /api/password/reset` | Public | Ehatesam |
| `POST /api/restaurant-applications` | Public | Raiyan |
| `GET /api/restaurant-applications` (list, or one with `?id=`), `POST /api/restaurant-applications/approve`, `.../reject` | Administrator | Raiyan |
| `POST /api/rider-applications` | Public | Ehatesam |
| `GET /api/rider-applications` (list, or one with `?id=`), `POST /api/rider-applications/approve`, `.../reject` | Administrator | Ehatesam |
| `GET /api/zones` | Public: active zones only. Administrator: all | Hamza |
| `POST`, `PUT /api/zones` | Administrator | Hamza |
| `GET`, `PUT /api/settings/delivery-fee` | Administrator | Hamza |
| `GET`, `PUT /api/manager/restaurant`, `PUT /api/manager/restaurant/status` | Restaurant Manager | Raiyan |
| `GET`, `POST`, `PUT /api/manager/menu-items`, `POST /api/manager/menu-items/image`, `PUT /api/manager/menu-items/stock` | Restaurant Manager | Raiyan |
| `GET /api/restaurants?zone_id=`, `GET /api/restaurants/menu?id=` | Customer | Fahmudul |
| `GET`, `POST`, `PUT`, `DELETE /api/addresses` | Customer | Fahmudul |
| `GET /api/cart`, `POST`, `PUT`, `DELETE /api/cart/items`, `POST /api/cart/switch` | Customer | Fahmudul |
| `GET /api/checkout?address_id=` | Customer | Fahmudul |
| `POST /api/orders` (COD) | Customer | Fahmudul |
| `GET /api/orders` (list, or one with `?id=`), `GET /api/orders/status?id=` | Customer | Fahmudul |
| `POST /api/orders/cancel` | Customer, Administrator | Hamza |
| `GET /api/manager/orders` (list, or one with `?id=`), `POST /api/manager/orders/start`, `.../ready` | Restaurant Manager | Raiyan |
| `GET /api/admin/orders` (list, or one with `?id=`), `GET /api/admin/available-riders` | Administrator | Hamza |
| `POST /api/assignments` (assign or change), `DELETE /api/assignments` | Administrator | Hamza |
| `GET /api/rider/status`, `PUT /api/rider/availability` | Delivery Rider | Ehatesam |
| `GET /api/rider/delivery`, `POST /api/rider/delivery/pickup`, `.../complete` | Delivery Rider | Ehatesam |
| `GET`, `POST`, `PUT`, `DELETE /api/rider/delivery-issues` | Delivery Rider | Ehatesam |
| `GET /api/admin/delivery-issues` (list, or one with `?id=`), `POST /api/admin/delivery-issues/close`, `.../fail` | Administrator | Hamza |
| `GET /api/audits` (list with filters, or one with `?id=`), `POST`, `PUT`, `DELETE /api/audits` | Auditor | Yusha |
| `POST /api/audits/complete`, `POST /api/audits/cancel` | Auditor | Yusha |
| `GET /api/audits/restaurants`, `GET /api/audits/history?restaurant_id=` | Auditor | Yusha |

## 8. Who may change an order's status

| Change | Function owner | Also in the same transaction |
|---|---|---|
| New order: Accepted | Fahmudul | Stock reduced, cart emptied |
| Accepted to Preparing, Preparing to Ready for Pickup | Raiyan | |
| Accepted to Cancelled, by the customer | Hamza | Stock restored, assignment Cancelled |
| Accepted, Preparing or Ready for Pickup to Cancelled, by the Administrator with a reason | Hamza | Stock restored only from Accepted, assignment Cancelled |
| Ready for Pickup to Picked Up | Ehatesam | Assignment Picked Up, `picked_up_at` |
| Picked Up to Delivered | Ehatesam | Assignment Delivered, `delivered_at`, `cod_collected`, order Paid |
| Picked Up to Failed, by the Administrator with a reason | Hamza | Assignment Failed, all Open reports of the order Resolved. Stock is not restored, payment stays Unpaid |

Any other change is rejected with 409. Creating, editing, deleting or closing a delivery problem report never changes the order.

## 9. Coming Soon and not in scope

### Coming Soon
SRS Section 7 lists these for a later version. Do not build them. Show only the text below, with no fake data, and do not delete the pages.

| Feature | What to show | Who |
|---|---|---|
| Online payment | Checkout shows the option disabled, labelled Coming Soon. `payment-retry` and `sandbox-payment-return` show only a Coming Soon message | Fahmudul |
| Cart reservation and timer | Remove the timer from the cart. `expired-cart` shows only a Coming Soon message | Fahmudul |
| Refunds | The refund pages show only a Coming Soon message | Hamza |
| Administrator analytics | `admin-analytics-dashboard` shows only a Coming Soon message | Hamza |
| Restaurant Manager analytics | `manager-analytics-dashboard` shows only a Coming Soon message | Raiyan |
| Rider statistics | The numbers on `rider-dashboard` are replaced with a Coming Soon label | Ehatesam |
| Refunds and Analytics menu links | Disabled, labelled Coming Soon | Ehatesam |
| Emails, ratings and reviews | Nothing to show | |

Yusha adds one shared `.coming-soon` style to the shared CSS in QB-DEV-001, so all of these look the same.

### Not in scope
GPS or maps, automatic rider assignment, orders from several restaurants, opening-hour schedules, sizes or paid add-ons, real payments, coupons, loyalty points, chat, AI features, delivery PINs, rider handover after pickup, customer analytics, and a rider delivery-history page (its menu link stays disabled). SRS Section 8 has the full list.

## 10. Before opening a pull request

- One card per pull request where possible, from `feature/qb-dev-<number>-<short-name>` into `dev`.
- Merge the latest `dev` into your branch and test again.
- Check `git status` and add only your own files by name. Do not use `git add .`.
- Every acceptance criterion of the card works with the real database.
- Wrong role, wrong owner, missing CSRF token, bad input and a double click are all refused safely.
- No `localStorage`, fake data or `console.log` is left in the pages you finished.
- List in the description: card, FR and BR numbers, endpoints, what you tested, and anything not finished.
