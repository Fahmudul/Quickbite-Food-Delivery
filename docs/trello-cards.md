# Trello cards

Copy of the QuickBite board, 1 January 2027. If a card and the SRS disagree, the SRS wins. Coming Soon features have no card here.

## QB-DEV-001 — Set up shared PHP project structure

Owner: Yusha Ahmed

**Objective**

Set up the shared raw-PHP project structure that all QuickBite modules will use.

**Scope**

- Create a clear folder structure for shared includes, role pages, assets and reusable PHP helpers.
- Add shared session/bootstrap loading and common configuration entry points.
- Keep the structure compatible with raw HTML, CSS, JavaScript, PHP and MySQL only.

**Acceptance Criteria**

- Project runs from the agreed local environment without framework dependencies.
- Shared files can be reused across Customer, Restaurant Manager, Rider and Admin modules.
- No secrets are hard-coded in committed source files.

**Dependencies / Notes**

- Foundation task for most backend work.
- Coordinate paths/configuration with QB-DEV-003.

**SRS:** NFR-06, NFR-08.

## QB-DEV-002 — Design QuickBite ER diagram and database schema

Owner: Fahmudul Hassan Siam

**Objective**

Design the QuickBite ER diagram and final relational database structure for the approved MVP.

**Scope**

- Model users/roles, restaurants, restaurant zones, menu items and stock, addresses, carts, orders, rider assignments, delivery problem reports and audit schedules.
- Include key relationships, uniqueness rules and status fields required by the SRS.
- Keep Coming Soon features (online payment, cart reservation, emails, ratings and analytics) out of the schema.

**Acceptance Criteria**

- ERD covers all mandatory entities and relationships without unnecessary tables.
- One manager maps to one restaurant; restaurants can serve multiple zones.
- Orders keep copies of item names, prices, delivery fee and address.
- Design supports safe stock updates and one active delivery per rider.

**Dependencies / Notes**

- Must be finalized before QB-DEV-003.
- Source of truth for database-heavy tickets.

**SRS:** FR-01–FR-39, except the Coming Soon ones (FR-14–FR-16, FR-20–FR-22, FR-32, FR-33); BR-01–BR-19; NFR-03.

## QB-DEV-003 — Create MySQL schema and shared database connection

Owner: Fahmudul Hassan Siam

**Objective**

Create the MySQL schema and reusable PHP database connection based on the approved ERD.

**Scope**

- Create tables, foreign keys, indexes and constraints from QB-DEV-002.
- Add a shared PHP database connection using the agreed configuration approach.
- Seed only minimal reference data needed for development where useful.

**Acceptance Criteria**

- Schema imports successfully into MySQL.
- Required foreign keys/unique constraints are enforced.
- PHP can connect and execute parameterized queries.
- Connection errors fail safely without exposing credentials.

**Dependencies / Notes**

- Requires QB-DEV-002.
- Foundation for all persistence features.

**SRS:** NFR-02, NFR-03.

## QB-DEV-004 — Implement shared registration and login

Owner: Raiyan Mehedi

**Objective**

Implement shared customer registration and role-aware login from UI through PHP authentication.

**Scope**

- Frontend: build AUTH-01 Login and AUTH-02 Customer Registration from Figma.
- Backend: validate registration/login, hash passwords, authenticate credentials, create sessions, redirect users by role, and securely log users out by destroying their session.
- Database: read/write account records and enforce unique identity fields.

**Figma Reference**

**Page:** 01 — Shared & Auth

- AUTH-01 / Login
- AUTH-02 / Customer Registration

**Acceptance Criteria**

- Valid customer registration creates an account; duplicate/invalid input is rejected.
- Passwords are stored hashed and never returned to the browser.
- Valid login creates an authenticated session; invalid credentials show a safe error.
- Pending or Rejected applicants see their application status, and the reason if rejected, instead of logging in.
- Logged-in users reach the correct role area.
- Server-side validation is authoritative.
- Logout invalidates the authenticated session and blocks reuse of protected pages.

**Dependencies / Notes**

- Requires QB-DEV-001 and QB-DEV-003.
- Restaurant Manager and Rider application registration are handled in QB-DEV-009 and QB-DEV-010.

**SRS:** FR-01, FR-04; NFR-01, NFR-02.

## QB-DEV-005 — Implement account profile management

Owner: Md. Ehatesam Haider

**Objective**

Implement shared account profile management for authenticated users.

**Scope**

- Frontend: build the shared Profile Management UI.
- Backend: allow the signed-in user to view/edit allowed fields, manage profile picture and delete their own account.
- Enforce ownership and safe file validation for profile images.

**Figma Reference**

**Page:** 01 — Shared & Auth

- AUTH-07 / Profile Management

**Acceptance Criteria**

- User can view and update only their own profile.
- Invalid image/file input is rejected safely.
- Profile changes persist and reload correctly.
- Account deletion requires an explicit action and prevents access afterward.

