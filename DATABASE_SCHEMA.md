# Saviour Hardware Database Schema

This document describes the PostgreSQL schema for Saviour Hardware. The shared
Supabase client is configured in the app, and the public product catalog reads
from the `catalog` view. Customer authentication, checkout, and staff operations
still use the existing browser `localStorage` store and have not yet been
migrated. Do not treat the current connection as a complete database migration
or use it for real customer or staff data until those flows and their
row-level security policies are implemented and verified.

The schema uses UUID primary keys. When moving existing data, map the current
string IDs (such as `prd_001` and `cus_001`) to UUIDs and update every reference.
It deliberately does not store passwords. Use Supabase Auth for credentials;
never migrate the demo passwords or browser-stored passwords into a database.

## Schema SQL

Run this in a new Supabase project's SQL Editor, or apply it as a PostgreSQL
migration. It creates the operational tables represented by the current app:
branches, staff/customer profiles, catalog, purchasing, sales and customer
checkout, inventory, accounting, delivery, promotions, attendance, and settings.

```sql
create extension if not exists pgcrypto;

create sequence if not exists public.customer_number_seq start with 1;

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  phone text not null default '',
  manager_name text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Authentication identities and passwords belong in auth.users, not here.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  name text not null,
  email text not null default '',
  phone text not null default '',
  role text not null check (role in ('administrator', 'manager', 'cashier', 'storekeeper', 'customer')),
  branch_id uuid references public.branches(id) on delete set null,
  is_active boolean not null default true,
  last_login timestamptz,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_number text not null unique,
  user_id uuid unique references public.profiles(id) on delete set null,
  name text not null,
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  loyalty_points integer not null default 0 check (loyalty_points >= 0),
  credit_limit numeric(12, 2) not null default 0 check (credit_limit >= 0),
  balance numeric(12, 2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position text not null default '',
  department text not null default '',
  phone text not null default '',
  email text not null default '',
  salary numeric(12, 2) not null default 0 check (salary >= 0),
  commission numeric(7, 2) not null default 0 check (commission >= 0),
  branch_id uuid references public.branches(id) on delete set null,
  hire_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  barcode text unique,
  name text not null,
  category text not null,
  subcategory text not null default '',
  brand text not null default '',
  unit text not null default 'Each',
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  selling_price numeric(12, 2) not null default 0 check (selling_price >= 0),
  tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  stock integer not null default 0 check (stock >= 0),
  opening_stock integer not null default 0 check (opening_stock >= 0),
  reorder_level integer not null default 0 check (reorder_level >= 0),
  location text not null default '',
  description text not null default '',
  image text not null default '',
  branch_id uuid references public.branches(id) on delete set null,
  batch_number text,
  expiry_date date,
  serial_tracked boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_person text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  tax_number text not null default '',
  payment_terms text not null default '',
  balance numeric(12, 2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  branch_id uuid references public.branches(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'ordered', 'received', 'cancelled')),
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  tax numeric(12, 2) not null default 0 check (tax >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  order_date date not null default current_date,
  expected_date date,
  received_date date,
  created_by uuid references public.profiles(id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_cost numeric(12, 2) not null check (unit_cost >= 0),
  received integer not null default 0 check (received >= 0 and received <= quantity)
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  tax numeric(12, 2) not null default 0 check (tax >= 0),
  total numeric(12, 2) not null check (total >= 0),
  payment_method text not null default 'Cash'
    check (payment_method in ('Cash', 'Card', 'EFT', 'Mobile Money')),
  status text not null default 'completed'
    check (status in ('pending_payment', 'completed', 'cancelled', 'refunded')),
  sale_date date not null default current_date,
  sold_by uuid references public.profiles(id) on delete set null,
  type text not null default 'invoice' check (type in ('invoice', 'quote')),
  order_source text check (order_source in ('online')),
  payment_confirmed_by uuid references public.profiles(id) on delete set null,
  payment_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0)
);

create table public.sale_payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  method text not null check (method in ('Cash', 'Card', 'EFT', 'Mobile Money')),
  amount numeric(12, 2) not null check (amount >= 0),
  reference text not null default '',
  paid_at timestamptz not null default now(),
  recorded_by uuid references public.profiles(id) on delete set null
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  tax numeric(12, 2) not null default 0 check (tax >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  status text not null default 'pending' check (status in ('pending', 'converted', 'expired', 'cancelled')),
  quote_date date not null default current_date,
  valid_until date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0)
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  type text not null check (type in ('purchase', 'sale', 'adjustment', 'transfer', 'return')),
  quantity integer not null check (quantity <> 0),
  reference text not null default '',
  branch_id uuid references public.branches(id) on delete set null,
  movement_date date not null default current_date,
  notes text not null default '',
  user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  type text not null,
  quantity integer not null check (quantity <> 0),
  reason text not null default '',
  branch_id uuid references public.branches(id) on delete set null,
  adjustment_date date not null default current_date,
  user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.stock_transfers (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  source_branch_id uuid not null references public.branches(id) on delete restrict,
  destination_branch_id uuid not null references public.branches(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'in_transit', 'completed', 'cancelled')),
  transfer_date date not null default current_date,
  notes text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (source_branch_id <> destination_branch_id)
);

create table public.stock_transfer_items (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references public.stock_transfers(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0)
);

create table public.returns (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  type text not null check (type in ('customer', 'supplier')),
  sale_id uuid references public.sales(id) on delete set null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  total numeric(12, 2) not null default 0 check (total >= 0),
  status text not null default 'pending' check (status in ('pending', 'refunded', 'exchanged', 'rejected')),
  return_date date not null default current_date,
  processed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.returns(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  quantity integer not null check (quantity > 0),
  reason text not null default ''
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null default '',
  amount numeric(12, 2) not null check (amount >= 0),
  expense_date date not null default current_date,
  branch_id uuid references public.branches(id) on delete set null,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.income (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null default '',
  amount numeric(12, 2) not null check (amount >= 0),
  income_date date not null default current_date,
  branch_id uuid references public.branches(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  sale_id uuid references public.sales(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  driver text not null default 'Unassigned',
  status text not null default 'pending' check (status in ('pending', 'scheduled', 'in_transit', 'delivered', 'cancelled')),
  address text not null default '',
  scheduled_date date,
  delivered_date date,
  signature boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.laybyes (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  total numeric(12, 2) not null check (total >= 0),
  amount_paid numeric(12, 2) not null default 0 check (amount_paid >= 0),
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  due_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.laybye_items (
  id uuid primary key default gen_random_uuid(),
  laybye_id uuid not null references public.laybyes(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0)
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('percentage', 'fixed', 'bulk')),
  value numeric(12, 2) not null check (value >= 0),
  min_quantity integer check (min_quantity is null or min_quantity > 0),
  start_date date,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table public.promotion_products (
  promotion_id uuid not null references public.promotions(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  primary key (promotion_id, product_id)
);

create table public.discount_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('percentage', 'fixed')),
  value numeric(12, 2) not null check (value >= 0),
  min_amount numeric(12, 2) not null default 0 check (min_amount >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.discount_rule_customers (
  discount_rule_id uuid not null references public.discount_rules(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  primary key (discount_rule_id, customer_id)
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  attendance_date date not null,
  check_in time,
  check_out time,
  status text not null check (status in ('present', 'absent', 'late', 'leave')),
  unique (employee_id, attendance_date)
);

create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  type text not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason text not null default '',
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  module text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null check (method in ('Cash', 'Card', 'EFT', 'Mobile Money')),
  reference text not null default '',
  payment_date date not null default current_date,
  notes text not null default '',
  recorded_by uuid references public.profiles(id) on delete set null
);

create table public.credit_payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null check (method in ('Cash', 'Card', 'EFT', 'Mobile Money')),
  reference text not null default '',
  payment_date date not null default current_date,
  notes text not null default '',
  recorded_by uuid references public.profiles(id) on delete set null
);

create table public.cash_ups (
  id uuid primary key default gen_random_uuid(),
  cashup_date date not null,
  branch_id uuid references public.branches(id) on delete set null,
  opening_float numeric(12, 2) not null default 0,
  cash_sales numeric(12, 2) not null default 0,
  card_sales numeric(12, 2) not null default 0,
  eft_sales numeric(12, 2) not null default 0,
  mobile_sales numeric(12, 2) not null default 0,
  expenses numeric(12, 2) not null default 0,
  closing_cash numeric(12, 2) not null default 0,
  variance numeric(12, 2) not null default 0,
  performed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.pricing_tiers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('wholesale', 'bulk')),
  discount_percent numeric(5, 2) not null check (discount_percent between 0 and 100),
  min_quantity integer not null default 1 check (min_quantity > 0),
  is_active boolean not null default true
);

create table public.store_settings (
  id boolean primary key default true check (id),
  store_name text not null,
  tagline text not null default '',
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  currency text not null default 'ZAR' check (currency in ('ZAR', 'USD', 'ZWL', 'EUR', 'GBP')),
  logo text not null default '',
  receipt_footer text not null default '',
  email_notifications boolean not null default true,
  sms_notifications boolean not null default false,
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

-- Index foreign-key columns used for ownership checks, joins, and history pages.
create index profiles_branch_id_idx on public.profiles (branch_id);
create index customers_user_id_idx on public.customers (user_id);
create index employees_branch_id_idx on public.employees (branch_id);
create index products_branch_id_idx on public.products (branch_id);
create index purchase_orders_supplier_id_idx on public.purchase_orders (supplier_id);
create index purchase_orders_branch_id_idx on public.purchase_orders (branch_id);
create index purchase_orders_created_by_idx on public.purchase_orders (created_by);
create index purchase_order_items_order_id_idx on public.purchase_order_items (purchase_order_id);
create index purchase_order_items_product_id_idx on public.purchase_order_items (product_id);
create index sales_customer_date_idx on public.sales (customer_id, sale_date desc);
create index sales_branch_date_idx on public.sales (branch_id, sale_date desc);
create index sales_sold_by_idx on public.sales (sold_by);
create index sales_payment_confirmed_by_idx on public.sales (payment_confirmed_by);
create index sales_status_idx on public.sales (status) where status = 'pending_payment';
create index sale_items_sale_id_idx on public.sale_items (sale_id);
create index sale_items_product_id_idx on public.sale_items (product_id);
create index sale_payments_sale_id_idx on public.sale_payments (sale_id);
create index sale_payments_recorded_by_idx on public.sale_payments (recorded_by);
create index quotes_customer_id_idx on public.quotes (customer_id);
create index quotes_branch_id_idx on public.quotes (branch_id);
create index quotes_created_by_idx on public.quotes (created_by);
create index quote_items_quote_id_idx on public.quote_items (quote_id);
create index quote_items_product_id_idx on public.quote_items (product_id);
create index stock_movements_product_date_idx on public.stock_movements (product_id, movement_date desc);
create index stock_movements_branch_id_idx on public.stock_movements (branch_id);
create index stock_movements_user_id_idx on public.stock_movements (user_id);
create index stock_adjustments_product_id_idx on public.stock_adjustments (product_id);
create index stock_adjustments_branch_id_idx on public.stock_adjustments (branch_id);
create index stock_adjustments_user_id_idx on public.stock_adjustments (user_id);
create index stock_transfers_source_branch_idx on public.stock_transfers (source_branch_id);
create index stock_transfers_destination_branch_idx on public.stock_transfers (destination_branch_id);
create index stock_transfers_created_by_idx on public.stock_transfers (created_by);
create index stock_transfer_items_transfer_id_idx on public.stock_transfer_items (transfer_id);
create index stock_transfer_items_product_id_idx on public.stock_transfer_items (product_id);
create index returns_sale_id_idx on public.returns (sale_id);
create index returns_supplier_id_idx on public.returns (supplier_id);
create index returns_customer_id_idx on public.returns (customer_id);
create index returns_processed_by_idx on public.returns (processed_by);
create index return_items_return_id_idx on public.return_items (return_id);
create index return_items_product_id_idx on public.return_items (product_id);
create index expenses_branch_date_idx on public.expenses (branch_id, expense_date desc);
create index expenses_recorded_by_idx on public.expenses (recorded_by);
create index income_branch_date_idx on public.income (branch_id, income_date desc);
create index deliveries_customer_id_idx on public.deliveries (customer_id);
create index deliveries_sale_id_idx on public.deliveries (sale_id);
create index laybyes_customer_id_idx on public.laybyes (customer_id);
create index laybyes_created_by_idx on public.laybyes (created_by);
create index laybye_items_laybye_id_idx on public.laybye_items (laybye_id);
create index laybye_items_product_id_idx on public.laybye_items (product_id);
create index promotion_products_product_id_idx on public.promotion_products (product_id);
create index discount_rule_customers_customer_id_idx on public.discount_rule_customers (customer_id);
create index attendance_employee_date_idx on public.attendance (employee_id, attendance_date desc);
create index leave_requests_employee_id_idx on public.leave_requests (employee_id);
create index activity_logs_user_date_idx on public.activity_logs (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where not is_read;
create index supplier_payments_supplier_date_idx on public.supplier_payments (supplier_id, payment_date desc);
create index supplier_payments_recorded_by_idx on public.supplier_payments (recorded_by);
create index credit_payments_customer_date_idx on public.credit_payments (customer_id, payment_date desc);
create index credit_payments_recorded_by_idx on public.credit_payments (recorded_by);
create index cash_ups_branch_date_idx on public.cash_ups (branch_id, cashup_date desc);
create index cash_ups_performed_by_idx on public.cash_ups (performed_by);

-- Authenticated signups must always become customers. Do not accept a role from
-- user-supplied auth metadata; staff profiles are provisioned by an administrator.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_customer_id uuid := gen_random_uuid();
  new_name text := coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1));
begin
  if coalesce(new.raw_user_meta_data ->> 'username', '') = '' then
    raise exception 'A username is required to create an account';
  end if;

  insert into public.profiles (id, username, name, email, phone, role)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    new_name,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  );

  insert into public.customers (id, customer_number, user_id, name, phone, email)
  values (
    new_customer_id,
    'CUST-' || lpad(nextval('public.customer_number_seq')::text, 4, '0'),
    new.id,
    new_name,
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.email, '')
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

-- Customers can browse this safe projection without reading cost or stock counts.
create or replace view public.catalog
with (security_barrier = true)
as
select id, sku, name, category, subcategory, brand, unit,
       selling_price, tax_rate, description, image,
       (stock > 0) as available
from public.products
where is_active;

grant select on public.catalog to anon, authenticated;

-- Role lookup used by policies. The function owner can read profiles while
-- callers remain subject to RLS on the profiles table.
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
    and p.is_active
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in (
    'administrator', 'manager', 'cashier', 'storekeeper'
  ), false)
$$;

create or replace function public.is_administrator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() = 'administrator', false)
$$;

-- Enable RLS on every table. Staff policies are installed on operational tables;
-- profiles are deliberately handled separately to protect role assignments.
do $$
declare
  table_name text;
  operational_tables text[] := array[
    'branches', 'customers', 'employees', 'products', 'suppliers',
    'purchase_orders', 'purchase_order_items', 'sales', 'sale_items',
    'sale_payments', 'quotes', 'quote_items', 'stock_movements',
    'stock_adjustments', 'stock_transfers', 'stock_transfer_items',
    'returns', 'return_items', 'expenses', 'income', 'deliveries',
    'laybyes', 'laybye_items', 'promotions', 'promotion_products',
    'discount_rules', 'discount_rule_customers', 'attendance',
    'leave_requests', 'activity_logs', 'notifications', 'supplier_payments',
    'credit_payments', 'cash_ups', 'pricing_tiers', 'store_settings'
  ];
begin
  alter table public.profiles enable row level security;
  foreach table_name in array operational_tables loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())',
      table_name || '_staff_all',
      table_name
    );
  end loop;
end
$$;

create policy profiles_read_self_or_staff
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_staff());

-- Only administrators may provision or change staff roles. Create Auth users
-- using a trusted server/service-role flow; never ship a service key to the browser.
create policy profiles_admin_manage
  on public.profiles for all to authenticated
  using (public.is_administrator())
  with check (public.is_administrator());

create policy customers_read_own
  on public.customers for select to authenticated
  using (user_id = (select auth.uid()));

create policy customers_update_own
  on public.customers for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy sales_read_own
  on public.sales for select to authenticated
  using (
    exists (
      select 1 from public.customers as c
      where c.id = sales.customer_id
        and c.user_id = (select auth.uid())
    )
  );

create policy sale_items_read_own
  on public.sale_items for select to authenticated
  using (
    exists (
      select 1
      from public.sales as s
      join public.customers as c on c.id = s.customer_id
      where s.id = sale_items.sale_id
        and c.user_id = (select auth.uid())
    )
  );

create policy sale_payments_read_own
  on public.sale_payments for select to authenticated
  using (
    exists (
      select 1
      from public.sales as s
      join public.customers as c on c.id = s.customer_id
      where s.id = sale_payments.sale_id
        and c.user_id = (select auth.uid())
    )
  );

create policy store_settings_read_authenticated
  on public.store_settings for select to authenticated using (true);
```

