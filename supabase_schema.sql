-- ============================================================================
--  Check Hogar · esquema de Supabase
--  Pega TODO este archivo en: Supabase → SQL Editor → New query → Run.
--  Es idempotente: puedes ejecutarlo varias veces sin romper nada.
-- ============================================================================

-- ---------- 1. Tablas -------------------------------------------------------

create table if not exists public.tasks (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 200),
  zone          text not null default 'limpieza'
                  check (zone in ('limpieza','cocina','mascotas','compras','lavanderia','mantenimiento')),
  assignee      text not null default 'free'
                  check (assignee in ('jorge','andrea','both','free')),
  priority      text not null default 'normal' check (priority in ('normal','urgent')),
  due_date      date,
  recurrence    text not null default 'none'
                  check (recurrence in ('none','daily','every3','weekly','monthly')),
  completed     boolean not null default false,
  completed_at  timestamptz,
  completed_by  text check (completed_by in ('jorge','andrea')),
  created_by    text check (created_by in ('jorge','andrea')),
  spawned_id    uuid,                       -- siguiente ocurrencia de una tarea recurrente
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()   -- lo fija el cliente (last-write-wins)
);

create table if not exists public.activity_log (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid,                          -- sin FK a propósito: la bitácora sobrevive al borrado
  task_title  text not null,
  actor       text not null check (actor in ('jorge','andrea')),
  action      text not null
                check (action in ('created','completed','reopened','reassigned','edited','postponed','deleted')),
  detail      text,
  created_at  timestamptz not null default now()
);

-- Una sola fila (id = 1): nombres y colores de los perfiles
create table if not exists public.household_settings (
  id          int primary key default 1 check (id = 1),
  profiles    jsonb not null default '{
      "jorge":  {"name": "Jorge",  "color": "#3478F6"},
      "andrea": {"name": "Andrea", "color": "#F0569B"}
    }'::jsonb,
  updated_at  timestamptz not null default now()
);
insert into public.household_settings (id) values (1) on conflict (id) do nothing;

-- Código del hogar (hash). Nadie puede leerla desde la app: solo se consulta vía check_household_pin().
create table if not exists public.household_secrets (
  id        int primary key default 1 check (id = 1),
  pin_hash  text not null
);
-- Código inicial = 1234  →  CÁMBIALO (ver sección 6, al final)
insert into public.household_secrets (id, pin_hash)
values (1, encode(sha256(convert_to('check-hogar:1234', 'utf8')), 'hex'))
on conflict (id) do nothing;

-- ---------- 2. Índices ------------------------------------------------------

create index if not exists tasks_due_idx        on public.tasks (completed, due_date);
create index if not exists tasks_zone_idx       on public.tasks (zone) where not completed;
create index if not exists tasks_completed_idx  on public.tasks (completed_at desc) where completed;
create index if not exists activity_created_idx on public.activity_log (created_at desc);

-- ---------- 3. Validación del código (RPC) ---------------------------------

create or replace function public.check_household_pin(code text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.household_secrets s
    where s.id = 1
      and s.pin_hash = encode(sha256(convert_to('check-hogar:' || code, 'utf8')), 'hex')
  );
$$;

revoke all on function public.check_household_pin(text) from public;
grant execute on function public.check_household_pin(text) to anon, authenticated;

-- ---------- 4. Row Level Security -------------------------------------------
-- La app no usa cuentas de usuario: entra con la clave "anon" + el código del hogar (que valida la
-- pantalla de bloqueo). Por eso las políticas permiten a "anon" operar sobre las tablas de la app.
-- Consecuencia: quien tenga tu URL + anon key de Supabase podría leer/escribir tareas. Para tareas
-- domésticas es un riesgo asumible; no guardes datos sensibles. household_secrets queda cerrada del todo.

alter table public.tasks              enable row level security;
alter table public.activity_log       enable row level security;
alter table public.household_settings enable row level security;
alter table public.household_secrets  enable row level security;   -- sin políticas = inaccesible

drop policy if exists "tasks_all"     on public.tasks;
drop policy if exists "activity_rw"   on public.activity_log;
drop policy if exists "settings_rw"   on public.household_settings;

create policy "tasks_all" on public.tasks
  for all to anon, authenticated using (true) with check (true);

create policy "activity_rw" on public.activity_log
  for all to anon, authenticated using (true) with check (true);

create policy "settings_rw" on public.household_settings
  for all to anon, authenticated using (id = 1) with check (id = 1);

-- Permisos de la API (por si tu proyecto no los concede automáticamente a tablas nuevas)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete
  on public.tasks, public.activity_log, public.household_settings to anon, authenticated;

revoke all on public.household_secrets from anon, authenticated;

-- ---------- 5. Tiempo real --------------------------------------------------

alter table public.tasks              replica identity full;
alter table public.activity_log       replica identity full;
alter table public.household_settings replica identity full;

do $$
declare t text;
begin
  foreach t in array array['tasks','activity_log','household_settings'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- 6. CAMBIAR EL CÓDIGO DEL HOGAR ----------------------------------
-- Ejecuta esto (con TU código, solo dígitos) en el SQL Editor cuando quieras cambiarlo:
--
--   update public.household_secrets
--      set pin_hash = encode(sha256(convert_to('check-hogar:' || '482913', 'utf8')), 'hex')
--    where id = 1;
