insert into public.experts (
  id, name, lat, lng, phone, whatsapp, role, experience, image, rating,
  reviews_count, is_verified, availability, specializations
) values (
  'off-sahiwal-1',
  'Dr Ahmed',
  30.6682,
  73.1114,
  '03009998887',
  '923009998887',
  'Senior Agronomist',
  '15 years',
  '/pfp.webp',
  5.0,
  420,
  true,
  'Available Now',
  array['Soil Health', 'Crop Nutrition', 'Pest Management']
)
on conflict (id) do update set
  name = excluded.name,
  lat = excluded.lat,
  lng = excluded.lng,
  phone = excluded.phone,
  whatsapp = excluded.whatsapp,
  role = excluded.role,
  experience = excluded.experience,
  image = excluded.image,
  rating = excluded.rating,
  reviews_count = excluded.reviews_count,
  is_verified = excluded.is_verified,
  availability = excluded.availability,
  specializations = excluded.specializations;
