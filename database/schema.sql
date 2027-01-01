-- QuickBite database schema (SRS v1.2, 21 tables)
-- Parent tables come first, so every foreign key points to a table that already exists.
-- To start again: DROP DATABASE quickbite_local; then import schema.sql and seeds.sql.

CREATE DATABASE IF NOT EXISTS quickbite_local
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE quickbite_local;

-- ============================================================
-- Users and settings
-- ============================================================

CREATE TABLE users (
  user_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role           ENUM('Customer','Restaurant Manager','Delivery Rider','Administrator','Auditor') NOT NULL,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(190) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  phone          VARCHAR(20)  NULL,
  photo_url      VARCHAR(255) NULL,
  account_status ENUM('Active','Disabled') NOT NULL DEFAULT 'Active',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE password_reset_tokens (
  token_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,          -- hash('sha256', $token), never the token itself
  expires_at DATETIME NOT NULL,
  used_at    DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users (user_id)
) ENGINE=InnoDB;

-- Always one row: setting_id can only be 1.
CREATE TABLE platform_settings (
  setting_id             TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  fixed_delivery_fee     DECIMAL(10,2) NOT NULL,
  payment_window_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  updated_by_admin_id    INT UNSIGNED NULL,
  updated_at             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by_admin_id) REFERENCES users (user_id),
  CONSTRAINT chk_settings_one_row CHECK (setting_id = 1),
  CONSTRAINT chk_settings_fee CHECK (fixed_delivery_fee >= 0)
) ENGINE=InnoDB;

-- ============================================================
-- Restaurants, zones, menu and audits
-- ============================================================

