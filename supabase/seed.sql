-- Default Shop Settings (Tax-inclusive 16% VAT or 0% if VAT-exempt — editable in Settings)
insert into public.settings (id, shop_name, shop_phone, shop_address, tax_rate, currency, receipt_footer)
values (
  1,
  'ONYX Beauty Shop & Cyber',
  '+254 102 564 054',
  'Ngangarithi Center, Nyeri',
  0,
  'KES',
  'Thank you for choosing ONYX Beauty Shop & Cyber! Come again.'
)
on conflict (id) do nothing;

-- Sample Catalog (Beauty Products, Salon Services, Cyber Services)
insert into public.products (name, sku, category, cost_price, selling_price, stock_qty, low_stock_threshold, unit, description, is_service, is_active)
values
  ('Shea Moisture Curl Smoothie 340g', 'BTY-001', 'Beauty', 1100, 1650, 14, 5, 'pcs', 'Deep moisturizing hair cream', false, true),
  ('Eco Style Olive Oil Gel 473ml', 'BTY-002', 'Beauty', 350, 550, 22, 6, 'pcs', 'Maximum hold styling gel', false, true),
  ('Matte Liquid Lipstick - Rose', 'BTY-003', 'Beauty', 200, 400, 4, 5, 'pcs', 'Long-lasting rose matte finish', false, true),
  ('Darling Braiding Hair (1 Pack)', 'BTY-004', 'Beauty', 280, 420, 35, 10, 'pcs', 'Standard braiding extension', false, true),
  ('Gel Manicure (Plain)', 'SLN-001', 'Salon', 150, 600, 0, 0, 'session', 'Full nail prep and UV gel polish', true, true),
  ('Knotless Braids (Medium)', 'SLN-002', 'Salon', 0, 1500, 0, 0, 'session', 'Labour only, excludes hair extensions', true, true),
  ('Wash & Blowdry', 'SLN-003', 'Salon', 50, 400, 0, 0, 'session', 'Shampoo, deep condition, and blowdry', true, true),
  ('Internet Browsing', 'CYB-001', 'Cyber', 0, 60, 0, 0, 'hour', 'High-speed workstation access', true, true),
  ('Black & White Printing', 'CYB-002', 'Cyber', 2, 10, 0, 0, 'page', 'A4 laser monochrome print', true, true),
  ('Color Printing (A4)', 'CYB-003', 'Cyber', 10, 30, 0, 0, 'page', 'A4 high-res color print', true, true),
  ('eCitizen / KRA Service', 'CYB-004', 'Cyber', 0, 150, 0, 0, 'session', 'Online government portal assistance', true, true)
on conflict (sku) do nothing;

-- ============================================================
-- PROMOTE YOUR FIRST ADMIN USER:
-- 1. Create a user in Supabase Dashboard -> Authentication -> Users
-- 2. Run this query replacing the email:
--    update public.profiles set role = 'admin' where email = 'admin@onyx.co.ke';
-- ============================================================