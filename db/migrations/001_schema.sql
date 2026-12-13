-- NaijaBiz core schema.
-- Conventions:
--   * UUID primary keys, created_at / updated_at on every mutable table.
--   * Every tenant row carries business_id. Child rows reference their parent through a
--     composite (business_id, id) foreign key so a row can never point at another tenant's data.
--   * Money is NUMERIC(14,2); quantities are NUMERIC(12,3) (goods sold by weight).
--   * Users live in neon_auth."user" (managed by Neon Auth). profiles extends it.

create schema if not exists app;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type member_role as enum ('owner', 'manager', 'cashier', 'inventory_manager');
create type member_status as enum ('active', 'deactivated');
create type business_category as enum (
  'supermarket', 'fashion', 'electronics', 'cosmetics', 'wholesale', 'general_retail', 'other'
);
create type subscription_status as enum ('trialing', 'active', 'past_due', 'cancelled', 'expired');
create type payment_provider as enum ('paystack', 'flutterwave');
create type provider_payment_status as enum ('pending', 'success', 'failed', 'abandoned');
create type payment_method as enum ('cash', 'bank_transfer', 'pos', 'paystack', 'flutterwave', 'other');
create type payment_record_status as enum ('pending', 'confirmed', 'failed');
create type movement_type as enum (
  'opening', 'purchase', 'sale', 'sale_reversal', 'adjustment_in', 'adjustment_out',
  'transfer_in', 'transfer_out'
);
create type sale_status as enum ('completed', 'voided', 'refunded', 'partially_refunded');
create type settlement_status as enum ('unpaid', 'partially_paid', 'paid');
create type invoice_status as enum ('draft', 'unpaid', 'partially_paid', 'paid', 'void');
create type purchase_order_status as enum (
  'draft', 'ordered', 'partially_received', 'received', 'cancelled'
);
create type document_type as enum ('sale', 'invoice', 'purchase_order', 'refund');