**Dependencies / Notes**

- Requires authentication from QB-DEV-004 and database access from QB-DEV-003.

**SRS:** FR-04; NFR-02.

## QB-DEV-006 — Implement password reset flow

Owner: Md. Ehatesam Haider

**Objective**

Implement the password-reset flow without email.

**Scope**

- Frontend: build Forgot Password and Reset Password screens.
- Backend: issue secure, time-limited reset tokens, validate them and update the password.
- Write the reset link to a private server log file for the demonstration, because email is Coming Soon. Never show the link on the page.

**Figma Reference**

**Page:** 01 — Shared & Auth

- AUTH-05 / Forgot Password
- AUTH-06 / Reset Password

**Acceptance Criteria**

- Known accounts can request a reset without exposing whether an email exists.
- Reset token is single-use or invalid after successful reset and expires safely.
- New password is validated and stored hashed.
- The log file cannot be opened from a browser and is not committed to Git.
- Invalid/expired token is rejected with a clear message.

**Dependencies / Notes**

- Requires QB-DEV-001, QB-DEV-003 and QB-DEV-004.

**SRS:** FR-04; NFR-01.

## QB-DEV-007 — Build shared role-based navigation and dashboard layouts

Owner: Md. Ehatesam Haider

**Objective**

Build the shared role-based navigation and dashboard layout patterns used across QuickBite.

**Scope**

- Frontend: implement the approved Customer header and Manager/Rider/Admin sidebar/dashboard shells.
- Show only navigation relevant to the authenticated role, including the Auditor menu.
- Disable the Refunds and Analytics links and label them Coming Soon.
- Reuse the Design System styles/components consistently.

**Figma Reference**

**Pages:**

- 00 — Design System
- 02 — Customer → CUST-01 / Restaurant Discovery (Customer dashboard/home and navigation)
- 03 — Restaurant Manager → RM-01 / Dashboard
- 04 — Delivery Rider → RIDER-01 / Dashboard & Availability
- 05 — Administrator → ADMIN-01 / Dashboard

**Acceptance Criteria**

- Each role sees only its intended navigation.
- Shared layout is visually consistent with Figma.
- Restricted links/pages remain protected by backend authorization, not only hidden in UI.

**Dependencies / Notes**

- Requires QB-DEV-004 for authenticated role/session context.
- Analytics and refunds are Coming Soon.

**SRS:** FR-04; NFR-04, NFR-05.

## QB-DEV-008 — Implement admin delivery-zone management

Owner: Hamza Bin Masud

**Objective**

Allow Administrators to manage the predefined delivery zones used by customers and restaurants.

**Scope**

- Frontend: zone list plus Add/Edit Zone UI.
- Backend: create/edit zones and toggle Active/Inactive state.
- Database: persist zone records and protect referenced historical data.

**Figma Reference**

**Page:** 05 — Administrator

- ADMIN-06 / Delivery Zone Management

**Acceptance Criteria**

- Admin can add and edit zones.
- Inactive zones cannot be chosen for new addresses or restaurant coverage.
- Existing orders remain valid when a zone is later disabled.
- Non-admin users cannot modify zones.

**Dependencies / Notes**

- Requires QB-DEV-003.
- Used by QB-DEV-012, QB-DEV-016 and QB-DEV-017.

**SRS:** FR-05; BR-03.

## QB-DEV-009 — Implement restaurant self-registration and admin approval

Owner: Raiyan Mehedi

**Objective**

Implement Restaurant Manager self-application and Administrator approval/rejection.

**Scope**

- Frontend: manager application, Admin application list and review screens.
- Backend: create applications with Pending status; allow Admin Approve/Reject with authorization checks and require a stored reason when rejecting.
- On approval, enable the manager/restaurant to continue setup.

**Figma Reference**

- 01 — Shared & Auth → AUTH-03 / Restaurant Manager Application
- 05 — Administrator → ADMIN-02 / Restaurant Applications
- 05 — Administrator → ADMIN-03 / Restaurant Application Review

**Acceptance Criteria**

- New manager application starts Pending.
- Only Admin can approve/reject.
- Rejected applicants cannot operate a restaurant.
- Approved applicants can access restaurant setup/management.
- Rejection requires a non-empty reason recorded with the application; approval does not require one.
- Applicant sees the decision, and the reason if rejected, when they log in.

**Dependencies / Notes**

- Requires QB-DEV-003 and shared authentication foundation.

**SRS:** FR-02, FR-03; BR-02.

## QB-DEV-010 — Implement rider self-registration and admin approval

Owner: Md. Ehatesam Haider

**Objective**

Implement Rider self-application and Administrator approval/rejection.

**Scope**

- Frontend: Rider application, Admin rider application list and review screens.
- Backend: create Pending applications; allow authorized Admin approval/rejection and require a stored reason when rejecting.
- Approved riders can later control availability and receive assignments.

**Figma Reference**

