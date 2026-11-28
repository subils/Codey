-- Codey · esquema inicial
-- Ejecutar una vez en el SQL Editor de Supabase (o con `supabase db push`).
-- Todo el acceso va por el servidor con la service role. RLS activado en todas
-- las tablas y sin políticas: la anon key no puede leer ni escribir nada.

-- ---------------------------------------------------------------------------
-- Catálogo: temas, malentendidos y banco de problemas
-- ---------------------------------------------------------------------------

create table public.topics (
  id        text primary key check (id in ('variables', 'conditionals', 'loops')),
  name      text not null,
  position  int  not null
);

create table public.misconceptions (
  code        text primary key check (code ~ '^[a-z][a-z0-9_]*$'),
  topic_id    text not null references public.topics (id),
  concept     text not null,
  description text not null
);

-- Banco preparado. Las ids son legibles (p. ej. 'loops-sum-to-n') para que la
-- IA las devuelva tal cual y el seed sea estable.
-- solution_lines y reference_explanations NUNCA se envían al alumno.
create table public.problems (
  id                     text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  topic_id               text not null references public.topics (id),
  type                   text not null check (type in ('blocks', 'explain')),
  title                  text not null,
  statement              text not null,
  difficulty             int  not null check (difficulty between 1 and 3),
  target_misconceptions  text[] not null default '{}',
  position               int  not null,
  solution_lines         jsonb,  -- blocks: ["total = 0", "for i in range(1, n + 1):", ...]
  code_lines             jsonb,  -- explain: el algoritmo que se enseña
  reference_explanations jsonb,  -- explain: explicación correcta por línea
  -- coalesce(..., false): un CHECK que da NULL cuenta como aprobado.
  constraint problems_shape check (coalesce(
    (type = 'blocks'
      and jsonb_typeof(solution_lines) = 'array'
      and jsonb_array_length(solution_lines) > 0
      and code_lines is null
      and reference_explanations is null)
    or
    (type = 'explain'
      and solution_lines is null
      and jsonb_typeof(code_lines) = 'array'
      and jsonb_typeof(reference_explanations) = 'array'
      and jsonb_array_length(code_lines) > 0
      and jsonb_array_length(code_lines) = jsonb_array_length(reference_explanations)),
    false
  ))
);

-- ---------------------------------------------------------------------------
-- Clases, sesiones y alumnos
-- ---------------------------------------------------------------------------

create table public.classes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  join_code   text not null unique check (join_code ~ '^[A-Z0-9]{6}$'),
  created_at  timestamptz not null default now()
);

create table public.sessions (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes (id) on delete cascade,
  topic_id    text not null references public.topics (id),
  status      text not null default 'active' check (status in ('active', 'closed')),
  created_at  timestamptz not null default now()
);

-- Una sola sesión activa por clase: es la que ven los alumnos al entrar.
create unique index sessions_one_active_per_class
  on public.sessions (class_id) where status = 'active';

create table public.session_problems (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  problem_id  text not null references public.problems (id),
  position    int  not null,
  reason      text not null,  -- por qué lo eligió la IA (lo ve el profe)
  primary key (session_id, problem_id)
);

-- El alumno se reconoce entre sesiones por clase + nombre (sin login).
create table public.students (
  id            uuid primary key default gen_random_uuid(),
  class_id      uuid not null references public.classes (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 40),
  is_simulated  boolean not null default false,
  created_at    timestamptz not null default now()
);

create unique index students_class_name_unique
  on public.students (class_id, lower(btrim(name)));

-- ---------------------------------------------------------------------------
-- Evaluación, mapa de calor y pistas
-- ---------------------------------------------------------------------------

create table public.evaluations (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  student_id  uuid not null references public.students (id) on delete cascade,
  problem_id  text not null references public.problems (id),
  answer      jsonb not null,  -- blocks: { code, lines: [{ text, blockId }] } · explain: { explanations }
  result      jsonb not null,  -- salida validada de la IA (o del atajo determinista)
  solved      boolean not null default false,
  source      text not null check (source in ('ai', 'exact', 'cache')),
  created_at  timestamptz not null default now()
);

-- Mismo programa normalizado en el mismo problema → mismo resultado.
create table public.evaluation_cache (
  problem_id  text not null references public.problems (id) on delete cascade,
  code_hash   text not null,
  result      jsonb not null,
  created_at  timestamptz not null default now(),
  primary key (problem_id, code_hash)
);

-- EL MAPA DE CALOR: último estado de cada alumno en cada línea de la solución
-- (blocks) o del código a explicar (explain). Se sobrescribe con upsert.
create table public.line_results (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  problem_id  text not null references public.problems (id),
  student_id  uuid not null references public.students (id) on delete cascade,
  line_index  int  not null check (line_index >= 0),
  status      text not null check (status in ('correct', 'wrong', 'missing', 'partial')),
  updated_at  timestamptz not null default now(),
  primary key (session_id, problem_id, student_id, line_index)
);

