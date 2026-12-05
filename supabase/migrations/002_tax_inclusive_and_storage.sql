-- ============================================================
-- 1. UPDATE process_sale FOR TAX-INCLUSIVE PRICING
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
  if public.get_user_role() is null then
    raise exception 'Unauthorized: inactive or unauthenticated user';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart cannot be empty';
  end if;

  select tax_rate into v_tax_rate from public.settings where id = 1;
  v_tax_rate := coalesce(v_tax_rate, 0);

  v_receipt_no := 'ONYX-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(gen_random_uuid()::text, 1, 4));

  -- Pass 1: Validate stock & compute tax-inclusive subtotal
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

  -- Tax-inclusive math: total is subtotal - discount; tax is extracted from total
  v_total := greatest(v_subtotal - coalesce(p_discount, 0), 0);
  if v_tax_rate > 0 then
    v_tax := round(v_total - (v_total / (1.0 + (v_tax_rate / 100.0))), 2);
  else
    v_tax := 0;
  end if;

  insert into public.sales (
    receipt_no, cashier_id, subtotal, discount, tax, total, payment_method, payment_ref, notes
  ) values (
    v_receipt_no, auth.uid(), v_subtotal, coalesce(p_discount, 0), v_tax, v_total, p_payment_method, p_payment_ref, p_notes
  ) returning id into v_sale_id;

  -- Pass 2: Insert line items & decrement stock for physical products only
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
-- 2. SUPABASE STORAGE BUCKET FOR PRODUCT IMAGES
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  2097152, -- 2MB max per image
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Public read access so product thumbnails load quickly
create policy "Public can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Only Admin & Manager can upload/update/delete product images
create policy "Admin and Manager can upload product images"
  on storage.objects for insert
  with check (
    bucket_id = 'product-images'
    and public.get_user_role() in ('admin', 'manager')
  );

create policy "Admin and Manager can delete product images"
  on storage.objects for delete
  using (
    bucket_id = 'product-images'
    and public.get_user_role() in ('admin', 'manager')
  );