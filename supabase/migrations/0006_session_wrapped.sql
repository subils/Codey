-- Codey · Wrapped de la sesión (resumen tipo Spotify Wrapped al cerrar).
--
-- No guarda datos nuevos de los alumnos: todo el Wrapped se calcula de las
-- tablas que ya existen (evaluations, student_progress, diagnoses…). Aquí solo
-- vive lo que el cálculo no puede deducir:
--   - cuándo se cerró la sesión (sessions no lo guarda);
--   - la tarjeta que proyecta el profe, para que los alumnos la sigan con el
--     polling de 3 s (step = -1: el profe aún está en la vista previa);
--   - las decisiones del profe (ocultar nombres, qué blooper o ninguno);
--   - el texto que redactó la IA, para no llamarla dos veces.
-- La fila la crea POST /api/sessions/[id]/close. Se borra con la sesión.

create table public.session_wrapped (
  session_id     uuid primary key references public.sessions (id) on delete cascade,
  closed_at      timestamptz not null default now(),
  step           int not null default -1 check (step between -1 and 20),
  finished       boolean not null default false,
  hide_names     boolean not null default false,
  -- Índice en la lista ordenada de bloopers candidatos; -1 = sin blooper.
  blooper_choice int not null default 0 check (blooper_choice between -1 and 9),
  -- Sube con cada cambio de ajustes, para que el alumno recargue el Wrapped.
  revision       int not null default 0 check (revision >= 0),
  -- Texto de la IA ya validado (WrappedCopy de lib/wrapped/copy.ts). Null
  -- hasta que el profe abre el Wrapped por primera vez.
  copy           jsonb,
  updated_at     timestamptz not null default now()
);

-- Como el resto: RLS sin políticas (0002_hardening ya quita los privilegios
-- de anon/authenticated con `alter default privileges`).
alter table public.session_wrapped enable row level security;
grant all on public.session_wrapped to service_role;
