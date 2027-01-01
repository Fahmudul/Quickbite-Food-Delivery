# QuickBite SRS v1.3

Text copy of `QuickBite_SRS_v1.3.docx`, so everyone can read it in the repo.

AMERICAN INTERNATIONAL UNIVERSITY-BANGLADESH

CSC 3215  •  WEB TECHNOLOGIES

SOFTWARE REQUIREMENTS
SPECIFICATION

QuickBite

Online Food Ordering & Delivery Management Platform

| Document information | Details |
|---|---|
| Version | 1.3 — smaller MVP scope; rider delivery problem reports are now full CRUD; later features moved to Section 7 |
| Date | 1 January 2027 |
| Document status | Draft for team and faculty review |
| User roles | Customer • Restaurant Manager • Delivery Rider • Administrator • Auditor |
| Technology | HTML, CSS, JavaScript, PHP, MySQL (without application frameworks) |
| Internal target | 15 December 2026 (planning target; faculty defense date not confirmed) |
| Database/ER design | To be designed and explained by the project team lead; not included in this SRS |

### Purpose

This document explains what QuickBite must do in straightforward language. It is a shared guide for implementation, testing, faculty discussion, and splitting work into Trello tasks.

Scope note: The requirements below describe a university demonstration project—not a production food-delivery service. We will prioritize a complete working journey over unnecessary extra features.

## How to read this SRS

Each requirement has a short ID (such as FR-01). A team member can use that ID in a Trello task, code review, or test case. No advanced software-engineering terminology is required to understand the expected behavior.

| Label | Meaning |
|---|---|
| P0 / Must Have | Required for the approved MVP and final demonstration. |
| Coming Soon | Planned for a later version. The page or button may be visible but disabled, and is not part of this version. |
| FR | Functional Requirement: an action or behavior the system must support. |
| NFR | Non-Functional Requirement: an expectation about security, usability, or system quality. |
| Pending validation | A small technical detail we must confirm before final implementation; not permission to add new features. |

## 1. Project overview

### 1.1 Purpose and objectives

QuickBite is a web-based platform where customers order food from independent restaurants and delivery riders deliver those orders. Restaurants manage their food menus and preparation, administrators manage platform approvals, delivery assignments, and delivery problems, and auditors schedule and record restaurant audits.

- Let customers discover restaurants serving their selected delivery zone, order food, and track delivery.

- Let restaurant managers maintain menu items, food quantity, service zones, and preparation status.

- Let delivery riders handle assigned pickups, deliveries, Cash on Delivery collection, and delivery problem reports.

- Let administrators approve restaurant/rider accounts, manage service zones and rider assignments, and resolve delivery problems.

- Let auditors schedule restaurant audits, record their results, and review each restaurant’s audit history.

### 1.2 Technology and project constraints

- Frontend: raw HTML, CSS, and JavaScript; no frontend frameworks or prebuilt component frameworks.

- Backend: raw PHP; database: MySQL. Backend and database must not be replaced with other technologies.

- Third-party services are not needed in this version. Online payment and email are Coming Soon.

- There are five team members; everyone should have opportunities to work with PHP and MySQL.

- The team lead will design the database and ER diagram and explain the design to the rest of the team.

- Follow the faculty policy limiting AI-assisted development and use the documentation as a team-reviewed learning reference.

- Target a complete, demonstrable project before the late-December final examination period.

### 1.3 Key product boundaries

QuickBite supports many independent restaurants, but one customer order contains items from only one restaurant. Each restaurant has exactly one manager account. The system has five application roles and a platform-wide fixed delivery fee.

## 2. User roles and access

| Role | Main purpose | Examples of distinct work |
|---|---|---|
| Customer | Find food and place orders | Browse restaurants; manage addresses; manage a cart; place COD orders; track/cancel orders. |
| Restaurant Manager | Run one approved restaurant | Manage menu/stock; control new orders; prepare orders; manage service zones. |
| Delivery Rider | Deliver assigned orders | Go online/offline; confirm pickup; complete delivery and COD collection; create, view, edit, and delete delivery problem reports. |
| Administrator | Oversee the platform | Approve applicants; manage zones and fixed fee; assign riders; cancel orders; resolve delivery problems. |
| Auditor | Check restaurant quality | Create, view, edit, and delete audit schedules; record audit results; review restaurant audit history. |

Every role must have at least three different role-specific features, in addition to the shared features below. This follows the course proposal requirement.

