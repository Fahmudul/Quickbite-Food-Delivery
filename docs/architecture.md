# QuickBite Architecture

## Selected approach

- Multi-page HTML frontend
- CSS
- Vanilla JavaScript modules
- PHP JSON API backend
- MySQL database
- One monorepo

## MVC

| Part | Where | Job | Must not |
|---|---|---|---|
| Model | `backend/models/` | Database work (PDO, prepared statements) and business rules | Print HTML or JSON |
| View | `frontend/` | HTML, CSS and JS that show the data | Run SQL or decide permissions |
| Controller | `backend/controllers/` | Read the request, call the model, send JSON and the HTTP status | Contain SQL or HTML |

In the classic PHP example the controller loads a PHP view. Here the controller sends JSON, and the page's JavaScript shows it. The three roles stay the same.

## Request flow

```text
HTML page (View)
  -> JavaScript fetch()
  -> backend/public/index.php   (single entry point)
  -> backend/routes/api.php     (which controller and method?)
  -> Controller
  -> Model
  -> MySQL
  -> back to the Controller, which sends JSON
  -> JavaScript updates the page
```

## Backend folders

```text
backend/
├── config/        database settings (local.php is not in Git)
├── controllers/   one class per area, e.g. HealthController.php
├── core/          shared helpers: Database.php, JsonResponse.php
├── models/        one class per area, e.g. Health.php
├── public/        index.php, the single entry point
└── routes/        api.php, the list of API routes
```

## Frontend responsibilities

- `frontend/pages/`: actual HTML pages
- `frontend/assets/js/core/`: shared helpers such as API client/config
- `frontend/assets/js/features/`: reusable feature logic
- `frontend/assets/js/pages/`: page entry scripts
- `frontend/assets/css/components/`: reusable styles
- `frontend/assets/css/pages/`: page-specific styles

## Domain names

Name controllers and models after the data, not the user role.

Preferred:
`controllers/OrderController.php` and `models/Order.php`

Avoid separate customer/admin/rider/restaurant copies of the order logic.

Likely areas:
Auth, Accounts, Addresses, Restaurants, Zones, Settings, Menu, Inventory, Cart, Checkout, Orders, Delivery, Delivery Problem Reports, Audit Schedules.
