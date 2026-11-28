-- Codey · pistas del profe a toda la clase (guía Alex + David, fase 3)
-- PENDIENTE DE REVISIÓN DE SUBILS: no aplicar hasta que la apruebe.
--
-- Una pista de clase la envía el profe sobre un problema de la sesión, a todos
-- los alumnos a la vez (a diferencia de `hints`, que es de un alumno y la
-- genera la IA tras 3 bloques mal). El texto lo escribe el profe o parte de un
-- borrador de la IA que el profe revisa; `source` guarda cuál de las dos, para
-- que el producto distinga lo que decidió el profe de lo que propuso la IA.
-- Antes de guardarla, la API comprueba que no contiene líneas de la solución.

create table public.class_hints (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  problem_id  text not null references public.problems (id),
  -- Mismos valores que CLASS_HINT_MAX_LENGTH y CLASS_HINT_SOURCES (lib/contracts.ts).
  text        text not null check (char_length(btrim(text)) between 1 and 400),
  source      text not null check (source in ('ai', 'teacher')),
  created_at  timestamptz not null default now(),
  -- Solo problemas de la propia sesión.
  foreign key (session_id, problem_id)
    references public.session_problems (session_id, problem_id) on delete cascade
);

create index class_hints_session_idx on public.class_hints (session_id, problem_id, created_at);

-- Como el resto: RLS sin políticas. Los privilegios de anon/authenticated ya
-- los quita 0002_hardening con `alter default privileges`.
alter table public.class_hints enable row level security;