### 2.1 Features shared by all roles

- Log in, log out, and reset a forgotten password.

- View, edit, and remove permitted profile details, including the profile image.

- Access a separate dashboard appropriate for the user’s role.

- Access only the data and actions allowed for that role.

Account creation differs by role: customers register directly; restaurant managers and riders apply and wait for administrator approval. Administrator and Auditor accounts are created during project setup (not through public registration).

## 3. Functional requirements (Must Have / P0)

The following are the agreed behaviors the team should implement. Details that affect the database can be decided by the team lead during database design without changing the user-visible requirements.

### 3.1 Accounts and approvals

#### FR-01  Customer registration    [P0]

Visitors can create customer accounts using required basic details. Account details must be validated before saving.

#### FR-02  Restaurant and rider applications    [P0]

A prospective restaurant manager can submit a restaurant application; a prospective rider can submit a rider application. Both start as Pending and cannot perform operational tasks until approved. Pending and rejected applicants see their application status when they try to log in.

#### FR-03  Administrator approval    [P0]

Administrators can view pending restaurant/rider applications, approve or reject them, and record a reason for rejection. Applicants see the decision, and the reason if rejected, when they log in.

#### FR-04  Authentication and profiles    [P0]

Users can log in, log out, change their password, reset a forgotten password, and view/edit/remove permitted profile details (including photo). Each role has its own dashboard. A reset uses a single-use link that expires. Because email is Coming Soon, the link is written to a private log file on the server for the demonstration.

### 3.2 Restaurants, delivery zones, and addresses

#### FR-05  Supported delivery zones    [P0]

Administrators maintain the active list of supported delivery zones. Customers cannot choose unsupported zones. Restaurant managers may select multiple zones only from this list.

#### FR-06  Restaurant profile and coverage    [P0]

Each approved restaurant has one manager. That manager can edit restaurant details and choose the supported zones where the restaurant serves customers.

#### FR-07  Customer saved addresses    [P0]

Customers can create, edit, remove, and choose multiple addresses, each tied to a valid delivery zone. An order keeps its own copy of the selected address even if the saved address later changes.

#### FR-08  Restaurant discovery    [P0]

Customers can browse available restaurants and menus relevant to a selected supported zone. Closed restaurants may remain visible but cannot accept new orders.

#### FR-09  Restaurant order-acceptance control    [P0]

Managers can set a restaurant to Accepting Orders, Stopping New Orders, or Closed. Both Stopping New Orders and Closed block every new order. Already accepted orders continue.

#### FR-10  Fixed delivery fee    [P0]

The Administrator can configure one fixed delivery fee for the platform. The same fee applies to all supported zones; checkout displays it clearly.

### 3.3 Menu, inventory, and cart

#### FR-11  Menu management    [P0]

Restaurant managers can add and edit menu items with name, description, price, image, category, and quantity. They can hide/disable an item so it cannot be ordered.

#### FR-12  Food availability    [P0]

Customers see Available or Unavailable, not internal stock quantities. The manager controls manual availability; a hidden, unavailable, or out-of-stock item cannot be added to the cart.

#### FR-13  Single-restaurant cart    [P0]

A cart holds items from one restaurant only. If a customer switches restaurants, QuickBite asks for confirmation before replacing their existing cart. Each cart item has a quantity and optional special instructions; paid add-ons and variants are excluded. Customers can add, view, change, and remove cart items. The cart does not hold stock or prices; both are checked again when the order is placed.

#### FR-17  Availability changes    [P0]

Hiding a food item, running out of stock, or stopping new orders blocks new orders, including items already in a cart. Existing accepted orders are not changed.

### 3.4 Checkout, orders, and payments

#### FR-18  Checkout validation    [P0]

Before creating an order, PHP checks the cart, the saved address, restaurant coverage and status, item availability, stock, current prices, and the fixed delivery fee. The payable amount is calculated on the server. If an item has sold out or the total has changed, the customer sees a clear message before ordering.

#### FR-19  Cash on Delivery checkout    [P0]

A valid checkout creates one automatically accepted order and reduces the stock in the same database transaction. Payment remains unpaid until the assigned rider confirms cash collection at delivery. Online payment is shown as Coming Soon and cannot be selected.

#### FR-23  Automatic acceptance    [P0]

QuickBite accepts a valid COD checkout immediately. The restaurant then starts preparation; manual routine Accept/Reject is not required.

