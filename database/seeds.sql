USE quickbite_local;

-- Starting data for local development. Import once, after schema.sql.

-- Administrator and Auditor cannot register publicly, so they are created here.
-- Demo password for both: QbDemo-b3b5b0b0   (local testing only, never use on a live site)
INSERT INTO users (role, full_name, email, password_hash) VALUES
  ('Administrator', 'Demo Administrator', 'admin@quickbite.test', '$2y$10$/xophDC6yyZgn9qYFyFGpun7S52m90.wpzIlKZG3krUR0yYrGIl46'),
  ('Auditor', 'Demo Auditor', 'auditor@quickbite.test', '$2y$10$XqhfFK/UIyG/3RGX1vh6texckjAJML5TfYa6.kwqm8Gr5gsP9Ct66');

INSERT INTO platform_settings (setting_id, fixed_delivery_fee, payment_window_minutes) VALUES
  (1, 60.00, 15);

INSERT INTO zones (zone_name) VALUES
  ('Dhanmondi'), ('Banani'), ('Uttara'), ('Mirpur');