## Queries used by the application

The following examples show the read shapes the frontend needs. Pass values as
bound parameters from the database client; do not concatenate user input into SQL.

### Public searchable catalog

```sql
select id, sku, name, category, subcategory, brand, unit,
       selling_price, tax_rate, description, image, available
from public.catalog
where name ilike '%' || $1 || '%'
   or sku ilike '%' || $1 || '%'
   or category ilike '%' || $1 || '%'
   or brand ilike '%' || $1 || '%'
order by category, name;
```

### A customer's own order history

```sql
select s.id, s.invoice_number, s.sale_date, s.status,
       s.payment_method, s.subtotal, s.tax, s.total,
       coalesce(
         jsonb_agg(
           jsonb_build_object(
             'productName', si.product_name,
             'quantity', si.quantity,
             'unitPrice', si.unit_price
           )
         ) filter (where si.id is not null),
         '[]'::jsonb
       ) as items
from public.sales as s
left join public.sale_items as si on si.sale_id = s.id
join public.customers as c on c.id = s.customer_id
where c.user_id = (select auth.uid())
group by s.id
order by s.sale_date desc, s.created_at desc;
```

### Staff queue for online orders awaiting payment confirmation

```sql
select s.id, s.invoice_number, c.name as customer_name,
       s.payment_method, s.total, s.sale_date
from public.sales as s
join public.customers as c on c.id = s.customer_id
where s.order_source = 'online'
  and s.status = 'pending_payment'
order by s.created_at;
```