#### FR-24  Cancellation permission    [P0]

A customer may cancel an Accepted order until the restaurant marks it Preparing. Administrators may cancel orders before rider pickup and must record a reason. Normal cancellation is not allowed after pickup.

#### FR-25  Inventory restoration on cancellation    [P0]

If an order is cancelled before preparation starts, return its ordered quantities to available inventory once. If preparation has started, do not automatically return them to stock.

#### FR-26  Order history and status tracking    [P0]

Customers can view current and previous orders. While an order is active, plain JavaScript requests its latest status from a PHP endpoint about every 10–15 seconds; no GPS tracking is needed.

### 3.5 Food preparation and delivery

#### FR-27  Restaurant preparation workflow    [P0]

Restaurant managers view automatically accepted orders, mark them Preparing, and later Ready for Pickup. Preparation and rider assignment can happen independently after acceptance.

#### FR-28  Rider availability    [P0]

Approved riders manually set Online/Offline. A rider with an active assignment is considered Busy automatically and cannot receive another active delivery.

#### FR-29  Administrator rider assignment    [P0]

After order acceptance, administrators assign one available, approved rider. They can change the assigned rider before pickup if necessary. Assignments after pickup are outside scope.

#### FR-30  Pickup and completion    [P0]

Only the assigned rider may confirm pickup, and only after the restaurant marks the order Ready for Pickup. The rider later completes the delivery; for COD, they must also confirm cash collection. The system records the order as Delivered and frees the active assignment.

#### FR-31  Delivery problem reports    [P0]

After pickup, the assigned rider can create a delivery problem report with a problem type and details. Riders can view their own reports, and can edit or delete a report only while it is Open. The administrator reviews an Open report and either closes it so the delivery continues, or marks the delivery Failed with a reason. The report is then Resolved and locked. A report alone does not change the order.

### 3.6 Requirements moved to Coming Soon

FR-14, FR-15, FR-16, FR-20, FR-21, FR-22, FR-32, and FR-33 from SRS v1.2 are not part of this version. They covered cart reservations, online payment, emails, and refunds, and are listed in Section 7. Their numbers are not reused.

### 3.7 Restaurant audits

#### FR-34  Create audit schedule    [P0]

Auditors can create an audit schedule with a title, audit type, restaurant, date and time, and optional notes. Audit types are Hygiene & Food Safety, Menu & Pricing, Service Quality, and Documents & Compliance. The restaurant is selected from a dropdown of approved restaurants, and the date and time must be in the future. A new schedule starts as Scheduled.

#### FR-35  View audit schedules    [P0]

Auditors can view the list of audit schedules, open the details of one audit, and filter the list by status and restaurant.

#### FR-36  Update audit schedule    [P0]

Auditors can edit the title, type, restaurant, date and time, and notes of an audit only while it is Scheduled. The same validation rules apply as when creating it.

#### FR-37  Delete audit schedule    [P0]

Auditors can delete an audit only while it is Scheduled. QuickBite asks for confirmation before deleting it.

#### FR-38  Record audit result    [P0]

Auditors can mark a Scheduled audit as Completed with a result (Pass, Needs Improvement, or Fail) and remarks, or as Cancelled with a reason.

#### FR-39  Restaurant audit history    [P0]

Auditors can view approved restaurants with their last audit result and next scheduled audit, and open the past and upcoming audits of one restaurant. This view is read-only.

## 4. Main user journeys (simple walkthroughs)

### 4.1 Customer orders using COD

1.  Customer selects an active delivery zone and a restaurant serving that zone.

2.  Customer adds food to the cart. Nothing is reserved yet.

3.  Customer chooses a saved address, reviews the fixed delivery fee, and selects COD.

4.  QuickBite checks stock, prices, and address, reduces the stock, and automatically accepts one order.

5.  Restaurant prepares the food; administrator assigns an available rider.

6.  Rider confirms pickup when food is ready, delivers it, and records cash collection.

7.  Customer sees Delivered in the order tracking page.

### 4.2 Rider reports a delivery problem

1.  After pickup, the rider creates a report with a problem type and details.

2.  The rider can edit the report, or delete it if it was a mistake, while it is Open.

3.  Administrator opens the report and decides what happens.

4.  If the problem is solved, the administrator closes the report and the delivery continues.

5.  If delivery is not possible, the administrator marks it Failed with a reason, and the rider becomes free.

