-- Safe, repeatable starter data for the public catalog and store settings.
-- Run this in the Supabase SQL Editor after applying DATABASE_SCHEMA.md.

insert into public.branches (name, address, phone, manager_name, is_active)
select seeded.name, seeded.address, seeded.phone, seeded.manager_name, seeded.is_active
from (values
  ('Main Store', '123 Industrial Road, Harare', '+263 77 123 4567', 'John Moyo', true),
  ('North Branch', '45 Enterprise Ave, Chitungwiza', '+263 77 234 5678', 'Grace Ndlovu', true),
  ('West Branch', '78 Trade Park, Bulawayo', '+263 77 345 6789', 'Peter Chikwava', true)
) as seeded(name, address, phone, manager_name, is_active)
where not exists (
  select 1 from public.branches as existing where existing.name = seeded.name
);

insert into public.products (
  sku, barcode, name, category, subcategory, brand, unit,
  cost_price, selling_price, tax_rate, stock, opening_stock,
  reorder_level, location, description, branch_id, batch_number,
  expiry_date, serial_tracked, is_active
)
values
  ('PLU-0001', '6001234567890', 'PVC Pipe 110mm x 6m', 'Plumbing', 'Pipes', 'Plastomer', 'Each', 12.50, 18.99, 15, 45, 50, 10, 'Aisle A1', 'High-quality PVC pipe for drainage systems', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-001', null, false, true),
  ('ELE-0001', '6001234567891', '2.5mm Twin & Earth Cable 100m', 'Electrical', 'Cables', 'CableCo', 'Roll', 85.00, 125.00, 15, 22, 30, 5, 'Aisle B2', 'Standard electrical cable for domestic wiring', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-002', null, false, true),
  ('PAI-0001', '6001234567892', 'Weatherguard Exterior Paint 20L', 'Paint', 'Exterior', 'Weatherguard', 'Each', 45.00, 68.50, 15, 8, 20, 10, 'Aisle C1', 'Durable exterior paint with UV protection', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-003', '2027-06-01', false, true),
  ('CEM-0001', '6001234567893', 'Portland Cement 50kg', 'Cement', 'Portland', 'Lafarge', 'Bag', 8.50, 12.99, 15, 150, 200, 50, 'Yard D1', 'General purpose Portland cement', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-004', null, false, true),
  ('ROO-0001', '6001234567894', 'IBR Roofing Sheet 0.5mm', 'Roofing', 'Sheets', 'RoofMaster', 'Each', 22.00, 34.50, 15, 3, 40, 10, 'Yard E1', 'Corrugated IBR roofing sheet', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-005', null, false, true),
  ('GAR-0001', '6001234567895', 'Garden Hose 30m', 'Gardening', 'Hoses', 'GreenFlow', 'Each', 18.00, 28.99, 15, 0, 15, 5, 'Aisle F2', 'Flexible reinforced garden hose', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-006', null, false, true),
  ('SAF-0001', '6001234567896', 'Safety Helmet Yellow', 'Safety Equipment', 'Helmets', 'SafeGuard', 'Each', 6.00, 11.99, 15, 60, 80, 15, 'Aisle G1', 'ANSI certified safety helmet', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-007', null, false, true),
  ('FAS-0001', '6001234567897', 'M6 Coach Screws Box 100', 'Fasteners', 'Screws', 'FixIt', 'Box', 4.50, 7.99, 15, 35, 50, 10, 'Aisle H3', 'Zinc plated coach screws', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-008', null, false, true),
  ('TOO-0001', '6001234567898', 'Cordless Drill 18V Kit', 'Tools', 'Power Tools', 'PowerMax', 'Set', 95.00, 149.99, 15, 12, 15, 3, 'Aisle I1', '18V cordless drill with battery and charger', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-009', null, true, true),
  ('BUI-0001', '6001234567899', 'Pine Timber 38x89x3600mm', 'Building Materials', 'Timber', 'TimberCo', 'Each', 8.00, 13.50, 15, 80, 100, 20, 'Yard J1', 'Kiln-dried structural pine timber', (select id from public.branches where name = 'Main Store' order by created_at, id limit 1), 'B2024-010', null, false, true)
on conflict (sku) do nothing;

insert into public.store_settings (
  id, store_name, tagline, address, phone, email, tax_rate, currency,
  receipt_footer, email_notifications, sms_notifications, low_stock_threshold
)
values (
  true,
  'Saviour Hardware & Building Supplies',
  'Your trusted hardware partner',
  '123 Industrial Road, Harare',
  '+263 77 123 4567',
  'info@saviourhardware.co.zw',
  15,
  'ZAR',
  'Thank you for shopping with us!',
  true,
  false,
  10
)
on conflict (id) do nothing;