## Checkout and payment requirements

The current checkout UI records an order locally as `pending_payment`; it does
not charge a card, verify EFT, reserve stock, or prove a cash/mobile payment.
The SQL schema preserves that distinction:

1. When implementing database checkout, create the order and its line items in
   one transaction. Re-read product prices and stock on the server; never trust
   prices or totals submitted by the browser.
2. Keep the sale in `pending_payment` and leave stock unchanged until a staff
   member verifies the selected payment method.
3. Confirm payment in a server-side transaction: lock/check affected products,
   reject if available stock is insufficient, add the payment row, decrement
   stock, add stock movement records, award loyalty points, and mark the sale
   `completed` together. Make confirmation idempotent so it cannot deduct stock
   twice.
4. Use a real payment provider and provider verification before treating an
   online payment as confirmed. A payment-method selection alone is not proof
   of payment.
5. Expose checkout and payment confirmation through authenticated server-side
   operations/RPCs. Do not give customer browser sessions direct write access
   to stock, sale totals, roles, or payment confirmation fields.

The browser-only app currently stores user passwords in `localStorage` and the
demo data includes sample passwords. This is not suitable for production
authentication. The Auth trigger in this schema assigns public signups the
`customer` role regardless of submitted metadata. Staff accounts should be
created by a trusted administrator flow, not public registration.

