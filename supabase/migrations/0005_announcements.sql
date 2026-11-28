-- Codey · anuncios del profe a toda la clase ("Class ends in 5 minutes").
-- Aplicada por subils el 28/11/2026.
--
-- A diferencia de class_hints, un anuncio no va ligado a ningún problema: lo
-- ven todos los alumnos de la sesión, estén en el ejercicio que estén. Vive
-- con la sesión (se borra en cascada con ella).

create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  -- Mismo valor que ANNOUNCEMENT_MAX_LENGTH (lib/contracts.ts).
  text        text not null check (char_length(btrim(text)) between 1 and 160),
  created_at  timestamptz not null default now()
);

create index announcements_session_idx on public.announcements (session_id, created_at desc);

-- Como el resto: RLS sin políticas (0002_hardening ya quita los privilegios
-- de anon/authenticated con `alter default privileges`).
alter table public.announcements enable row level security;
