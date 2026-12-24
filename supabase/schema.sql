-- Arara da Keila — esquema do Supabase
-- Como usar: Supabase > SQL Editor > cole tudo > Run. Pode rodar de novo sem quebrar.
-- Depois: troque o e-mail de exemplo no final pelo e-mail real da Keila.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tabelas
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 90),
  description text not null default '',
  category text not null default 'Outros',
  size text not null default 'M',
  condition text not null default 'Seminova',
  price numeric(10,2) not null check (price > 0),
  old_price numeric(10,2) check (old_price is null or old_price > 0),
  measures text not null default '',
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','reserved','sold')),
  photos jsonb not null default '[]'::jsonb check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 8),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id int primary key check (id = 1),
  store_name text not null default 'Arara da Keila',
  whatsapp text not null default '5551983439093',
  instagram text not null default '',
  pix text not null default 'Pix combinado no WhatsApp',
  pickup_delivery text not null default 'Retirada combinada no WhatsApp; entrega a combinar.',
  notice text not null default 'Peças únicas: gostou, chama no WhatsApp para garantir a sua.',
  updated_at timestamptz not null default now()
);

create table if not exists public.interests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_title text not null default '',
  total numeric(10,2) not null default 0 check (total >= 0),
  source text not null default 'product' check (source in ('product','bag')),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  email text primary key check (position('@' in email) > 1),
  created_at timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

create index if not exists products_status_created_idx on public.products (status, created_at desc);
create index if not exists products_category_idx on public.products (category);
create index if not exists interests_created_idx on public.interests (created_at desc);

-- ------------------------------------------------------------- updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch on public.store_settings;
create trigger settings_touch before update on public.store_settings
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------- quem é admin?
-- Não basta estar logado: o e-mail precisa estar em admin_users.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ------------------------------------------------------------------- RLS
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.interests enable row level security;
alter table public.admin_users enable row level security;

grant select, insert, update, delete on public.products to anon, authenticated;
grant select, insert, update, delete on public.store_settings to anon, authenticated;
grant select, insert, update, delete on public.interests to anon, authenticated;
grant select on public.admin_users to authenticated;

-- Peças: público lê tudo menos rascunho; admin lê e gerencia tudo.
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products
  for select to anon, authenticated
  using (status <> 'draft' or public.is_admin());

drop policy if exists products_admin_insert on public.products;
create policy products_admin_insert on public.products
  for insert to authenticated with check (public.is_admin());

drop policy if exists products_admin_update on public.products;
create policy products_admin_update on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists products_admin_delete on public.products;
create policy products_admin_delete on public.products
  for delete to authenticated using (public.is_admin());

-- Configurações: público lê; só admin altera.
drop policy if exists settings_public_read on public.store_settings;
create policy settings_public_read on public.store_settings
  for select to anon, authenticated using (true);

drop policy if exists settings_admin_write on public.store_settings;
create policy settings_admin_write on public.store_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Interesses: público só registra o clique; só admin lê/apaga.
drop policy if exists interests_public_insert on public.interests;
create policy interests_public_insert on public.interests
  for insert to anon, authenticated
  with check (
    char_length(product_title) <= 90
    and total <= 100000
    and (product_id is null or exists (
      select 1 from public.products
      where id = product_id and status in ('published','reserved','sold')
    ))
  );

-- Anti-spam: no máximo 100 interesses em 10 minutos (loja pequena, uso real fica longe disso).
create or replace function public.interests_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.interests where created_at > now() - interval '10 minutes') >= 100 then
    raise exception 'rate limit';
  end if;
  return new;
end;
$$;
drop trigger if exists interests_rate_limit on public.interests;
create trigger interests_rate_limit before insert on public.interests
  for each row execute function public.interests_rate_limit();

drop policy if exists interests_admin_read on public.interests;
create policy interests_admin_read on public.interests
  for select to authenticated using (public.is_admin());

drop policy if exists interests_admin_delete on public.interests;
create policy interests_admin_delete on public.interests
  for delete to authenticated using (public.is_admin());

-- Lista de admins: cada um só enxerga o próprio e-mail (para o site conferir).
drop policy if exists admin_users_self_read on public.admin_users;
create policy admin_users_self_read on public.admin_users
  for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- --------------------------------------------------------- fotos (Storage)
insert into storage.buckets (id, name, public)
values ('product-photos', 'product-photos', true)
on conflict (id) do update set public = true;

drop policy if exists product_photos_public_read on storage.objects;
drop policy if exists product_photos_admin_read on storage.objects;
-- Sem leitura/listagem pública via API: as fotos abrem pela URL pública do bucket,
-- mas ninguém lista o acervo inteiro. Só admin lista/lê via API.
create policy product_photos_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'product-photos' and public.is_admin());

drop policy if exists product_photos_admin_insert on storage.objects;
create policy product_photos_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-photos' and public.is_admin());

drop policy if exists product_photos_admin_update on storage.objects;
create policy product_photos_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-photos' and public.is_admin())
  with check (bucket_id = 'product-photos' and public.is_admin());

drop policy if exists product_photos_admin_delete on storage.objects;
create policy product_photos_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-photos' and public.is_admin());

-- ------------------------------------------------------------ admin inicial
-- TROQUE pelo e-mail real da Keila (o mesmo que será criado em Authentication)
-- e rode esta linha de novo se precisar adicionar outra pessoa.
insert into public.admin_users (email)
values ('keila@exemplo.com')
on conflict (email) do nothing;