-- ---------------------------------------------------------------------------
-- Shared trigger
-- ---------------------------------------------------------------------------
create function app.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Identity and tenancy
-- ---------------------------------------------------------------------------
create table profiles (
  id          uuid primary key references neon_auth."user"(id) on delete cascade,
  full_name   text not null check (length(trim(full_name)) between 1 and 120),
  email       text not null,
  phone       text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table businesses (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null check (length(trim(name)) between 2 and 120),
  slug                    text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category                business_category not null,
  logo_url                text,
  phone                   text not null,
  email                   text,
  address                 text not null,
  city                    text,
  state                   text,
  currency                char(3) not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  allow_negative_stock    boolean not null default false,
  onboarding_completed_at timestamptz,
  created_by              uuid not null references profiles(id),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table business_members (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  role        member_role not null,
  status      member_status not null default 'active',
  invited_by  uuid references profiles(id),
  joined_at   timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (business_id, user_id)
);
create index business_members_user_idx on business_members (user_id) where status = 'active';

create table staff_invitations (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  email       text not null check (email = lower(email)),
  role        member_role not null check (role <> 'owner'),
  token_hash  text not null unique,
  invited_by  uuid not null references profiles(id),
  expires_at  timestamptz not null,
  accepted_at timestamptz,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create unique index staff_invitations_open_idx
  on staff_invitations (business_id, email)
  where accepted_at is null and revoked_at is null;

create table branches (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 120),
  address     text,
  phone       text,
  is_main     boolean not null default false,
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, name)
);
create unique index branches_one_main_idx on branches (business_id) where is_main;

-- ---------------------------------------------------------------------------
-- Billing
-- ---------------------------------------------------------------------------
create table plans (
  code          text primary key,
  name          text not null,
  price_monthly numeric(14,2) not null check (price_monthly >= 0),
  max_branches  integer check (max_branches > 0),   -- null = unlimited
  max_products  integer check (max_products > 0),   -- null = unlimited
  max_staff     integer not null check (max_staff > 0),
  features      text[] not null default '{}',
  is_active     boolean not null default true,
  sort_order    integer not null default 0
);

create table subscriptions (
  id                         uuid primary key default gen_random_uuid(),
  business_id                uuid not null unique references businesses(id) on delete cascade,
  plan_code                  text not null references plans(code),
  status                     subscription_status not null,
  trial_ends_at              timestamptz,
  current_period_start       timestamptz,
  current_period_end         timestamptz,
  grace_ends_at              timestamptz,
  cancel_at_period_end       boolean not null default false,
  cancelled_at               timestamptz,
  provider                   payment_provider,
  provider_customer_code     text,
  provider_subscription_code text,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);

create table subscription_payments (
  id                      uuid primary key default gen_random_uuid(),
  business_id             uuid not null references businesses(id) on delete cascade,
  subscription_id         uuid not null references subscriptions(id) on delete cascade,
  plan_code               text not null references plans(code),
  amount                  numeric(14,2) not null check (amount > 0),
  currency                char(3) not null default 'NGN',
  provider                payment_provider not null,
  reference               text not null unique,
  provider_transaction_id text,
  status                  provider_payment_status not null default 'pending',
  paid_at                 timestamptz,
  verified_at             timestamptz,
  raw_response            jsonb,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index subscription_payments_business_idx on subscription_payments (business_id, created_at desc);

-- Idempotency for payment-provider webhooks. System-only table.
create table webhook_events (
  id           uuid primary key default gen_random_uuid(),
  provider     payment_provider not null,
  event_id     text not null,
  event_type   text not null,
  payload      jsonb not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- Catalogue and stock
-- ---------------------------------------------------------------------------
create table product_categories (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (business_id, id)
);
create unique index product_categories_name_idx on product_categories (business_id, lower(name));

create table suppliers (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references businesses(id) on delete cascade,
  name                text not null check (length(trim(name)) between 1 and 120),
  contact_name        text,
  phone               text,
  email               text,
  address             text,
  notes               text,
  outstanding_balance numeric(14,2) not null default 0 check (outstanding_balance >= 0),
  archived_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (business_id, id)
);
create index suppliers_business_idx on suppliers (business_id, name);

create table products (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references businesses(id) on delete cascade,
  category_id         uuid,
  supplier_id         uuid,
  name                text not null check (length(trim(name)) between 1 and 160),
  sku                 text,
  barcode             text,
  description         text,
  image_url           text,
  unit                text not null default 'pcs',
  cost_price          numeric(14,2) not null default 0 check (cost_price >= 0),
  selling_price       numeric(14,2) not null check (selling_price >= 0),
  low_stock_threshold numeric(12,3) not null default 0 check (low_stock_threshold >= 0),
  track_stock         boolean not null default true,
  archived_at         timestamptz,
  created_by          uuid references profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, category_id) references product_categories (business_id, id),
  foreign key (business_id, supplier_id) references suppliers (business_id, id)
);
create unique index products_sku_idx on products (business_id, sku) where sku is not null;
create unique index products_barcode_idx on products (business_id, barcode) where barcode is not null;
create index products_name_idx on products (business_id, lower(name));

create table branch_stock (
  business_id uuid not null references businesses(id) on delete cascade,
  branch_id   uuid not null,
  product_id  uuid not null,
  quantity    numeric(12,3) not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (branch_id, product_id),
  foreign key (business_id, branch_id) references branches (business_id, id) on delete cascade,
  foreign key (business_id, product_id) references products (business_id, id) on delete cascade
);
create index branch_stock_business_idx on branch_stock (business_id, product_id);

-- Append-only stock ledger. Every change to branch_stock writes one row here.
create table inventory_movements (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  branch_id       uuid not null,
  product_id      uuid not null,
  type            movement_type not null,
  quantity_change numeric(12,3) not null check (quantity_change <> 0),
  balance_after   numeric(12,3) not null,
  unit_cost       numeric(14,2) check (unit_cost >= 0),
  reference_type  text,
  reference_id    uuid,
  reason          text,
  created_by      uuid references profiles(id),
  created_at      timestamptz not null default now(),
  foreign key (business_id, branch_id) references branches (business_id, id),
  foreign key (business_id, product_id) references products (business_id, id)
);
create index inventory_movements_product_idx
  on inventory_movements (business_id, product_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------------
create table customers (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references businesses(id) on delete cascade,
  name                text not null check (length(trim(name)) between 1 and 120),
  phone               text,
  email               text,
  address             text,
  notes               text,
  total_spent         numeric(14,2) not null default 0 check (total_spent >= 0),
  outstanding_balance numeric(14,2) not null default 0 check (outstanding_balance >= 0),
  archived_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (business_id, id)
);
create unique index customers_phone_idx on customers (business_id, phone) where phone is not null;
create index customers_name_idx on customers (business_id, lower(name));
create index customers_debt_idx on customers (business_id) where outstanding_balance > 0;

-- A debt repayment. It is allocated to sales/invoices as sale_payments / invoice_payments rows.
create table customer_payments (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  customer_id  uuid not null,
  amount       numeric(14,2) not null check (amount > 0),
  method       payment_method not null,
  method_label text,
  reference    text,
  notes        text,
  received_by  uuid references profiles(id),
  created_at   timestamptz not null default now(),
  unique (business_id, id),
  foreign key (business_id, customer_id) references customers (business_id, id),
  check (method <> 'other' or method_label is not null)
);
create index customer_payments_customer_idx on customer_payments (business_id, customer_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Document numbering (gap-free per business and type)
-- ---------------------------------------------------------------------------
create table document_sequences (
  business_id uuid not null references businesses(id) on delete cascade,
  doc_type    document_type not null,
  prefix      text not null,
  next_value  bigint not null default 1 check (next_value > 0),
  primary key (business_id, doc_type)
);

-- ---------------------------------------------------------------------------
-- Sales
-- ---------------------------------------------------------------------------
create table sales (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  branch_id       uuid not null,
  sale_number     text not null,
  customer_id     uuid,
  cashier_id      uuid not null references profiles(id),
  subtotal        numeric(14,2) not null check (subtotal >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  total           numeric(14,2) not null check (total >= 0),
  amount_paid     numeric(14,2) not null default 0 check (amount_paid >= 0),
  amount_refunded numeric(14,2) not null default 0 check (amount_refunded >= 0),
  status          sale_status not null default 'completed',
  payment_status  settlement_status not null,
  notes           text,
  voided_at       timestamptz,
  voided_by       uuid references profiles(id),
  void_reason     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, sale_number),
  foreign key (business_id, branch_id) references branches (business_id, id),
  foreign key (business_id, customer_id) references customers (business_id, id),
  check (discount_amount <= subtotal),
  check (total = subtotal - discount_amount),
  check (amount_paid <= total),
  check (amount_refunded <= amount_paid),
  -- An unpaid balance must belong to a known customer (credit sale).
  check (amount_paid = total or customer_id is not null or status = 'voided'),
  check ((status = 'voided') = (voided_at is not null))
);
create index sales_business_created_idx on sales (business_id, created_at desc);
create index sales_cashier_idx on sales (business_id, cashier_id, created_at desc);
create index sales_customer_idx on sales (business_id, customer_id) where customer_id is not null;

create table sale_items (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references businesses(id) on delete cascade,
  sale_id           uuid not null,
  product_id        uuid not null,
  product_name      text not null,
  quantity          numeric(12,3) not null check (quantity > 0),
  unit_price        numeric(14,2) not null check (unit_price >= 0),
  unit_cost         numeric(14,2) not null check (unit_cost >= 0),
  discount_amount   numeric(14,2) not null default 0 check (discount_amount >= 0),
  line_total        numeric(14,2) not null check (line_total >= 0),
  refunded_quantity numeric(12,3) not null default 0 check (refunded_quantity >= 0),
  unique (business_id, id),
  foreign key (business_id, sale_id) references sales (business_id, id) on delete cascade,
  foreign key (business_id, product_id) references products (business_id, id),
  check (refunded_quantity <= quantity),
  check (line_total = round(quantity * unit_price, 2) - discount_amount)
);
create index sale_items_sale_idx on sale_items (sale_id);
create index sale_items_product_idx on sale_items (business_id, product_id);

create table sale_payments (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references businesses(id) on delete cascade,
  sale_id             uuid not null,
  customer_payment_id uuid,
  method              payment_method not null,
  method_label        text,
  amount              numeric(14,2) not null check (amount > 0),
  reference           text,
  status              payment_record_status not null default 'confirmed',
  received_by         uuid references profiles(id),
  created_at          timestamptz not null default now(),
  foreign key (business_id, sale_id) references sales (business_id, id) on delete cascade,
  foreign key (business_id, customer_payment_id) references customer_payments (business_id, id),
  check (method <> 'other' or method_label is not null)
);
create index sale_payments_sale_idx on sale_payments (sale_id);
create index sale_payments_method_idx on sale_payments (business_id, method, created_at);

create table sale_refunds (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references businesses(id) on delete cascade,
  sale_id       uuid not null,
  refund_number text not null,
  amount        numeric(14,2) not null check (amount > 0),
  method        payment_method not null,
  method_label  text,
  reason        text not null,
  restock       boolean not null default true,
  refunded_by   uuid not null references profiles(id),
  created_at    timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, refund_number),
  foreign key (business_id, sale_id) references sales (business_id, id)
);

create table sale_refund_items (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  refund_id    uuid not null,
  sale_item_id uuid not null,
  quantity     numeric(12,3) not null check (quantity > 0),
  foreign key (business_id, refund_id) references sale_refunds (business_id, id) on delete cascade,
  foreign key (business_id, sale_item_id) references sale_items (business_id, id)
);

-- ---------------------------------------------------------------------------
-- Expenses
-- ---------------------------------------------------------------------------
create table expense_categories (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (business_id, id)
);
create unique index expense_categories_name_idx on expense_categories (business_id, lower(name));

create table expenses (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references businesses(id) on delete cascade,
  branch_id      uuid,
  category_id    uuid not null,
  description    text not null check (length(trim(description)) between 1 and 500),
  amount         numeric(14,2) not null check (amount > 0),
  method         payment_method not null,
  method_label   text,
  expense_date   date not null,
  attachment_url text,
  recorded_by    uuid references profiles(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  foreign key (business_id, branch_id) references branches (business_id, id),
  foreign key (business_id, category_id) references expense_categories (business_id, id),
  check (method <> 'other' or method_label is not null)
);
create index expenses_date_idx on expenses (business_id, expense_date desc);
create index expenses_category_idx on expenses (business_id, category_id, expense_date desc);

-- ---------------------------------------------------------------------------
-- Suppliers: purchasing
-- ---------------------------------------------------------------------------
create table purchase_orders (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references businesses(id) on delete cascade,
  branch_id     uuid not null,
  supplier_id   uuid not null,
  po_number     text not null,
  status        purchase_order_status not null default 'draft',
  order_date    date not null default current_date,
  expected_date date,
  received_at   timestamptz,
  total         numeric(14,2) not null default 0 check (total >= 0),
  amount_paid   numeric(14,2) not null default 0 check (amount_paid >= 0),
  notes         text,
  created_by    uuid references profiles(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, po_number),
  foreign key (business_id, branch_id) references branches (business_id, id),
  foreign key (business_id, supplier_id) references suppliers (business_id, id),
  check (amount_paid <= total)
);
create index purchase_orders_supplier_idx on purchase_orders (business_id, supplier_id, order_date desc);

create table purchase_order_items (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references businesses(id) on delete cascade,
  purchase_order_id uuid not null,
  product_id        uuid not null,
  quantity_ordered  numeric(12,3) not null check (quantity_ordered > 0),
  quantity_received numeric(12,3) not null default 0 check (quantity_received >= 0),
  unit_cost         numeric(14,2) not null check (unit_cost >= 0),
  line_total        numeric(14,2) not null check (line_total >= 0),
  foreign key (business_id, purchase_order_id) references purchase_orders (business_id, id) on delete cascade,
  foreign key (business_id, product_id) references products (business_id, id),
  check (quantity_received <= quantity_ordered),
  check (line_total = round(quantity_ordered * unit_cost, 2))
);
create index purchase_order_items_po_idx on purchase_order_items (purchase_order_id);

create table supplier_payments (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references businesses(id) on delete cascade,
  supplier_id       uuid not null,
  purchase_order_id uuid,
  amount            numeric(14,2) not null check (amount > 0),
  method            payment_method not null,
  method_label      text,
  reference         text,
  paid_at           timestamptz not null default now(),
  recorded_by       uuid references profiles(id),
  created_at        timestamptz not null default now(),
  foreign key (business_id, supplier_id) references suppliers (business_id, id),
  foreign key (business_id, purchase_order_id) references purchase_orders (business_id, id),
  check (method <> 'other' or method_label is not null)
);
create index supplier_payments_supplier_idx on supplier_payments (business_id, supplier_id, paid_at desc);

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------
create table invoices (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  branch_id       uuid,
  invoice_number  text not null,
  customer_id     uuid not null,
  sale_id         uuid,
  issue_date      date not null default current_date,
  due_date        date not null,
  subtotal        numeric(14,2) not null check (subtotal >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  tax_amount      numeric(14,2) not null default 0 check (tax_amount >= 0),
  total           numeric(14,2) not null check (total >= 0),
  amount_paid     numeric(14,2) not null default 0 check (amount_paid >= 0),
  status          invoice_status not null default 'draft',
  notes           text,
  terms           text,
  created_by      uuid references profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, invoice_number),
  foreign key (business_id, branch_id) references branches (business_id, id),
  foreign key (business_id, customer_id) references customers (business_id, id),
  foreign key (business_id, sale_id) references sales (business_id, id),
  check (due_date >= issue_date),
  check (discount_amount <= subtotal),
  check (total = subtotal - discount_amount + tax_amount),
  check (amount_paid <= total)
);
create index invoices_status_idx on invoices (business_id, status, due_date);
create index invoices_customer_idx on invoices (business_id, customer_id);

create table invoice_items (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  invoice_id  uuid not null,
  product_id  uuid,
  description text not null,
  quantity    numeric(12,3) not null check (quantity > 0),
  unit_price  numeric(14,2) not null check (unit_price >= 0),
  line_total  numeric(14,2) not null check (line_total >= 0),
  foreign key (business_id, invoice_id) references invoices (business_id, id) on delete cascade,
  foreign key (business_id, product_id) references products (business_id, id),
  check (line_total = round(quantity * unit_price, 2))
);
create index invoice_items_invoice_idx on invoice_items (invoice_id);

create table invoice_payments (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references businesses(id) on delete cascade,
  invoice_id          uuid not null,
  customer_payment_id uuid,
  method              payment_method not null,
  method_label        text,
  amount              numeric(14,2) not null check (amount > 0),
  reference           text,
  received_by         uuid references profiles(id),
  created_at          timestamptz not null default now(),
  foreign key (business_id, invoice_id) references invoices (business_id, id) on delete cascade,
  foreign key (business_id, customer_payment_id) references customer_payments (business_id, id),
  check (method <> 'other' or method_label is not null)
);
create index invoice_payments_invoice_idx on invoice_payments (invoice_id);

-- ---------------------------------------------------------------------------
-- Notifications and audit
-- ---------------------------------------------------------------------------
create table notifications (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  type        text not null,
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on notifications (business_id, user_id, created_at desc);

create table audit_logs (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  actor_id    uuid references profiles(id),
  action      text not null,
  entity_type text not null,
  entity_id   uuid,
  before_data jsonb,
  after_data  jsonb,
  ip_address  inet,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index audit_logs_business_idx on audit_logs (business_id, created_at desc);
create index audit_logs_entity_idx on audit_logs (business_id, entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'businesses', 'business_members', 'branches', 'subscriptions',
    'subscription_payments', 'product_categories', 'suppliers', 'products', 'customers',
    'sales', 'expense_categories', 'expenses', 'purchase_orders', 'invoices'
  ] loop
    execute format(
      'create trigger %I before update on %I for each row execute function app.set_updated_at()',
      t || '_updated_at', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Plans (prices in NGN)
-- ---------------------------------------------------------------------------
insert into plans (code, name, price_monthly, max_branches, max_products, max_staff, features, sort_order) values
  ('starter',  'Starter',  3500.00,  1,    100,  2,
    array['sales', 'inventory', 'customers', 'basic_reports'], 1),
  ('growth',   'Growth',   7500.00,  1,    1000, 5,
    array['sales', 'inventory', 'customers', 'basic_reports', 'expenses', 'suppliers',
          'invoices', 'advanced_reports', 'customer_debts'], 2),
  ('business', 'Business', 15000.00, null, null, 15,
    array['sales', 'inventory', 'customers', 'basic_reports', 'expenses', 'suppliers',
          'invoices', 'advanced_reports', 'customer_debts', 'multi_branch',
          'advanced_analytics', 'employee_reports', 'priority_support'], 3);
