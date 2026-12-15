create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  price numeric(10, 2) not null check (price >= 0),
  rating numeric(2, 1) not null default 0 check (rating >= 0 and rating <= 5),
  image text not null default '',
  category text not null,
  description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 3 and 2000),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create table if not exists public.fields (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  boundary jsonb not null check (jsonb_typeof(boundary) = 'array'),
  area_acres numeric(12, 2) not null check (area_acres >= 0),
  perimeter_meters numeric(14, 2) not null check (perimeter_meters >= 0),
  analysis jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null default 'cash_on_delivery'
    check (payment_method = 'cash_on_delivery'),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'refunded')),
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  discount numeric(10, 2) not null default 0 check (discount >= 0 and discount <= subtotal),
  total numeric(10, 2) not null check (total >= 0),
  customer_name text not null,
  phone text not null,
  delivery_address text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id) on delete restrict,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 100),
  line_total numeric(10, 2) not null check (line_total >= 0)
);

create table if not exists public.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expert_id text not null,
  message text not null check (char_length(message) between 3 and 2000),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  image_path text,
  model_name text not null,
  predictions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists reviews_product_created_idx on public.reviews(product_id, created_at desc);
create index if not exists fields_user_created_idx on public.fields(user_id, created_at desc);
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists consultations_user_created_idx on public.consultation_requests(user_id, created_at desc);
create index if not exists diagnoses_user_created_idx on public.diagnoses(user_id, created_at desc);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.reviews enable row level security;
alter table public.fields enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.consultation_requests enable row level security;
alter table public.diagnoses enable row level security;

create policy "Profiles are viewable by owner"
  on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Profiles are insertable by owner"
  on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Profiles are updatable by owner"
  on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Active products are publicly readable"
  on public.products for select to anon, authenticated using (active);

create policy "Reviews are publicly readable"
  on public.reviews for select to anon, authenticated using (true);
create policy "Users can create their own review"
  on public.reviews for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their own review"
  on public.reviews for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own review"
  on public.reviews for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users can read their own fields"
  on public.fields for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can create their own fields"
  on public.fields for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their own fields"
  on public.fields for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own fields"
  on public.fields for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users can read their own orders"
  on public.orders for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can read items from their own orders"
  on public.order_items for select to authenticated
  using (exists (select 1 from public.orders where orders.id = order_items.order_id and orders.user_id = (select auth.uid())));

create policy "Users can read their own consultation requests"
  on public.consultation_requests for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can create their own consultation requests"
  on public.consultation_requests for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Users can read their own diagnoses"
  on public.diagnoses for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can create their own diagnoses"
  on public.diagnoses for insert to authenticated with check ((select auth.uid()) = user_id);

grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select on public.reviews to anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.fields to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select, insert on public.consultation_requests to authenticated;
grant select, insert on public.diagnoses to authenticated;

create or replace function public.place_cod_order(
  p_items jsonb,
  p_customer_name text,
  p_phone text,
  p_delivery_address text,
  p_discount_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_subtotal numeric(10, 2);
  v_discount numeric(10, 2) := 0;
  v_discount_rate numeric := 0;
  v_item_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if char_length(trim(p_customer_name)) not between 2 and 120
    or char_length(trim(p_phone)) not between 5 and 40
    or char_length(trim(p_delivery_address)) not between 8 and 1000 then
    raise exception 'Please provide valid delivery details';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many order items';
  end if;

  select count(*) into v_item_count
  from jsonb_to_recordset(p_items) as item(product_id text, quantity integer)
  where item.product_id is null or item.quantity is null or item.quantity not between 1 and 100;

  if v_item_count > 0 then
    raise exception 'Invalid product or quantity';
  end if;

  select coalesce(sum(product.price * item.quantity), 0)
    into v_subtotal
  from jsonb_to_recordset(p_items) as item(product_id text, quantity integer)
  join public.products product on product.id = item.product_id and product.active;

  select count(*) into v_item_count
  from jsonb_to_recordset(p_items) as item(product_id text, quantity integer)
  left join public.products product on product.id = item.product_id and product.active
  where product.id is null;

  if v_item_count > 0 or v_subtotal <= 0 then
    raise exception 'One or more products are unavailable';
  end if;

  if upper(coalesce(trim(p_discount_code), '')) = 'FARMER10' then
    v_discount_rate := 0.10;
  elsif nullif(trim(p_discount_code), '') is not null then
    raise exception 'Invalid discount code';
  end if;

  v_discount := round(v_subtotal * v_discount_rate, 2);

  insert into public.orders (
    user_id, subtotal, discount, total, customer_name, phone, delivery_address
  ) values (
    v_user_id, v_subtotal, v_discount, v_subtotal - v_discount,
    trim(p_customer_name), trim(p_phone), trim(p_delivery_address)
  ) returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
  select v_order_id, product.id, product.name, product.price, item.quantity, product.price * item.quantity
  from jsonb_to_recordset(p_items) as item(product_id text, quantity integer)
  join public.products product on product.id = item.product_id and product.active;

  return v_order_id;
end;
$$;

revoke all on function public.place_cod_order(jsonb, text, text, text, text) from public, anon;
grant execute on function public.place_cod_order(jsonb, text, text, text, text) to authenticated;

insert into public.products (id, name, price, rating, image, category, description) values
  ('prod-1', 'AgriShield Pro', 29.99, 5.0, '/images/products/agrishield.png', 'Insecticides', 'Premium broad-spectrum insecticide for complete pest control.'),
  ('prod-2', 'CropGuard Max', 45.50, 4.8, '/images/products/cropGuard.png', 'Fungicides', 'Advanced fungal protection ensuring healthier leaf canopy.'),
  ('prod-3', 'BioGrow Spray', 34.00, 4.9, '/images/products/bioGrow.png', 'Organic Crop Care', 'Eco-friendly nutrient spray for organic farming enthusiast.'),
  ('prod-4', 'PestKill Ultra', 19.99, 4.7, '/images/products/pestKill.png', 'Insecticides', 'Fast-acting pest elimination solution.'),
  ('prod-5', 'WeedMaster Pro', 24.50, 4.6, '/images/products/agrishield.png', 'Herbicides', 'Selective herbicide for rapid weed control without harming crops.'),
  ('prod-6', 'RootBoost X', 39.99, 4.9, '/images/products/bioGrow.png', 'Fertilizers', 'Deep soil nutrient blend for explosive root development.'),
  ('prod-7', 'LeafShine Organic', 15.00, 4.5, '/images/products/cropGuard.png', 'Organic Crop Care', '100% natural leaf polish and mild insect repellent.'),
  ('prod-8', 'HydroNutrient Aqua', 45.00, 4.8, '/images/products/bioGrow.png', 'Fertilizers', 'Liquid fertilizer optimized for hydroponic and drip systems.'),
  ('prod-9', 'MiteGuard Supreme', 32.99, 4.7, '/images/products/pestKill.png', 'Insecticides', 'Specialized formula targeting spider mites and aphids.'),
  ('prod-10', 'FungiClear Soil', 28.50, 4.6, '/images/products/cropGuard.png', 'Fungicides', 'Soil-drench fungicide preventing root rot and damping off.')
on conflict (id) do update set
  name = excluded.name,
  price = excluded.price,
  rating = excluded.rating,
  image = excluded.image,
  category = excluded.category,
  description = excluded.description,
  updated_at = now();