- 01 — Shared & Auth → AUTH-04 / Rider Application
- 05 — Administrator → ADMIN-04 / Rider Applications
- 05 — Administrator → ADMIN-05 / Rider Application Review

**Acceptance Criteria**

- New Rider application starts Pending.
- Only Admin can approve/reject.
- Rejected riders cannot receive deliveries.
- Approved riders can use Rider functions.
- Rejection requires a non-empty reason recorded with the application; approval does not require one.
- Applicant sees the decision, and the reason if rejected, when they log in.

**Dependencies / Notes**

- Requires QB-DEV-003 and shared authentication foundation.

**SRS:** FR-02, FR-03; BR-02.

## QB-DEV-011 — Implement platform delivery fee settings

Owner: Hamza Bin Masud

**Objective**

Allow the Administrator to manage the single platform-wide fixed delivery fee.

**Scope**

- Frontend: build Delivery Fee Settings screen.
- Backend: read/update the configured fee and use it for new checkout calculations.
- Preserve each order's stored delivery-fee snapshot.

**Figma Reference**

**Page:** 05 — Administrator

- ADMIN-07 / Delivery Fee Settings

**Acceptance Criteria**

- Only Admin can change the fee.
- New checkouts use the latest configured fee.
- Existing orders keep their original stored fee.
- Client-submitted fee values are never trusted.

**Dependencies / Notes**

- Requires QB-DEV-003.
- Used by QB-DEV-021 and checkout/order creation.

**SRS:** FR-10, FR-18.

## QB-DEV-012 — Implement restaurant profile and delivery-zone coverage

Owner: Raiyan Mehedi

**Objective**

Allow a Restaurant Manager to maintain their restaurant profile and supported delivery zones.

**Scope**

- Frontend: Restaurant Profile & Coverage screen.
- Backend: update only the manager's own restaurant profile and selected active Admin-defined zones.
- Database: maintain restaurant-to-zone relationships.

**Figma Reference**

**Page:** 03 — Restaurant Manager

- RM-02 / Restaurant Profile & Coverage

**Acceptance Criteria**

- Manager can edit only their own restaurant.
- Manager can select multiple active zones.
- Restaurant needs at least one active zone to accept new orders.
- Invalid/inactive zone IDs are rejected server-side.
- Existing orders are unaffected by later coverage changes.

**Dependencies / Notes**

- Requires QB-DEV-008 and restaurant approval from QB-DEV-009.

**SRS:** FR-06; BR-03.

## QB-DEV-013 — Implement restaurant operating status controls

Owner: Raiyan Mehedi

**Objective**

Implement Restaurant Manager controls for whether the restaurant can receive new orders.

**Scope**

- Frontend: Operating Status screen.
- Backend: support exactly Accepting Orders, Stopping New Orders and Closed.
- Apply the status when an order is placed, while already accepted orders continue.

**Figma Reference**

**Page:** 03 — Restaurant Manager

- RM-06 / Operating Status

**Acceptance Criteria**

- Manager can change only their own restaurant status.
- Stopping New Orders and Closed both block every new order.
- The Manager Analytics page shows only a Coming Soon message.
- Existing accepted orders continue through fulfillment.
- No schedule-based opening/closing is introduced.

**Dependencies / Notes**

- Requires QB-DEV-012.
- Enforced in checkout and order placement (QB-DEV-021 and QB-DEV-022).

**SRS:** FR-09, FR-17; BR-14.

## QB-DEV-014 — Implement restaurant menu management

Owner: Raiyan Mehedi

**Objective**

Implement Restaurant Manager menu creation and maintenance for fixed-price items.

**Scope**

- Frontend: Menu Management and Add/Edit Menu Item screens.
- Backend: create/edit menu items, name, description, price, image, category and manual availability state.
- Enforce ownership so managers change only their own restaurant menu.

**Figma Reference**

**Page:** 03 — Restaurant Manager

- RM-03 / Menu Management
- RM-04 / Add or Edit Menu Item

**Acceptance Criteria**

- Manager can add/edit/enable/disable their own menu items.
- Name, category, price and other required fields are validated server-side.
- Saved category reloads correctly when editing; quantity is maintained separately in QB-DEV-015.
- Disabled items cannot be added to a cart or ordered.
- Disabling an item does not change orders that are already accepted.
- No variants, paid add-ons or ingredient customization are added.

**Dependencies / Notes**

- Requires QB-DEV-012 and QB-DEV-003.
- Quantity management is handled in QB-DEV-015.

**SRS:** FR-11, FR-12, FR-17.

## QB-DEV-015 — Implement menu quantity inventory management

Owner: Raiyan Mehedi

**Objective**

Implement Restaurant Manager quantity-based inventory control for menu items.

**Scope**

- Frontend: build RM-05 Inventory Management.
- Backend: allow the manager to update quantities for their own menu items.
- Database: save stock safely while customers are placing orders.
- Customers see only Available/Unavailable, never exact quantities.

