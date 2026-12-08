-- Server-authoritative public customer checkout.
-- Apply after DATABASE_SCHEMA.md and supabase/seed.sql.

create or replace function public.place_online_order(
  cart_items jsonb,
  payment_method text default 'Cash'
)
returns public.sales
language plpgsql
set search_path = ''
security invoker
as $$
declare
  customer_record public.customers%rowtype;
  item jsonb;
  product_record public.products%rowtype;
  sale_record public.sales%rowtype;
  subtotal numeric(12, 2) := 0;
  tax_total numeric(12, 2) := 0;
  quantity integer;
  item_subtotal numeric(12, 2);
  item_tax numeric(12, 2);
  invoice_number text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if cart_items is null or jsonb_array_length(cart_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  if payment_method not in ('Cash', 'Card', 'EFT', 'Mobile Money') then
    raise exception 'Invalid payment method';
  end if;

  select * into customer_record
  from public.customers
  where user_id = auth.uid()
    and is_active;

  if customer_record.id is null then
    raise exception 'Customer profile not found';
  end if;

  for item in select * from jsonb_array_elements(cart_items)
  loop
    quantity := coalesce((item->>'quantity')::integer, 0);
    if quantity < 1 then
      raise exception 'Invalid quantity';
    end if;

    select * into product_record
    from public.products
    where id = (item->>'productId')::uuid
      and is_active
    for update;

    if product_record.id is null then
      raise exception 'Product unavailable';
    end if;
    if product_record.stock < quantity then
      raise exception 'Insufficient stock for %', product_record.name;
    end if;

    item_subtotal := product_record.selling_price * quantity;
    item_tax := item_subtotal * product_record.tax_rate / 100;
    subtotal := subtotal + item_subtotal;
    tax_total := tax_total + item_tax;
  end loop;

  invoice_number := 'WEB-' || to_char(now(), 'YYMMDD') || '-' || floor(random() * 1000000)::text;

  insert into public.sales (
    invoice_number, customer_id, branch_id, subtotal, discount, tax, total,
    payment_method, status, sale_date, sold_by, type, order_source
  )
  values (
    invoice_number, customer_record.id, product_record.branch_id, subtotal, 0,
    tax_total, subtotal + tax_total, payment_method, 'pending_payment',
    current_date, auth.uid(), 'invoice', 'online'
  )
  returning * into sale_record;

  for item in select * from jsonb_array_elements(cart_items)
  loop
    quantity := (item->>'quantity')::integer;
    select * into product_record
    from public.products
    where id = (item->>'productId')::uuid
      and is_active
    for update;

    insert into public.sale_items (
      sale_id, product_id, product_name, quantity, unit_price, discount
    )
    values (
      sale_record.id, product_record.id, product_record.name, quantity,
      product_record.selling_price, 0
    );
  end loop;

  return sale_record;
end;
$$;

create policy sales_insert_own
  on public.sales for insert to authenticated
  with check (
    customer_id in (
      select c.id from public.customers as c
      where c.user_id = auth.uid()
        and c.is_active
    )
  );

create policy sale_items_insert_own
  on public.sale_items for insert to authenticated
  with check (
    sale_id in (
      select s.id
      from public.sales as s
      join public.customers as c on c.id = s.customer_id
      where c.user_id = auth.uid()
        and c.is_active
    )
  );

revoke all on function public.place_online_order(jsonb, text) from public;
grant execute on function public.place_online_order(jsonb, text) to authenticated;
