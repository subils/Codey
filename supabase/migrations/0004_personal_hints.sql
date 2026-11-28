-- Codey · el profe también puede mandar una pista a UN alumno (mensaje personal).
-- Aplicada por subils el 28/11/2026.
--
-- class_hints.student_id: null = toda la clase (como hasta ahora); con valor,
-- solo ese alumno la ve. El alumno se borra en cascada con su clase.

alter table public.class_hints
  add column student_id uuid references public.students (id) on delete cascade;

create index class_hints_student_idx on public.class_hints (student_id) where student_id is not null;