**Figma Reference**

**Page:** 03 — Restaurant Manager

- RM-05 / Inventory Management

**Acceptance Criteria**

- Manager can update quantities only for their own items.
- Zero quantity makes the item unavailable for new orders.
- A stock change never overwrites stock taken by an order placed at the same moment.
- Quantity values are validated server-side.

**Dependencies / Notes**

- Requires QB-DEV-014 and QB-DEV-003.
- Stock is reduced when an order is placed, in QB-DEV-022.

**SRS:** FR-11, FR-12; NFR-03.

## QB-DEV-016 — Implement restaurant discovery and menu browsing by delivery zone

Owner: Fahmudul Hassan Siam

**Objective**

Let customers discover eligible restaurants for their selected delivery zone and browse their menus.

**Scope**

- Frontend: build Restaurant Discovery and Restaurant Menu screens.
- Backend: filter restaurants by approval/active state and selected supported zone; load menu availability.
- Revalidate restaurant/zone eligibility on server-side requests.

**Figma Reference**

**Page:** 02 — Customer

- CUST-01 / Restaurant Discovery
- CUST-02 / Restaurant Menu

**Acceptance Criteria**

- Customer sees restaurants serving the selected active zone.
- Closed restaurants may remain visible but cannot accept new orders; unapproved restaurants cannot operate.
- Menu shows item availability without exposing exact stock.
- Restaurant/menu IDs supplied by the browser are validated server-side.

**Dependencies / Notes**

- Requires QB-DEV-008, QB-DEV-012, QB-DEV-014 and QB-DEV-015.

**SRS:** FR-08, FR-12; BR-03.

## QB-DEV-017 — Implement customer saved delivery addresses

Owner: Fahmudul Hassan Siam

**Objective**

Allow customers to manage multiple saved delivery addresses linked to supported zones.

**Scope**

- Frontend: build CUST-05 Saved Addresses.
- Backend: add/edit/delete/select only the signed-in customer's addresses.
- Database: store each address with a valid active delivery-zone reference.

**Figma Reference**

**Page:** 02 — Customer

- CUST-05 / Saved Addresses

**Acceptance Criteria**

- Customer can create, edit and delete only their own addresses.
- New/updated addresses must reference an active supported zone.
- Invalid/tampered zone or address IDs are rejected.
- Deleting/changing a saved address does not alter historical order address snapshots.

**Dependencies / Notes**

- Requires QB-DEV-004, QB-DEV-008 and QB-DEV-003.

**SRS:** FR-07; BR-15.

## QB-DEV-018 — Implement single-restaurant shopping cart

Owner: Fahmudul Hassan Siam

**Objective**

Implement the customer shopping cart with the one-restaurant-per-order rule.

**Scope**

- Frontend: build CUST-03 Active Cart with quantity controls and optional special instructions.
- Backend: maintain one active restaurant per cart and validate cart ownership.
- When switching restaurants, show a clear confirmation before replacing the existing cart.
- Special instructions are free text and never change price.

**Figma Reference**

**Page:** 02 — Customer

- CUST-03 / Active Cart

**Acceptance Criteria**

- One cart cannot contain items from multiple restaurants.
- Quantity changes/removals update the correct cart item.
- Restaurant switching never silently discards the existing cart.
- Unavailable or sold-out items cannot be added. There is no cart timer.
- Server enforces cart ownership and restaurant consistency.
- No variants/add-ons engine is introduced.

**Dependencies / Notes**

- Requires QB-DEV-016.
- The cart does not hold stock or prices. Both are checked again in QB-DEV-021 and QB-DEV-022.

**SRS:** FR-13; BR-01.

## QB-DEV-021 — Implement checkout validation and order total calculation

Owner: Fahmudul Hassan Siam

**Objective**

Validate checkout eligibility and calculate the trusted final order total.

**Scope**

- Frontend: build CUST-06 Checkout.
- Backend: validate the cart, item availability and stock, customer address ownership, delivery zone, and restaurant coverage and status.
- Calculate the subtotal from current menu prices plus the current platform delivery fee.
- Show Online Payment as disabled with a Coming Soon label. Cash on Delivery is the only method.
- The expired-cart, payment-retry and payment-return pages show only a Coming Soon message.
- Never trust totals, prices, delivery fee or ownership IDs submitted by the browser.

**Figma Reference**

**Page:** 02 — Customer

- CUST-06 / Checkout

**Acceptance Criteria**

- An empty cart, a sold-out item or a restaurant that is not Accepting Orders cannot check out, and the message is clear.
- Address must belong to the customer and remain eligible for the restaurant.
- Server-calculated total matches current menu prices plus the configured fee.
- Unsupported/tampered IDs or amounts are rejected.
- If a price or the fee changed, the customer sees the new total before ordering.

**Dependencies / Notes**

- Requires QB-DEV-011, QB-DEV-012, QB-DEV-017 and QB-DEV-018.