CREATE TABLE zones (
  zone_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  zone_name  VARCHAR(80) NOT NULL UNIQUE,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,     -- switch off instead of deleting
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE restaurants (
  restaurant_id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  manager_user_id         INT UNSIGNED NOT NULL UNIQUE,   -- one manager, one restaurant
  reviewed_by_admin_id    INT UNSIGNED NULL,
  name                    VARCHAR(120) NOT NULL,
  cuisine                 VARCHAR(80)  NULL,
  description             TEXT NULL,
  phone                   VARCHAR(20)  NOT NULL,
  address_text            VARCHAR(255) NOT NULL,
  approval_status         ENUM('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  rejection_reason        VARCHAR(500) NULL,
  order_acceptance_status ENUM('Accepting Orders','Stopping New Orders','Closed') NOT NULL DEFAULT 'Closed',
  reviewed_at             DATETIME NULL,
  created_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (manager_user_id) REFERENCES users (user_id),
  FOREIGN KEY (reviewed_by_admin_id) REFERENCES users (user_id),
  CONSTRAINT chk_restaurant_rejection CHECK (approval_status <> 'Rejected' OR rejection_reason IS NOT NULL)
) ENGINE=InnoDB;

CREATE TABLE restaurant_zones (
  restaurant_zone_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  restaurant_id      INT UNSIGNED NOT NULL,
  zone_id            INT UNSIGNED NOT NULL,
  UNIQUE KEY uq_restaurant_zone (restaurant_id, zone_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants (restaurant_id),
  FOREIGN KEY (zone_id) REFERENCES zones (zone_id)
) ENGINE=InnoDB;

-- stock_quantity is what is still free to sell. Reserving an item takes it out of stock;
-- releasing the reservation puts it back.
CREATE TABLE menu_items (
  menu_item_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  restaurant_id       INT UNSIGNED NOT NULL,
  category            VARCHAR(60)  NOT NULL,
  name                VARCHAR(120) NOT NULL,
  description         TEXT NULL,
  price               DECIMAL(10,2) NOT NULL,
  image_url           VARCHAR(255) NULL,
  stock_quantity      INT NOT NULL DEFAULT 0,
  manual_availability ENUM('Available','Unavailable') NOT NULL DEFAULT 'Available',
  is_enabled          BOOLEAN NOT NULL DEFAULT TRUE,      -- hide instead of deleting
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants (restaurant_id),
  CONSTRAINT chk_menu_price CHECK (price > 0),
  CONSTRAINT chk_menu_stock CHECK (stock_quantity >= 0)
) ENGINE=InnoDB;

-- PHP also checks: restaurant is approved, and the date is in the future.
CREATE TABLE audit_schedules (
  audit_id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  auditor_user_id     INT UNSIGNED NOT NULL,
  restaurant_id       INT UNSIGNED NOT NULL,
  title               VARCHAR(150) NOT NULL,
  audit_type          ENUM('Hygiene & Food Safety','Menu & Pricing','Service Quality','Documents & Compliance') NOT NULL,
  scheduled_at        DATETIME NOT NULL,
  notes               TEXT NULL,
  audit_status        ENUM('Scheduled','Completed','Cancelled') NOT NULL DEFAULT 'Scheduled',
  audit_result        ENUM('Pass','Needs Improvement','Fail') NULL,
  remarks             TEXT NULL,
  cancellation_reason VARCHAR(500) NULL,
  completed_at        DATETIME NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (auditor_user_id) REFERENCES users (user_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants (restaurant_id),
  CONSTRAINT chk_audit_completed CHECK (audit_status <> 'Completed' OR (audit_result IS NOT NULL AND remarks IS NOT NULL)),
  CONSTRAINT chk_audit_cancelled CHECK (audit_status <> 'Cancelled' OR cancellation_reason IS NOT NULL)
) ENGINE=InnoDB;

-- ============================================================
-- Customer addresses and cart
-- ============================================================

CREATE TABLE customer_addresses (
  address_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_user_id INT UNSIGNED NOT NULL,
  zone_id          INT UNSIGNED NOT NULL,
  label            VARCHAR(50)  NOT NULL,
  recipient_name   VARCHAR(100) NULL,           -- empty means the customer's own name
  phone            VARCHAR(20)  NULL,           -- empty means the customer's own phone
  address_line     VARCHAR(255) NOT NULL,
  notes            VARCHAR(255) NULL,
  is_default       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_user_id) REFERENCES users (user_id),
  FOREIGN KEY (zone_id) REFERENCES zones (zone_id)
) ENGINE=InnoDB;

-- One cart per customer, used again for every order.
-- Expired = stock released, but the items stay as a draft (FR-16).
CREATE TABLE carts (
  cart_id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_user_id       INT UNSIGNED NOT NULL UNIQUE,
  restaurant_id          INT UNSIGNED NULL,     -- NULL while the cart is empty
  cart_status            ENUM('Empty','Reserved','Expired','In Checkout') NOT NULL DEFAULT 'Empty',
  reservation_started_at DATETIME NULL,
  reservation_expires_at DATETIME NULL,
  created_at             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_user_id) REFERENCES users (user_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants (restaurant_id)
) ENGINE=InnoDB;

CREATE TABLE cart_items (
  cart_item_id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id              INT UNSIGNED NOT NULL,
  menu_item_id         INT UNSIGNED NOT NULL,
  quantity             INT NOT NULL,
  reserved_unit_price  DECIMAL(10,2) NOT NULL,
  special_instructions VARCHAR(255) NULL,
  reservation_status   ENUM('Reserved','Released') NOT NULL DEFAULT 'Reserved',
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cart_item (cart_id, menu_item_id),
  FOREIGN KEY (cart_id) REFERENCES carts (cart_id) ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items (menu_item_id),
  CONSTRAINT chk_cart_quantity CHECK (quantity > 0)
) ENGINE=InnoDB;

-- ============================================================
-- Checkout and payment
-- ============================================================

-- A locked copy of the cart. Later changes to the cart, menu or address do not affect it.
CREATE TABLE checkout_sessions (
  checkout_id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id                   INT UNSIGNED NOT NULL,
  customer_user_id          INT UNSIGNED NOT NULL,
  restaurant_id             INT UNSIGNED NOT NULL,
  address_id                INT UNSIGNED NULL,  -- becomes NULL if the customer deletes the address
  address_snapshot          TEXT NOT NULL,
  delivery_fee              DECIMAL(10,2) NOT NULL,
  subtotal_amount           DECIMAL(10,2) NOT NULL,
  total_amount              DECIMAL(10,2) NOT NULL,
  payment_method            ENUM('COD','Online') NOT NULL,
  checkout_status           ENUM('Payment Pending','Completed','Failed','Expired') NOT NULL DEFAULT 'Payment Pending',
  locked_at                 DATETIME NULL,
  payment_window_expires_at DATETIME NULL,
  created_at                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cart_id) REFERENCES carts (cart_id),
  FOREIGN KEY (customer_user_id) REFERENCES users (user_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants (restaurant_id),
  FOREIGN KEY (address_id) REFERENCES customer_addresses (address_id) ON DELETE SET NULL,
  CONSTRAINT chk_checkout_total CHECK (total_amount = subtotal_amount + delivery_fee)
) ENGINE=InnoDB;

CREATE TABLE checkout_items (
  checkout_item_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  checkout_id          INT UNSIGNED NOT NULL,
  menu_item_id         INT UNSIGNED NOT NULL,
  item_name_snapshot   VARCHAR(120) NOT NULL,
  quantity             INT NOT NULL,
  unit_price_snapshot  DECIMAL(10,2) NOT NULL,
  special_instructions VARCHAR(255) NULL,
  reservation_status   ENUM('Reserved','Released','Ordered') NOT NULL DEFAULT 'Reserved',
  UNIQUE KEY uq_checkout_item (checkout_id, menu_item_id),
  FOREIGN KEY (checkout_id) REFERENCES checkout_sessions (checkout_id),
  FOREIGN KEY (menu_item_id) REFERENCES menu_items (menu_item_id),
  CONSTRAINT chk_checkout_quantity CHECK (quantity > 0)
) ENGINE=InnoDB;

CREATE TABLE payment_attempts (
  payment_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  checkout_id       INT UNSIGNED NOT NULL,
  gateway_reference VARCHAR(100) NOT NULL UNIQUE,
  attempt_number    INT UNSIGNED NOT NULL,
  amount            DECIMAL(10,2) NOT NULL,
  payment_status    ENUM('Initiated','Success','Failed','Unknown') NOT NULL DEFAULT 'Initiated',
  initiated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_at       DATETIME NULL,
  UNIQUE KEY uq_checkout_attempt (checkout_id, attempt_number),
  FOREIGN KEY (checkout_id) REFERENCES checkout_sessions (checkout_id)
) ENGINE=InnoDB;

-- ============================================================
-- Orders
-- ============================================================

CREATE TABLE orders (
  order_id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  checkout_id         INT UNSIGNED NOT NULL UNIQUE,       -- one checkout, at most one order
  customer_user_id    INT UNSIGNED NOT NULL,
  restaurant_id       INT UNSIGNED NOT NULL,
  address_snapshot    TEXT NOT NULL,
  delivery_fee        DECIMAL(10,2) NOT NULL,
  subtotal_amount     DECIMAL(10,2) NOT NULL,
  total_amount        DECIMAL(10,2) NOT NULL,
  payment_method      ENUM('COD','Online') NOT NULL,
  payment_status      ENUM('Unpaid','Paid') NOT NULL DEFAULT 'Unpaid',
  order_status        ENUM('Accepted','Preparing','Ready for Pickup','Picked Up','Delivered','Cancelled','Failed') NOT NULL DEFAULT 'Accepted',
  cancellation_reason VARCHAR(500) NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (checkout_id) REFERENCES checkout_sessions (checkout_id),
  FOREIGN KEY (customer_user_id) REFERENCES users (user_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants (restaurant_id),
  CONSTRAINT chk_order_total CHECK (total_amount = subtotal_amount + delivery_fee)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  order_item_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id             INT UNSIGNED NOT NULL,
  menu_item_id         INT UNSIGNED NOT NULL,
  item_name_snapshot   VARCHAR(120) NOT NULL,
  quantity             INT NOT NULL,
  unit_price_snapshot  DECIMAL(10,2) NOT NULL,
  special_instructions VARCHAR(255) NULL,
  UNIQUE KEY uq_order_item (order_id, menu_item_id),
  FOREIGN KEY (order_id) REFERENCES orders (order_id),
  FOREIGN KEY (menu_item_id) REFERENCES menu_items (menu_item_id),
  CONSTRAINT chk_order_quantity CHECK (quantity > 0)
) ENGINE=InnoDB;

-- ============================================================
-- Delivery
-- ============================================================

-- "Busy" is not stored: a rider is busy when they have an active assignment.
CREATE TABLE riders (
  rider_id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id              INT UNSIGNED NOT NULL UNIQUE,
  reviewed_by_admin_id INT UNSIGNED NULL,
  vehicle_type         ENUM('Bicycle','Motorbike') NOT NULL,
  approval_status      ENUM('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  rejection_reason     VARCHAR(500) NULL,
  availability_status  ENUM('Online','Offline') NOT NULL DEFAULT 'Offline',
  reviewed_at          DATETIME NULL,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (user_id),
  FOREIGN KEY (reviewed_by_admin_id) REFERENCES users (user_id),
  CONSTRAINT chk_rider_rejection CHECK (approval_status <> 'Rejected' OR rejection_reason IS NOT NULL)
) ENGINE=InnoDB;

-- active_rider_id and active_order_id are filled in by MySQL, never by PHP.
-- They hold a value only while the assignment is active. Because they are UNIQUE, a rider
-- or an order cannot have two active assignments. Finished ones are NULL, and MySQL
-- allows many NULLs in a UNIQUE column.
CREATE TABLE rider_assignments (
  assignment_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id             INT UNSIGNED NOT NULL,
  rider_id             INT UNSIGNED NOT NULL,
  assigned_by_admin_id INT UNSIGNED NOT NULL,
  assignment_status    ENUM('Assigned','Picked Up','Delivered','Replaced','Cancelled','Failed') NOT NULL DEFAULT 'Assigned',
  assigned_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  picked_up_at         DATETIME NULL,
  delivered_at         DATETIME NULL,
  cod_collected        BOOLEAN NOT NULL DEFAULT FALSE,
  active_rider_id      INT UNSIGNED AS (IF(assignment_status IN ('Assigned','Picked Up'), rider_id, NULL)) STORED,
  active_order_id      INT UNSIGNED AS (IF(assignment_status IN ('Assigned','Picked Up'), order_id, NULL)) STORED,
  UNIQUE KEY uq_active_rider (active_rider_id),
  UNIQUE KEY uq_active_order (active_order_id),
  FOREIGN KEY (order_id) REFERENCES orders (order_id),
  FOREIGN KEY (rider_id) REFERENCES riders (rider_id),
  FOREIGN KEY (assigned_by_admin_id) REFERENCES users (user_id)
) ENGINE=InnoDB;

CREATE TABLE delivery_issues (
  issue_id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id             INT UNSIGNED NOT NULL,
  rider_id             INT UNSIGNED NOT NULL,
  reviewed_by_admin_id INT UNSIGNED NULL,
  issue_type           ENUM('Customer unavailable','Incorrect or unclear address','Road blocked or inaccessible','Vehicle problem','Accident or emergency','Other') NOT NULL,
  description          TEXT NOT NULL,
  issue_status         ENUM('Open','Resolved') NOT NULL DEFAULT 'Open',
  resolution_notes     TEXT NULL,
  reported_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at          DATETIME NULL,
  FOREIGN KEY (order_id) REFERENCES orders (order_id),
  FOREIGN KEY (rider_id) REFERENCES riders (rider_id),
  FOREIGN KEY (reviewed_by_admin_id) REFERENCES users (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- Refund cases and emails
-- ============================================================

-- order_id is NULL when a payment succeeded but no order could be created.
-- created_by_admin_id is NULL when the system created the record.
CREATE TABLE paid_order_exceptions (
  exception_id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id             INT UNSIGNED NULL,
  payment_id           INT UNSIGNED NOT NULL,
  created_by_admin_id  INT UNSIGNED NULL,
  resolved_by_admin_id INT UNSIGNED NULL,
  exception_type       ENUM('Order Cancelled','Delivery Failed','Order Not Created') NOT NULL,
  exception_status     ENUM('Refund Needed','Resolved') NOT NULL DEFAULT 'Refund Needed',
  notes                TEXT NULL,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at          DATETIME NULL,
  FOREIGN KEY (order_id) REFERENCES orders (order_id),
  FOREIGN KEY (payment_id) REFERENCES payment_attempts (payment_id),
  FOREIGN KEY (created_by_admin_id) REFERENCES users (user_id),
  FOREIGN KEY (resolved_by_admin_id) REFERENCES users (user_id)
) ENGINE=InnoDB;

CREATE TABLE notification_logs (
  notification_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  order_id        INT UNSIGNED NULL,
  event_type      ENUM('Application Approved','Application Rejected','Order Confirmed','Order Delivered','Password Reset') NOT NULL,
  channel         ENUM('Email') NOT NULL DEFAULT 'Email',
  delivery_status ENUM('Sent','Failed') NOT NULL,
  sent_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (user_id),
  FOREIGN KEY (order_id) REFERENCES orders (order_id)
) ENGINE=InnoDB;
