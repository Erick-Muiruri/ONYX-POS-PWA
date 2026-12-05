-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ============================================================
-- 1. ENUMS
-- ============================================================
create type public.user_role as enum ('admin', 'manager', 'cashier');
create type public.product_category as enum ('Beauty', 'Salon', 'Cyber', 'Other');
create type public.payment_method as enum ('Cash', 'M-Pesa', 'Card', 'Other');

-- ============================================================
-- 2. TABLES
-- ============================================================

-- Profiles (1-to-1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role public.user_role not null default 'cashier',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Products & Services
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text unique,
  category public.product_category not null default 'Beauty',
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  selling_price numeric(12, 2) not null check (selling_price >= 0),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  unit text not null default 'pcs', -- pcs, ml, session, hour, page
  image_url text,
  description text,
  is_service boolean not null default false, -- true for Salon/Cyber services
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Sales Header
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique not null,
  cashier_id uuid not null references public.profiles(id) on delete restrict,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  tax numeric(12, 2) not null default 0 check (tax >= 0),
  total numeric(12, 2) not null check (total >= 0),
  payment_method public.payment_method not null default 'Cash',
  payment_ref text, -- Optional M-Pesa transaction code or card ref
  notes text,
  created_at timestamptz not null default now()
);

-- Sale Line Items
create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name text not null, -- Snapshot in case product is renamed later
  qty integer not null check (qty > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

-- Shop Settings (Singleton row: id = 1)
create table public.settings (
  id integer primary key default 1 check (id = 1),
  shop_name text not null default 'ONYX Beauty Shop & Cyber',
  shop_phone text default '',
  shop_address text default '',
  tax_rate numeric(5, 2) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  currency text not null default 'KES',
  receipt_footer text not null default 'Thank you for shopping at ONYX Beauty Shop & Cyber!',
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 3. INDEXES
-- ============================================================
create index idx_products_category on public.products(category);
create index idx_products_active on public.products(is_active);
create index idx_products_sku on public.products(sku);
create index idx_sales_created_at on public.sales(created_at desc);
create index idx_sales_cashier_id on public.sales(cashier_id);
create index idx_sale_items_sale_id on public.sale_items(sale_id);
create index idx_sale_items_product_id on public.sale_items(product_id);

-- ============================================================
-- 4. HELPER FUNCTIONS & TRIGGERS
-- ============================================================

-- Get current user's role safely (avoids infinite recursion in RLS)
create or replace function public.get_user_role()
returns public.user_role
language sql
security definer
stable
as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger trg_settings_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

-- Auto-create profile when a new auth user is added
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'cashier')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 5. ATOMIC CHECKOUT RPC FUNCTION
-- ============================================================
create or replace function public.process_sale(
  p_items jsonb,
  p_discount numeric,
  p_payment_method public.payment_method,
  p_payment_ref text default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_sale_id uuid;
  v_receipt_no text;
  v_tax_rate numeric;
  v_subtotal numeric := 0;
  v_tax numeric := 0;
  v_total numeric := 0;
  v_item jsonb;
  v_product record;
  v_line_discount numeric;
  v_line_total numeric;
begin
  -- Verify authenticated active user
  if public.get_user_role() is null then
    raise exception 'Unauthorized: inactive or unauthenticated user';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart cannot be empty';
  end if;

  -- Fetch tax rate from settings
  select tax_rate into v_tax_rate from public.settings where id = 1;
  v_tax_rate := coalesce(v_tax_rate, 0);

  -- Generate receipt number: ONYX-YYYYMMDD-XXXX
  v_receipt_no := 'ONYX-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(gen_random_uuid()::text, 1, 4));

  -- First pass: validate stock & compute subtotal
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and is_active = true
    for update;

    if not found then
      raise exception 'Product % not found or inactive', v_item->>'product_id';
    end if;

    if not v_product.is_service and v_product.stock_qty < (v_item->>'qty')::integer then
      raise exception 'Insufficient stock for % (Available: %)', v_product.name, v_product.stock_qty;
    end if;

    v_line_discount := coalesce((v_item->>'discount')::numeric, 0);
    v_line_total := greatest((v_product.selling_price * (v_item->>'qty')::integer) - v_line_discount, 0);
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  -- Compute tax & grand total
  v_tax := round((greatest(v_subtotal - coalesce(p_discount, 0), 0) * (v_tax_rate / 100.0)), 2);
  v_total := greatest(v_subtotal - coalesce(p_discount, 0), 0) + v_tax;

  -- Insert sale header
  insert into public.sales (
    receipt_no, cashier_id, subtotal, discount, tax, total, payment_method, payment_ref, notes
  ) values (
    v_receipt_no, auth.uid(), v_subtotal, coalesce(p_discount, 0), v_tax, v_total, p_payment_method, p_payment_ref, p_notes
  ) returning id into v_sale_id;

  -- Second pass: insert line items & decrement stock for physical products
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product from public.products where id = (v_item->>'product_id')::uuid;
    v_line_discount := coalesce((v_item->>'discount')::numeric, 0);
    v_line_total := greatest((v_product.selling_price * (v_item->>'qty')::integer) - v_line_discount, 0);

    insert into public.sale_items (
      sale_id, product_id, product_name, qty, unit_price, discount, line_total
    ) values (
      v_sale_id, v_product.id, v_product.name, (v_item->>'qty')::integer, v_product.selling_price, v_line_discount, v_line_total
    );

    if not v_product.is_service then
      update public.products
      set stock_qty = stock_qty - (v_item->>'qty')::integer
      where id = v_product.id;
    end if;
  end loop;

  return v_sale_id;
end;
$$;

-- ============================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.settings enable row level security;

-- PROFILES
create policy "Users can view own profile; Admin/Manager view all"
  on public.profiles for select
  using (auth.uid() = id or public.get_user_role() in ('admin', 'manager'));

create policy "Only Admin can update profiles"
  on public.profiles for update
  using (public.get_user_role() = 'admin');

-- PRODUCTS
create policy "Authenticated staff can view products"
  on public.products for select
  using (public.get_user_role() is not null);

create policy "Admin and Manager can insert products"
  on public.products for insert
  with check (public.get_user_role() in ('admin', 'manager'));

create policy "Admin and Manager can update products"
  on public.products for update
  using (public.get_user_role() in ('admin', 'manager'));

create policy "Only Admin can delete products"
  on public.products for delete
  using (public.get_user_role() = 'admin');

-- SALES
create policy "Admin/Manager view all sales; Cashier views own sales"
  on public.sales for select
  using (
    public.get_user_role() in ('admin', 'manager')
    or cashier_id = auth.uid()
  );

create policy "Staff can insert sales"
  on public.sales for insert
  with check (public.get_user_role() in ('admin', 'manager', 'cashier') and cashier_id = auth.uid());

-- SALE ITEMS
create policy "View sale items matching accessible sales"
  on public.sale_items for select
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_items.sale_id
      and (public.get_user_role() in ('admin', 'manager') or s.cashier_id = auth.uid())
    )
  );

-- SETTINGS
create policy "Authenticated staff can read settings"
  on public.settings for select
  using (public.get_user_role() is not null);

create policy "Only Admin can update settings"
  on public.settings for update
  using (public.get_user_role() = 'admin');