**SRS:** FR-18; BR-07.

## QB-DEV-022 — Implement Cash on Delivery checkout and automatic order creation

Owner: Fahmudul Hassan Siam

**Objective**

Complete a valid Cash on Delivery checkout and create the order automatically as Accepted.

**Scope**

- Frontend: use Checkout and Order Confirmation screens for the COD path.
- Backend/Database: in one transaction, check the cart again, reduce the stock, create one order with item, price, address and fee copies, and empty the cart.
- Payment method is stored as COD and remains unpaid until the assigned rider confirms collection on completion.

**Figma Reference**

**Page:** 02 — Customer

- CUST-06 / Checkout
- CUST-08 / Order Confirmation

**Acceptance Criteria**

- Valid COD checkout creates exactly one Accepted order.
- When two customers order the last item at the same time, one order succeeds and the other customer sees a sold-out message.
- Order stores final price, fee and delivery-address snapshots.
- Duplicate submission does not create duplicate orders.
- Customer can immediately access the created order.

**Dependencies / Notes**

- Requires QB-DEV-021.
- Confirmation is shown on the page. Email is Coming Soon.

**SRS:** FR-19, FR-23; BR-08, BR-09.

## QB-DEV-026 — Implement customer order history and order details

Owner: Fahmudul Hassan Siam

**Objective**

Let customers view active/past orders and the details needed to understand each order.

**Scope**

- Frontend: build Current Order Tracking and Order History views.
- Backend: return only the signed-in customer's orders with stored item, price, address, payment and status information.
- Keep historical snapshots independent from later restaurant/menu/address changes.

**Figma Reference**

**Page:** 02 — Customer

- CUST-09 / Current Order Tracking
- CUST-10 / Order History

**Acceptance Criteria**

- Customer can access only their own orders.
- Current and past orders display the correct stored details/status.
- Historical order data does not change when menu prices or saved addresses are edited later.
- Terminal orders no longer require active tracking polling.

**Dependencies / Notes**

- Requires order creation from QB-DEV-022.

**SRS:** FR-26; BR-15.

## QB-DEV-027 — Implement customer and Admin cancellation with inventory restoration

Owner: Hamza Bin Masud

**Objective**

Implement customer and Administrator cancellation permissions and correct inventory restoration.

**Scope**

- Frontend: show customer Cancel Order only while Accepted on CUST-09; Admin Cancel Order and required reason on ADMIN-09.
- Backend/Database: customer may cancel their own Accepted order; Admin may cancel Accepted/Preparing/Ready before pickup and must record a non-empty reason. Enforce state checks atomically against preparation and pickup; release pre-pickup rider assignments.
- Restore inventory exactly once only when cancelled before Preparing; never auto-restore Preparing/Ready cancellations.
- The refund pages show only a Coming Soon message.

**Figma Reference**

**Page:** 02 — Customer

- CUST-09 / Current Order Tracking
- 05 — Administrator → ADMIN-09 / Order Administration (Admin cancellation)

**Acceptance Criteria**

- Customer can cancel only their own Accepted order.
- Admin can cancel Accepted, Preparing or Ready before pickup with a mandatory recorded reason; after Picked Up use failed-delivery flow.
- Preparing or later states reject customer cancellation.
- Cancellation and inventory restoration occur atomically and only once when pre-preparation; no automatic restore after preparation starts.
- Any pre-pickup rider assignment is released.
- COD orders need no refund.

**Dependencies / Notes**

- Requires order creation and stock handling from QB-DEV-022.
- Must remain race-safe with QB-DEV-028 Start Preparing.

**SRS:** FR-24, FR-25; BR-10, BR-11; NFR-03.

## QB-DEV-028 — Implement restaurant order preparation workflow

Owner: Raiyan Mehedi

**Objective**

Implement the Restaurant Manager preparation workflow for automatically Accepted orders.

**Scope**

- Frontend: build Current Orders and Order Details & Preparation screens.
- Backend: allow the owning restaurant to move Accepted → Preparing → Ready for Pickup.
- No routine restaurant Accept/Reject step is included.

**Figma Reference**

**Page:** 03 — Restaurant Manager

- RM-07 / Current Orders
- RM-08 / Order Details & Preparation

**Acceptance Criteria**

- Manager sees only orders for their own restaurant.
- Accepted can move to Preparing; Preparing can move to Ready.
- Invalid/skipped/backward transitions are rejected.
- Starting preparation prevents normal customer cancellation.
- Ready status enables rider pickup, but rider assignment may already exist.

**Dependencies / Notes**

- Requires order creation and restaurant ownership rules.
- Must be transaction-safe against QB-DEV-027 cancellation.

**SRS:** FR-23, FR-27; BR-09, BR-10.

## QB-DEV-029 — Implement rider Online/Offline and automatic Busy status

Owner: Md. Ehatesam Haider

**Objective**

Implement Rider Online/Offline control with Busy derived automatically from active assignment.

