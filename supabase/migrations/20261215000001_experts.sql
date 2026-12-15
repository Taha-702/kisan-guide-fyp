create table if not exists public.experts (
  id text primary key,
  name text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  phone text not null default '',
  whatsapp text not null default '',
  role text not null,
  experience text not null default '',
  image text not null default '',
  rating numeric(2, 1) not null default 0 check (rating between 0 and 5),
  reviews_count integer not null default 0 check (reviews_count >= 0),
  is_verified boolean not null default false,
  availability text not null default 'Offline'
    check (availability in ('Available Now', 'Busy', 'Offline')),
  specializations text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists experts_active_availability_idx
  on public.experts(active, availability);

alter table public.experts enable row level security;
grant select on public.experts to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'experts'
      and policyname = 'Active experts are publicly readable'
  ) then
    execute 'create policy "Active experts are publicly readable" on public.experts for select to anon, authenticated using (active)';
  end if;
end;
$$;

insert into public.experts (
  id, name, lat, lng, phone, whatsapp, role, experience, image, rating,
  reviews_count, is_verified, availability, specializations
) values
  ('off-live-1', 'Dr.Iqbal', 30.585000, 73.838000, '03009998887', '923009998887',
   'Senior Agronomist', '15 years', '/images/profile.jpg', 5.0, 420, true, 'Available Now',
   array['Soil Health', 'Crop Nutrition', 'Pest Management']),
  ('off-1', 'Ahmed Raza', 31.565682, 74.314183, '03001234567', '923001234567',
   'Pest Control Specialist', '8 years', '/images/profilePic.jpg', 4.9, 142, true, 'Available Now',
   array['Pest Control', 'Wheat Crops', 'Soil Testing']),
  ('off-2', 'Sarah Khan', 31.5100, 74.3400, '03001234568', '923001234568',
   'Irrigation Expert', '5 years', '/images/avatars/avatar2.png', 4.7, 89, true, 'Busy',
   array['Drip Irrigation', 'Water Management', 'Rice Cultivation']),
  ('off-3', 'Tariq Mahmood', 31.5350, 74.3750, '03001234569', '923001234569',
   'Organic Farming Consultant', '12 years', '/images/avatars/avatar3.png', 5.0, 310, true, 'Offline',
   array['Organic Fertilizers', 'Canopy Management', 'Fruit Orchards']),
  ('off-4', 'Uzma Ali', 31.4900, 74.3800, '03001234570', '923001234570',
   'Fungal Disease Analyst', '4 years', '/images/avatars/avatar4.png', 4.8, 56, false, 'Available Now',
   array['Fungal Defense', 'Root Rot', 'Vegetable Farming']),
  ('off-5', 'Usman Ghani', 31.5600, 74.3100, '03001234571', '923001234571',
   'Agro-Technologist', '7 years', '/images/avatars/avatar5.png', 4.6, 112, true, 'Available Now',
   array['Precision Spraying', '(Drone) Mapping', 'Soil Fertility'])
on conflict (id) do nothing;
