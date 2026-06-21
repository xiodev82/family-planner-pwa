create extension if not exists pgcrypto;

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  role text not null,
  avatar text not null,
  color text not null,
  next_activity text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null,
  description text,
  activity_type text not null,
  category text,
  scheduled_date date not null,
  time_label text not null,
  duration_minutes int not null default 30,
  priority text not null default 'media',
  energy_level text not null default 'media',
  location text,
  tags text[] not null default '{}',
  owner_name text not null,
  repeat_label text,
  color_class text not null default 'bg-sky-100 text-sky-700',
  status text not null default 'Pendiente',
  created_at timestamptz not null default now()
);

create table if not exists public.quick_ideas (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  content text not null,
  converted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null,
  progress int not null default 0 check (progress >= 0 and progress <= 100),
  detail text not null,
  created_at timestamptz not null default now()
);

alter table public.households enable row level security;
alter table public.family_members enable row level security;
alter table public.activities enable row level security;
alter table public.quick_ideas enable row level security;
alter table public.goals enable row level security;

drop policy if exists "public households read write" on public.households;
drop policy if exists "public family_members read write" on public.family_members;
drop policy if exists "public activities read write" on public.activities;
drop policy if exists "public quick_ideas read write" on public.quick_ideas;
drop policy if exists "public goals read write" on public.goals;

create policy "public households read write"
on public.households
for all
to anon, authenticated
using (true)
with check (true);

create policy "public family_members read write"
on public.family_members
for all
to anon, authenticated
using (true)
with check (true);

create policy "public activities read write"
on public.activities
for all
to anon, authenticated
using (true)
with check (true);

create policy "public quick_ideas read write"
on public.quick_ideas
for all
to anon, authenticated
using (true)
with check (true);

create policy "public goals read write"
on public.goals
for all
to anon, authenticated
using (true)
with check (true);

insert into public.households (slug, name)
values ('hogar-demo', 'Familia Flow Demo')
on conflict (slug) do nothing;

with target_household as (
  select id from public.households where slug = 'hogar-demo'
)
insert into public.family_members (household_id, name, role, avatar, color, next_activity, sort_order)
select id, member_name, member_role, member_avatar, member_color, member_next, member_order
from target_household
cross join (
  values
    ('Laura', 'Mamá', 'L', 'bg-rose-400', 'Dentista 09:30', 1),
    ('Diego', 'Papá', 'D', 'bg-amber-400', 'Sprint UX 11:00', 2),
    ('Emma', 'Hija', 'E', 'bg-sky-400', 'Piano 16:00', 3),
    ('Lucas', 'Hijo', 'L', 'bg-emerald-400', 'Fútbol 18:30', 4)
) as seed(member_name, member_role, member_avatar, member_color, member_next, member_order)
where not exists (
  select 1 from public.family_members fm
  where fm.household_id = (select id from target_household)
);

with target_household as (
  select id from public.households where slug = 'hogar-demo'
)
insert into public.activities (
  household_id, title, description, activity_type, category, scheduled_date, time_label,
  duration_minutes, priority, energy_level, owner_name, color_class, status
)
select
  id,
  title,
  description,
  activity_type,
  category,
  current_date,
  time_label,
  duration_minutes,
  priority,
  energy_level,
  owner_name,
  color_class,
  status
from target_household
cross join (
  values
    ('Llevar a Emma al dentista', 'Control anual', 'Cita médica', 'Salud', '09:30 - 10:15', 45, 'alta', 'media', 'Laura', 'bg-rose-100 text-rose-700', 'En curso'),
    ('Bloque de enfoque: propuesta UX', 'Preparar entregable del sprint', 'Trabajo', 'Trabajo', '11:00 - 12:30', 90, 'alta', 'alta', 'Diego', 'bg-amber-100 text-amber-700', 'Pendiente'),
    ('Compra semanal', 'Supermercado y farmacia', 'Compras', 'Hogar', '17:00 - 18:00', 60, 'media', 'baja', 'Compartido', 'bg-emerald-100 text-emerald-700', 'Pendiente'),
    ('Noche de mímicas', 'Actividad recreativa rápida', 'Diversión', 'Familia', '20:30 - 21:15', 45, 'media', 'ligera', 'Familia', 'bg-sky-100 text-sky-700', 'Listo')
) as seed(title, description, activity_type, category, time_label, duration_minutes, priority, energy_level, owner_name, color_class, status)
where not exists (
  select 1 from public.activities a
  where a.household_id = (select id from target_household)
);

with target_household as (
  select id from public.households where slug = 'hogar-demo'
)
insert into public.quick_ideas (household_id, content)
select id, content
from target_household
cross join (
  values
    ('Planear picnic del domingo en el parque'),
    ('Crear lista de recetas para cenas rápidas'),
    ('Probar trivia de países con los niños')
) as seed(content)
where not exists (
  select 1 from public.quick_ideas qi
  where qi.household_id = (select id from target_household)
);

with target_household as (
  select id from public.households where slug = 'hogar-demo'
)
insert into public.goals (household_id, title, progress, detail)
select id, title, progress, detail
from target_household
cross join (
  values
    ('Aprender UX Research', 45, '12 de 30 horas'),
    ('Dormir mejor', 70, '5 noches saludables de 7'),
    ('Tiempo de calidad en familia', 62, '8 momentos de 13')
) as seed(title, progress, detail)
where not exists (
  select 1 from public.goals g
  where g.household_id = (select id from target_household)
);