**Scope**

- Frontend: build availability/status area on RIDER-01.
- Backend: allow approved riders to set Online/Offline; derive Busy when an active delivery assignment exists.
- Rider may choose Offline while finishing an active delivery; this affects availability after completion.
- Delivery counters on the dashboard are replaced with a Coming Soon label.

**Figma Reference**

**Page:** 04 — Delivery Rider

- RIDER-01 / Dashboard & Availability

**Acceptance Criteria**

- Only approved riders can become available for assignment.
- Approved + Online + no active assignment = Available.
- Active assignment = Busy regardless of the selected Online state.
- Busy rider cannot receive another active delivery.
- After completion, rider becomes Available if still Online; otherwise Offline.

**Dependencies / Notes**

- Requires QB-DEV-010.
- Assignment state is created by QB-DEV-030.

**SRS:** FR-28; BR-12.

## QB-DEV-030 — Implement administrator rider assignment and pre-pickup reassignment

Owner: Hamza Bin Masud

**Objective**

Allow Administrators to manually assign, reassign or unassign eligible riders before pickup.

**Scope**

- Frontend: build Orders & Rider Assignment and Order Administration screens.
- The Administrator Analytics page shows only a Coming Soon message.
- Backend/Database: list only approved Online Available riders and enforce one active rider per order/rider.
- Assignment may occur after Accepted while preparation continues.
- Reassign/unassign is allowed only before pickup.

**Figma Reference**

**Page:** 05 — Administrator

- ADMIN-08 / Orders & Rider Assignment
- ADMIN-09 / Order Administration (rider assignment controls only; cancellation owned by QB-DEV-027)

**Acceptance Criteria**

- Admin manually selects the rider; no random/automatic assignment.
- Accepted, Preparing and Ready orders can be assigned.
- Busy/Offline/unapproved riders cannot be assigned.
- Concurrent assignment cannot give one rider two active deliveries or one order two active riders.
- Reassign/unassign is rejected after Picked Up.

**Dependencies / Notes**

- Requires QB-DEV-029 and existing Accepted orders.
- Pickup rules are enforced in QB-DEV-031.
- Admin Cancel Order on the same Figma screen belongs to QB-DEV-027, not this rider-assignment ticket.

**SRS:** FR-29; BR-12.

## QB-DEV-031 — Implement rider assigned-delivery view and pickup confirmation

Owner: Md. Ehatesam Haider

**Objective**

Let an assigned rider view the delivery and confirm pickup only after the restaurant marks it Ready.

**Scope**

- Frontend: build RIDER-02 Assigned Delivery.
- Backend: return only the signed-in rider's active assignment and validate pickup transition.
- Pickup changes the order from Ready for Pickup to Picked Up.

**Figma Reference**

**Page:** 04 — Delivery Rider

- RIDER-02 / Assigned Delivery — Ready for Pickup

**Acceptance Criteria**

- Rider cannot view/act on another rider's assignment.
- Assignment may exist before Ready, but pickup is rejected until Ready.
- Only the currently assigned rider can confirm pickup.
- Successful pickup is recorded once and prevents ordinary reassignment afterward.

**Dependencies / Notes**

- Requires QB-DEV-028 and QB-DEV-030.

**SRS:** FR-30; BR-13.

## QB-DEV-032 — Implement delivery completion and COD collection confirmation

Owner: Md. Ehatesam Haider

**Objective**

Complete a picked-up delivery and correctly handle COD cash confirmation.

**Scope**

- Frontend: build RIDER-03 Active Delivery — Complete Delivery.
- Backend/Database: allow only the assigned rider to complete a Picked Up order.
- Every order is COD, so completion requires explicit cash-collected confirmation.
- Completion atomically marks Delivered, closes the assignment and recalculates rider availability.

**Figma Reference**

**Page:** 04 — Delivery Rider

- RIDER-03 / Active Delivery — Complete Delivery

**Acceptance Criteria**

- Order must be Picked Up before completion.
- COD cannot complete without cash-collected confirmation.
- Duplicate completion is prevented.
- Successful completion marks Delivered and releases the rider assignment once.

**Dependencies / Notes**

- Requires QB-DEV-031 and QB-DEV-029.
- The customer sees Delivered on the tracking page. Email is Coming Soon.

**SRS:** FR-19, FR-30; BR-12, BR-13.

## QB-DEV-033 — Implement delivery problem reports (rider CRUD) and administrator resolution

Owner: Md. Ehatesam Haider (rider side) and Hamza Bin Masud (Administrator side)

**Objective**

Let riders create, view, edit and delete their own delivery problem reports, and let Administrators resolve them.

**Scope**

- Frontend: Rider problem-report page with a list, form, Edit and Delete (Ehatesam), and the Admin Delivery Problem Resolution screen (Hamza).
- Backend, rider side (Ehatesam): create, read, update and delete own reports.
- Backend, Administrator side (Hamza): close a report so the delivery continues, or mark the order Failed with a reason.
- COD remains unpaid on a failed delivery, and stock is not restored.
- No ordinary rider handoff/reassignment after pickup.

