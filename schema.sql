-- ============================================================
-- CLAM FASHION — Esquema Supabase (Postgres)
-- Fase 3. Ejecutar en Supabase Studio → SQL Editor.
-- Incluye tablas, RLS, Storage y trigger de alta de perfil.
-- ============================================================

-- ----------------------------------------------------------------
-- 0. Extensiones
-- ----------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------
-- 1. Perfiles (extiende auth.users)
-- ----------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        text not null default 'customer' check (role in ('customer','admin')),
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------
-- 2. Helper: ¿el usuario actual es admin?
--    (SECURITY DEFINER para evitar recursión en políticas RLS)
-- ----------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Alta automática de perfil al registrarse
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------
-- 3. Catálogo
-- ----------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  sort_order  int not null default 0,
  image_url   text,
  created_at  timestamptz not null default now()
);
-- Para bases ya creadas sin la columna:
alter table public.categories add column if not exists image_url text;

create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  price       numeric(12,2) not null check (price >= 0),  -- ARS
  is_active   boolean not null default true,
  is_featured boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active on public.products(is_active);

create table if not exists public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  url         text not null,
  alt         text,
  sort_order  int not null default 0
);
create index if not exists idx_images_product on public.product_images(product_id);

create table if not exists public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  size        text,                      -- talle (S, M, L, 38, Único…)
  color       text,                      -- nombre del color
  color_hex   text,                      -- #RRGGBB para el chip
  stock       int not null default 0 check (stock >= 0),
  sku         text unique,
  unique (product_id, size, color)
);
create index if not exists idx_variants_product on public.product_variants(product_id);

-- updated_at automático en products
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists trg_products_touch on public.products;
create trigger trg_products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------
-- 4. Pedidos
-- ----------------------------------------------------------------
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id) on delete set null, -- null = invitado
  status          text not null default 'pending'
                  check (status in ('pending','paid','shipped','delivered','cancelled')),
  customer_name   text not null,
  customer_email  text not null,
  customer_phone  text,
  shipping_method text not null default 'envio' check (shipping_method in ('envio','retiro')),
  shipping_address text,
  subtotal        numeric(12,2) not null default 0,
  shipping_cost   numeric(12,2) not null default 0,
  total           numeric(12,2) not null default 0,
  mp_preference_id text,
  mp_payment_id    text,
  created_at      timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);

create table if not exists public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete cascade,
  variant_id    uuid references public.product_variants(id) on delete set null,
  product_name  text not null,   -- snapshot al momento de la compra
  size          text,
  color         text,
  unit_price    numeric(12,2) not null,
  quantity      int not null check (quantity > 0)
);
create index if not exists idx_items_order on public.order_items(order_id);

-- ----------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.categories       enable row level security;
alter table public.products         enable row level security;
alter table public.product_images   enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders           enable row level security;
alter table public.order_items      enable row level security;

-- PROFILES: cada uno ve/edita el suyo; admin todo
create policy "profiles_self_select" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_self_update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- CATÁLOGO: lectura pública de lo activo; escritura solo admin
create policy "categories_public_read" on public.categories
  for select using (true);
create policy "categories_admin_write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "products_public_read" on public.products
  for select using (is_active or public.is_admin());
create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

create policy "images_public_read" on public.product_images
  for select using (true);
create policy "images_admin_write" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

create policy "variants_public_read" on public.product_variants
  for select using (true);
create policy "variants_admin_write" on public.product_variants
  for all using (public.is_admin()) with check (public.is_admin());

-- ORDERS: el cliente ve los suyos; admin todo.
-- La creación/escritura de pedidos la hace la Netlify Function con service_role
-- (que ignora RLS), por eso no exponemos INSERT público.
create policy "orders_owner_select" on public.orders
  for select using (auth.uid() = user_id or public.is_admin());
create policy "orders_admin_write" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

create policy "items_owner_select" on public.order_items
  for select using (
    public.is_admin() or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );
create policy "items_admin_write" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------
-- 6. Storage: bucket de imágenes de producto (lectura pública, escritura admin)
-- ----------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "product_images_admin_insert" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());
create policy "product_images_admin_update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());
create policy "product_images_admin_delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ----------------------------------------------------------------
-- 6.bis Galería de Instagram (curada desde el admin)
--   Imágenes que reflejan el feed; el admin las sube/ordena/borra.
--   Las imágenes viven en el bucket product-images (carpeta instagram/).
-- ----------------------------------------------------------------
create table if not exists public.ig_posts (
  id          uuid primary key default gen_random_uuid(),
  url         text not null,          -- imagen (URL pública de Storage)
  link        text,                   -- permalink al post de Instagram (opcional)
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists idx_ig_sort on public.ig_posts(sort_order);

alter table public.ig_posts enable row level security;
create policy "ig_public_read" on public.ig_posts
  for select using (is_active or public.is_admin());
create policy "ig_admin_write" on public.ig_posts
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------
-- 6.bis-2 Reels / videos de Instagram (curados desde el admin)
--   Videos cortos que se muestran en la sección Instagram de la home.
--   Viven en el bucket product-images (carpeta reels/).
-- ----------------------------------------------------------------
create table if not exists public.ig_reels (
  id          uuid primary key default gen_random_uuid(),
  url         text not null,          -- video (URL pública de Storage)
  link        text,                   -- permalink al reel (opcional)
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists idx_ig_reels_sort on public.ig_reels(sort_order);

alter table public.ig_reels enable row level security;
create policy "ig_reels_public_read" on public.ig_reels
  for select using (is_active or public.is_admin());
create policy "ig_reels_admin_write" on public.ig_reels
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------
-- 6.ter Lookbook editorial (banda de campaña en la home)
--   Fotos grandes tipo editorial que el admin sube/ordena/borra.
--   Viven en el bucket product-images (carpeta lookbook/).
-- ----------------------------------------------------------------
create table if not exists public.lookbook (
  id          uuid primary key default gen_random_uuid(),
  url         text not null,          -- imagen (URL pública de Storage)
  caption     text,                   -- epígrafe opcional sobre la foto
  link        text,                   -- a dónde lleva al hacer clic (opcional)
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists idx_lookbook_sort on public.lookbook(sort_order);

alter table public.lookbook enable row level security;
create policy "lookbook_public_read" on public.lookbook
  for select using (is_active or public.is_admin());
create policy "lookbook_admin_write" on public.lookbook
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------
-- 6c. Contenido editable del sitio (portadas y textos de secciones)
--     Almacén clave→valor: 'value' para textos, 'image_url' para fotos.
-- ----------------------------------------------------------------
create table if not exists public.site_content (
  key        text primary key,
  value      text,
  image_url  text,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
create policy "content_public_read" on public.site_content
  for select using (true);
create policy "content_admin_write" on public.site_content
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------
-- 7. Seed inicial de categorías (del brief)
-- ----------------------------------------------------------------
insert into public.categories (name, slug, sort_order) values
  ('Mujer', 'mujer', 1),
  ('Hombre', 'hombre', 2),
  ('Unisex', 'unisex', 3),
  ('Calzado', 'calzado', 4),
  ('Accesorios', 'accesorios', 5),
  ('Hogar', 'hogar', 6),
  ('Fajas e íntima', 'fajas-intima', 7)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------
-- 8. Para crear el primer ADMIN:
--    1) Registrate normalmente en la web (crea el usuario en auth.users).
--    2) Ejecutá (reemplazando el email):
--    update public.profiles set role = 'admin'
--    where id = (select id from auth.users where email = 'TU_EMAIL@dominio.com');
-- ----------------------------------------------------------------