## Current application mappings and gaps

| Current local store key | Database table(s) |
| --- | --- |
| `settings` | `store_settings` |
| `branches` | `branches` |
| `users` | `auth.users`, `profiles` |
| `customers` | `customers` |
| `employees` | `employees`, `attendance`, `leave_requests` |
| `products` | `products` |
| `suppliers` | `suppliers`, `supplier_payments` |
| `purchases` | `purchase_orders`, `purchase_order_items` |
| `sales` | `sales`, `sale_items`, `sale_payments` |
| `quotes` | `quotes`, `quote_items` |
| `stockMovements` | `stock_movements` |
| `stockAdjustments` | `stock_adjustments` |
| `stockTransfers` | `stock_transfers`, `stock_transfer_items` |
| `returns` | `returns`, `return_items` |
| `expenses`, `income` | `expenses`, `income` |
| `deliveries` | `deliveries` |
| `layByes` | `laybyes`, `laybye_items` |
| `promotions` | `promotions`, `promotion_products` |
| `discountRules` | `discount_rules`, `discount_rule_customers` |
| `activityLogs`, `notifications` | `activity_logs`, `notifications` |
| `creditPayments`, `cashUps`, `pricingTiers` | `credit_payments`, `cash_ups`, `pricing_tiers` |

Some current screens keep related information inside arrays or browser state.
The normalized tables above require the frontend to load and save parent and
child rows, and to perform multi-row changes transactionally. Sample seed users
and data have intentionally not been included as SQL inserts.