**Figma Reference**

- 04 — Delivery Rider → RIDER-04 / Report Delivery Problem
- 05 — Administrator → ADMIN-10 / Delivery Problem Resolution

**Acceptance Criteria**

- Only the assigned rider can create a report, and only after pickup and before the delivery ends.
- A report alone does not change the order.
- Riders see only their own reports, and can edit or delete them only while Open.
- Admin can close a report or mark the order Failed with a recorded reason. The report is then Resolved and locked.
- Post-pickup failure does not restore inventory.
- Marking the order Failed makes the rider free for another delivery.

**Dependencies / Notes**

- Pre-pickup unassign/reassign is handled in QB-DEV-030.
- No complex redelivery or rider-to-rider handoff workflow.

**SRS:** FR-31; BR-10, BR-11, BR-19.

## QB-DEV-034 — Implement automatic customer order-status tracking

Owner: Fahmudul Hassan Siam

**Objective**

Automatically refresh the customer's active order status without WebSockets or GPS tracking.

**Scope**

- Frontend: poll order status from CUST-09 using plain JavaScript approximately every 10–15 seconds.
- Backend: return the latest status only for the authenticated customer's order.
- Stop polling when the order reaches a terminal state.

**Figma Reference**

**Page:** 02 — Customer

- CUST-09 / Current Order Tracking

**Acceptance Criteria**

- Customer sees status changes without manual page refresh.
- Customer cannot poll another user's order.
- Polling stops for Delivered/Cancelled/terminal failed state.
- Temporary network failure shows/retries safely without corrupting displayed order data.
- No WebSockets, GPS or live map is added.

**Dependencies / Notes**

- Requires QB-DEV-026 and the order lifecycle tickets.

**SRS:** FR-26; NFR-04, NFR-07.

## QB-DEV-036 — Complete cross-role authorization and server-side validation review

Owner: Hamza Bin Masud

**Objective**

Perform a final cross-role authorization and server-side validation pass before MVP completion.

**Scope**

- Review Customer, Restaurant Manager, Rider, Admin and Auditor endpoints/pages for role and ownership enforcement.
- Validate IDs, state transitions and trusted server calculations even when browser input is tampered.
- Ensure direct URL/request access cannot bypass UI restrictions.
- Verify CSRF protection on all state-changing forms/requests, safe image upload validation, and prepared SQL statements.

**Acceptance Criteria**

- Customer can access only their own cart, addresses and orders.
- Restaurant Manager can modify only their own restaurant/menu/orders.
- Rider can act only on their own active assignment and their own Open problem reports.
- Admin-only actions reject non-admin requests.
- Auditor-only actions reject other roles.
- Invalid state transitions/tampered IDs are rejected safely.
- Sensitive errors do not expose credentials or unnecessary internals.
- Forged/missing CSRF tokens are rejected on state-changing requests; no SQL is constructed unsafely from user input.

**Dependencies / Notes**

- Run after the major role features are integrated.
- This is a security/validation review, not a replacement for validation inside each feature ticket.

**SRS:** FR-04; NFR-01, NFR-02, NFR-03.

## QB-DEV-037 — Polish responsive UI and shared user experience

Owner: Yusha Ahmed

**Objective**

Polish the mandatory QuickBite UI so all role screens are consistent, usable and reasonably responsive.

**Scope**

- Frontend-only cleanup of spacing, typography, forms, tables/cards, navigation and common feedback states.
- Follow the existing Design System and mandatory Figma pages.
- Implement responsive behavior for typical laptop and mobile widths without redesigning approved flows; 1440px Figma frames are desktop visual references, not fixed-width-only requirements.

**Figma Reference**

**Mandatory pages:**

- 00 — Design System
- 01 — Shared & Auth
- 02 — Customer
- 03 — Restaurant Manager
- 04 — Delivery Rider
- 05 — Administrator
- 06 — Auditor

**Acceptance Criteria**

- Mandatory screens follow the approved Figma structure and visual language.
- No obvious clipping, overlap or broken layout on a typical laptop and mobile screen.
- Shared buttons/inputs/status styles behave consistently.
- UI polish does not introduce new product features.

**Dependencies / Notes**

- Perform after feature UIs are implemented.
- Coming Soon labels look the same on every page.

**SRS:** NFR-04, NFR-05, NFR-06.

## QB-DEV-038 — Run end-to-end MVP integration testing and fix blocking defects

Owner: Fahmudul Hassan Siam

**Objective**

Run end-to-end MVP integration testing across the main QuickBite business flows and fix blocking defects.

**Scope**

- Test core happy paths and critical invalid paths across roles.
- Cover onboarding, zone/address eligibility, cart, COD checkout, preparation, rider assignment/pickup/delivery, delivery problem reports (create, edit, delete, resolve), cancellation, failed delivery, and the audit flow (create, edit, record result, view history).
- Fix defects that block the defense-ready MVP.