### 4.3 Restaurant or rider registration

1.  Applicant fills in the proper registration form.

2.  Application is saved as Pending.

3.  Administrator approves or rejects it.

4.  Approved applicant may log in and use their dashboard. A rejected applicant sees the reason at login.

### 4.4 Auditor schedules and completes an audit

1.  Auditor logs in and opens the Auditor dashboard.

2.  Auditor creates a schedule by choosing an approved restaurant, audit type, and future date and time.

3.  If plans change, the auditor edits or deletes the schedule while it is still Scheduled.

4.  After the audit, the auditor records the result and remarks; the audit becomes Completed and is locked.

5.  The result appears in that restaurant’s audit history.

## 5. Core business rules at a glance

| ID | Business rule |
|---|---|
| BR-01 | One customer order contains food from one restaurant only. |
| BR-02 | Only approved restaurants and riders can operate. |
| BR-03 | Customers choose supported delivery zones; restaurants choose from those same zones. |
| BR-07 | The order total is always calculated by the server. |
| BR-08 | Placing an order twice by accident creates only one order. |
| BR-09 | Valid COD orders are accepted automatically. |
| BR-10 | Customer cancellation ends when preparation begins; no ordinary cancellation after pickup. |
| BR-11 | Only pre-preparation cancellations restore inventory automatically. |
| BR-12 | A rider can have at most one active delivery assignment. |
| BR-13 | Rider pickup requires Ready for Pickup; COD payment is collected on completion. |
| BR-14 | Hiding an item or stopping new orders blocks new orders but does not change accepted orders. |
| BR-15 | Historical orders retain item price and delivery-address snapshots. |
| BR-16 | Only approved restaurants can be selected for an audit. |
| BR-17 | Only Scheduled audits can be edited or deleted; Completed and Cancelled audits are locked. |
| BR-18 | An audit result never changes a restaurant’s status, menu, or orders automatically. |
| BR-19 | A rider can edit or delete only their own Open problem reports; Resolved reports are locked. |

## 6. Quality expectations (non-functional requirements)

#### NFR-01  Basic security    [P0]

Passwords are stored using PHP password hashing, not plain text. PHP sessions protect login. Server-side checks ensure one role cannot access another role’s records or actions.

#### NFR-02  Input and database safety    [P0]

Validate required inputs on the server; use prepared SQL queries; protect state-changing forms/requests against cross-site request forgery (CSRF). Images/uploads must be checked before storing.

#### NFR-03  Data consistency    [P0]

Stock cannot become negative; duplicate actions cannot create extra orders, restore stock twice, or assign a rider twice. Related database updates should succeed or fail together.

#### NFR-04  Readable user experience    [P0]

Forms explain required fields; errors are written in simple language; users see clear order statuses, payment statuses, and sold-out messages.

#### NFR-05  Responsive layout    [P0]

The main customer flow and role dashboards should be usable on a typical laptop and mobile screen without broken layouts. This is a quality goal, not a requirement for a mobile app.

#### NFR-06  Browser and environment compatibility    [P0]

Run in modern Chrome/Edge and a PHP + MySQL development environment used by the team. The demo must not depend on paid production services.

#### NFR-07  Basic fault handling    [P0]

Failed requests show useful feedback rather than a blank page. Order and inventory updates must not be incorrectly marked successful on a failure.

#### NFR-08  Maintainable teamwork    [P0]

Organize files consistently and use understandable function names, comments for complicated logic, and GitHub branches/PRs for team integration.

## 7. Coming Soon (not part of this version)

| Feature | Status | Description |
|---|---|---|
| Restaurant ratings and reviews | Coming Soon | After an order is delivered, the customer can leave a 1–5 star rating and optional written review; one review per delivered order. Restaurant lists may show average rating. |
| Online payment and refunds | Coming Soon | Sandbox online payment with a protected payment window and retry, and refund handling for paid orders. |
| Cart reservation | Coming Soon | Hold stock and prices for 15 minutes, with a timer and Reserve Again after it expires. |
| Email notifications | Coming Soon | Emails for application decisions, confirmed orders, deliveries, and password resets. |
| Administrator analytics | Coming Soon | Basic platform dashboard figures: total orders, delivered orders, delivered-order sales value, registered restaurants and riders, and counts of orders by status. |
| Restaurant Manager analytics | Coming Soon | For their own restaurant only: total orders, food sales from delivered orders (excluding delivery fees), most ordered menu items, and delivered/cancelled order counts. |
| Delivery Rider statistics | Coming Soon | Simple dashboard counters showing the rider’s completed and failed deliveries. No separate analytics page or advanced reports. |