-- Racha de bloques incorrectos seguidos (pista al llegar a 3) y progreso.
create table public.student_progress (
  session_id    uuid not null references public.sessions (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  problem_id    text not null references public.problems (id),
  wrong_streak  int  not null default 0 check (wrong_streak >= 0),
  hints_shown   int  not null default 0 check (hints_shown >= 0),
  solved        boolean not null default false,
  updated_at    timestamptz not null default now(),
  primary key (session_id, student_id, problem_id)
);

create table public.hints (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  student_id  uuid not null references public.students (id) on delete cascade,
  problem_id  text not null references public.problems (id),
  text        text not null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Diagnóstico y memoria del alumno
-- ---------------------------------------------------------------------------

create table public.diagnoses (
  id                  uuid primary key default gen_random_uuid(),
  evaluation_id       uuid not null references public.evaluations (id) on delete cascade,
  student_id          uuid not null references public.students (id) on delete cascade,
  misconception_code  text not null references public.misconceptions (code),
  confidence          real not null check (confidence between 0 and 1),
  reasoning           text not null,
  created_at          timestamptz not null default now()
);

-- MEMORIA PERSISTENTE: errores de cada alumno entre sesiones.
create table public.student_misconceptions (
  student_id          uuid not null references public.students (id) on delete cascade,
  misconception_code  text not null references public.misconceptions (code),
  confidence          real not null check (confidence between 0 and 1),
  evidence_count      int  not null default 1 check (evidence_count >= 0),
  resolved            boolean not null default false,
  updated_at          timestamptz not null default now(),
  primary key (student_id, misconception_code)
);

-- ---------------------------------------------------------------------------
-- Recomendaciones de la IA y decisión del profe
-- ---------------------------------------------------------------------------

create table public.recommendations (
  id               uuid primary key default gen_random_uuid(),
  session_id       uuid not null references public.sessions (id) on delete cascade,
  payload          jsonb not null,  -- ejercicios y temas recomendados, con razones
  chosen_topic_id  text references public.topics (id),  -- null hasta que el profe decide
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Índices en claves foráneas (las que no cubre ya una PK o un índice único)
-- ---------------------------------------------------------------------------

create index misconceptions_topic_id_idx          on public.misconceptions (topic_id);
create index problems_topic_id_idx                on public.problems (topic_id, position);
create index sessions_class_id_idx                on public.sessions (class_id, created_at desc);
create index sessions_topic_id_idx                on public.sessions (topic_id);
create index session_problems_problem_id_idx      on public.session_problems (problem_id);
create index evaluations_session_student_idx      on public.evaluations (session_id, student_id, created_at desc);
create index evaluations_student_id_idx           on public.evaluations (student_id);
create index evaluations_problem_id_idx           on public.evaluations (problem_id);
create index line_results_problem_id_idx          on public.line_results (problem_id);
create index line_results_student_id_idx          on public.line_results (student_id);
create index student_progress_student_id_idx      on public.student_progress (student_id);
create index student_progress_problem_id_idx      on public.student_progress (problem_id);
create index hints_session_student_idx            on public.hints (session_id, student_id);
create index hints_student_id_idx                 on public.hints (student_id);
create index hints_problem_id_idx                 on public.hints (problem_id);
create index diagnoses_evaluation_id_idx          on public.diagnoses (evaluation_id);
create index diagnoses_student_id_idx             on public.diagnoses (student_id);
create index diagnoses_misconception_code_idx     on public.diagnoses (misconception_code);
create index student_misconceptions_code_idx      on public.student_misconceptions (misconception_code);
create index recommendations_session_id_idx       on public.recommendations (session_id, created_at desc);
create index recommendations_chosen_topic_id_idx  on public.recommendations (chosen_topic_id);

-- ---------------------------------------------------------------------------
-- Seguridad: RLS sin políticas en todo + permisos explícitos a service_role
-- ---------------------------------------------------------------------------

alter table public.topics                 enable row level security;
alter table public.misconceptions         enable row level security;
alter table public.problems               enable row level security;
alter table public.classes                enable row level security;
alter table public.sessions               enable row level security;
alter table public.session_problems       enable row level security;
alter table public.students               enable row level security;
alter table public.evaluations            enable row level security;
alter table public.evaluation_cache       enable row level security;
alter table public.line_results           enable row level security;
alter table public.student_progress       enable row level security;
alter table public.hints                  enable row level security;
alter table public.diagnoses              enable row level security;
alter table public.student_misconceptions enable row level security;
alter table public.recommendations        enable row level security;

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