**Acceptance Criteria**

- Core COD flow works from customer checkout to Delivered.
- Coming Soon features are disabled and show no fake data.
- Ordering and cancellation do not corrupt stock, even when two customers order the last item.
- Role/ownership restrictions hold across major flows.
- Rider assignment and delivery state transitions respect business rules.
- No known blocker remains in the agreed defense scenario.

**Dependencies / Notes**

- Requires all mandatory feature tickets intended for the MVP.
- Record any non-blocking limitation clearly rather than hiding it.

**SRS:** NFR-01–NFR-08; Section 10 Demonstration Checklist.

## QB-DEV-039 — Prepare stable demo data and defense-ready project state

Owner: Md. Ehatesam Haider

**Objective**

Prepare stable demo data and a predictable defense-ready QuickBite project state.

**Scope**

- Create/seed representative accounts for Customer, Manager, Rider, Admin and Auditor.
- Prepare approved restaurants, zones, menus, inventory, delivery scenarios and sample audits.
- Include one Open and one Resolved delivery problem report.
- Document the minimal credentials/steps the team needs for the defense.

**Acceptance Criteria**

- Demo accounts and reference data load consistently.
- At least one clean COD end-to-end scenario is ready.
- Coming Soon features are not needed for the demo.
- Demo data does not depend on manually repairing broken records before presentation.

**Dependencies / Notes**

- Perform after integration testing is stable.
- Use test/demo credentials only; never real secrets.

**SRS:** Section 10 Demonstration Checklist; Section 11 Deliverables; NFR-06.

## QB-DEV-040 — Implement auditor schedule management

Owner: Yusha Ahmed

**Objective**

Allow Auditors to create, view, update and delete restaurant audit schedules.

**Scope**

- Frontend: Auditor sidebar navigation, dashboard, schedule list with filters, and Create/Edit Schedule form.
- Backend: Auditor login redirect and role check; create, read, update and delete schedule endpoints.
- Database: audit_schedules table linked to users and restaurants.

**Figma Reference**

**Page:** 06 — Auditor (new, to be designed)

- AUD-01 / Dashboard
- AUD-02 / Audit Schedules
- AUD-03 / Create or Edit Schedule

**Acceptance Criteria**

- Auditor can create a schedule with title, audit type, restaurant, date and time, and optional notes.
- Restaurant dropdown lists approved restaurants only.
- Required fields are validated and the date and time must be in the future.
- Auditor can view schedules and filter them by status and restaurant.
- Only Scheduled audits can be edited or deleted; delete asks for confirmation.
- Non-auditor users cannot access or modify schedules.

**Dependencies / Notes**

- Requires QB-DEV-002, QB-DEV-003, QB-DEV-004, QB-DEV-007 and QB-DEV-009.
- Auditor accounts are created during project setup, not by public registration.

**SRS:** FR-04, FR-34, FR-35, FR-36, FR-37; BR-16, BR-17; NFR-01, NFR-02.

## QB-DEV-041 — Implement audit result recording

Owner: Yusha Ahmed

**Objective**

Allow Auditors to close a scheduled audit by recording its result or cancelling it.

**Scope**

- Frontend: audit details page with Record Result and Cancel Audit actions.
- Backend: validate and save the Scheduled to Completed or Cancelled change.
- Database: store result, remarks, cancellation reason and completion time.

**Figma Reference**

**Page:** 06 — Auditor (new, to be designed)

- AUD-04 / Audit Details & Result

**Acceptance Criteria**

- Completing an audit requires a result (Pass, Needs Improvement or Fail) and remarks.
- Cancelling an audit requires a reason.
- Completed and Cancelled audits cannot be edited, deleted or reopened.
- Recording a result does not change the restaurant's status, menu or orders.

**Dependencies / Notes**

- Requires QB-DEV-040.

**SRS:** FR-38; BR-17, BR-18; NFR-02, NFR-03.

## QB-DEV-042 — Implement restaurant audit history

Owner: Yusha Ahmed

**Objective**

Allow Auditors to view the past and upcoming audits of each approved restaurant.

**Scope**

- Frontend: restaurant list with last result and next audit date, plus a history view for one restaurant.
- Backend: read-only endpoints for approved restaurants and their audits.

**Figma Reference**

**Page:** 06 — Auditor (new, to be designed)

- AUD-05 / Restaurant Audit History

**Acceptance Criteria**

- Only approved restaurants are listed.
- Each restaurant shows its last audit result and next scheduled audit, if any.
- History shows each audit's type, date, status, result and remarks.
- Restaurants without audits show a clear empty message.
- The page is read-only.

**Dependencies / Notes**

- Requires QB-DEV-040 and QB-DEV-041.

**SRS:** FR-35, FR-39; BR-16; NFR-01, NFR-04.