These features are not built in this version. Where a page or button already exists, it is disabled and labelled Coming Soon, and it must never show fake data.

## 8. Out-of-scope features

- Live GPS rider tracking, map routing, or automatic dispatch algorithms.

- Checkout from multiple restaurants in one order.

- Restaurant scheduled opening hours, ingredient-level inventory, food sizes/paid add-ons.

- Real-money payment processing or refund transfers.

- Multiple managers for one restaurant or one manager controlling multiple restaurants.

- AI recommendations, chatbots, live chat, loyalty points, coupons, or advanced analytics/forecasting.

- Customer delivery PIN/OTP verification and rider-to-rider handover after pickup.

## 9. Open technical decisions (do not delay core tasks)

| Topic | What remains to confirm | Temporary plan |
|---|---|---|
| Password reset link | How does the user receive the link without email? | Write it to a private log file for the demonstration. Replace with email later. |
| Demo configuration | Initial fee and sample delivery zones. | Keep them configurable; use test data agreed by team. |

The scope of this version is frozen. These items refine the agreed requirements; they are not an invitation to add new modules.

## 10. Demonstration and acceptance checklist

The following checks are enough to demonstrate the key workflows in a 30–40 minute faculty defense. More detailed tests can be tracked separately in Trello.

| Check | What the faculty should see |
|---|---|
| Account & role access | Customer can register/login; manager/rider requests need admin approval; five dashboards are role-specific. |
| Restaurant setup | A manager configures menu items, quantity, and delivery zones; the restaurant is visible in matching zones. |
| Stock control | Two customers ordering the last item at the same time: only one order succeeds, and the other customer sees a sold-out message. |
| Checkout | A customer can complete a COD order with a saved address and fixed delivery fee. |
| Kitchen & rider | Restaurant moves Accepted → Preparing → Ready; admin assigns rider; rider picks up and delivers. |
| Order tracking | Customer sees status updates without manually refreshing the page. |
| Cancellation | Customer can cancel before preparation, and the system restores stock correctly. |
| Delivery problem reports | Rider creates, edits, and deletes an Open report; administrator closes one or marks the delivery Failed, and it is then locked. |
| Availability controls | Stopping New Orders or Closed blocks new orders, while accepted orders continue. |
| Coming Soon features | Online payment, refunds, and analytics are clearly disabled and show no fake data. |
| Restaurant audits | Auditor creates, edits, and deletes a schedule; records an audit result; the result appears in the restaurant’s audit history. |

## 11. Deliverables and responsibilities

| Deliverable | Owner / next action |
|---|---|
| SRS v1.3 | Entire team reviews this document; team lead resolves wording or scope conflicts. |
| Database schema and ER diagram | Team lead designs it personally, then explains the entities and relationships to all team members. |
| Use-case diagram | Prepare using the five roles and the finalized P0 requirements. |
| Tentative UI screens (Figma/Sketch) | Prepare designs for key customer, manager, rider, administrator, and auditor screens. |
| Trello backlog | Convert FR IDs and demonstration checklist into small assignable tasks with acceptance criteria. |
| Implementation | Every member contributes frontend plus PHP/MySQL work according to skill and guidance. |
| Testing and defense | Team demonstrates working end-to-end flows; each member can explain the module they implemented. |

## 12. Simple glossary

| Term | Simple meaning |
|---|---|
| MVP | Minimum Viable Product: the smallest complete version we are committed to demonstrating. |
| Soft delete | Hiding or switching off a record instead of removing it, because older records still refer to it. |
| Atomic update | Related database changes that either all succeed or all fail, such as creating an order and reducing its stock. |
| Order snapshot | A saved copy of item names, prices, and address inside an order, so later changes do not affect it. |
| Delivery problem report | A rider’s record of something that stopped or delayed a delivery. |
| Role-based access | Users can do only the actions allowed for their role. |
| Polling | JavaScript asks the PHP backend for the newest order status at regular intervals. |
| Audit schedule | A planned restaurant check with a type, date, and time. |
| Audit result | The recorded outcome of a completed audit: Pass, Needs Improvement, or Fail. |
