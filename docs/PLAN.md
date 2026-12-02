# Plan de Codey (definitivo)

> Versión del 28/11/2026. Sustituye al prompt inicial de setup: si algo de ese
> prompt contradice este documento, manda este documento. Cualquier cambio de
> alcance se decide en equipo y se refleja aquí en el mismo commit.

## La idea en una frase

Clase tipo Kahoot, sin logins: **el profe elige el tema, la IA elige problemas
de un banco preparado, los alumnos los resuelven con bloques o explicando
código, y se forma en vivo un mapa de calor de la clase. La IA recomienda; el
profe decide qué se da en la próxima clase.**

## Flujo (7 pasos)

| # | Quién | Qué pasa |
| --- | --- | --- |
| 1 | Profe | En el dashboard elige el tema de la sesión: **Variables**, **Condicionales** o **Bucles**. |
| 2 | IA | Elige del **banco preparado** los problemas de ese tema, teniendo en cuenta los errores que la clase ya tuvo (memoria). Explica por qué eligió cada uno. |
| 3 | Alumno | Entra con código de clase y nombre y resuelve: **A) construir con bloques** (enunciado en lenguaje natural → monta la solución con bloques tipo Scratch y ve el Python a la vez) o **B) explicar código** (lee un algoritmo y explica cada línea con sus palabras). |
| 4 | IA | Evalúa cada línea frente a la solución del banco y **actualiza el mapa de calor** en la base de datos. Si el alumno coloca **X bloques incorrectos seguidos** (X = 3), le da una pista. Nunca la solución. |
| 5 | Profe | Ve el mapa de calor en vivo (polling cada 3 s): qué líneas falla más la clase. Rojo = fallos, verde = aciertos, intensidad = frecuencia. |
| 6 | IA | A petición del profe, **recomienda qué ejercicios poner** y qué tema reforzar, según el mapa de calor y la memoria de los alumnos, con el porqué de cada propuesta. |
| 7 | Profe | **Decide** el tema de la próxima clase (puede ignorar a la IA). Vuelta al paso 1. |

## Decisiones cerradas

| Tema | Decisión |
| --- | --- |
| Temas | Variables, Condicionales, Bucles (Python). |
| Origen de los problemas | Banco preparado por nosotros (seed). La IA **elige**, no inventa problemas. |
| Tipos de ejercicio | `blocks` (construir con bloques, Blockly) y `explain` (explicar cada línea). |
| Corrección de bloques | **Paleta libre + IA**: el alumno tiene todos los bloques del tema y la IA juzga si su programa equivale a la solución, línea a línea. |
| Variable names | **Fixed by the problem**, not by the student: each `blocks` problem defines its variables and the Blockly palette ships them already created. Every student generates the same names, so grading (exact shortcut, hash cache and heatmap) never depends on how each student names variables. |
| Corrección de explicaciones | La IA puntúa cada línea: `correct` / `partial` / `wrong`. |
| Pistas | Solo cuando hay **X = 3 bloques incorrectos seguidos** (racha dinámica). Las genera la IA, sin revelar la solución. |
| Memoria por alumno | Sí, ligera. El alumno se reconoce por clase + nombre entre sesiones. Sus errores se usan en pistas, en la elección de problemas y en las recomendaciones. |
| Apuntes del profe / RAG | **Fuera.** Sin pgvector ni embeddings. |
| Logins | Ninguno. Alumno: código de clase + nombre → cookie httpOnly. Profe: crea una clase sin PIN y recibe su llave de profesor (código + llave para volver; solo ve sus clases). `TEACHER_PIN` = administrador, todas las clases. Cookie httpOnly. |
| Decisión final | Siempre del profe. La IA propone con razones; nunca decide. |

### Reglas pedagógicas (no negociables)

- El alumno **nunca escribe código desde cero**: monta bloques (que generan el
  Python) o explica código ya escrito.
- **Nunca se muestra la solución** al alumno. Las pistas se comprueban antes de
  enviarse: si contienen una línea de la solución, se descartan.
- **Nunca se ejecuta el código del alumno.**
- La IA da al profe **una lectura de su clase y opciones con su porqué**, no
  una decisión tomada.

## Cómo se evalúa un programa de bloques

1. El cliente genera el Python con el generador de Blockly. Cada línea lleva el
   id del bloque que la produce.
   - **The generator is customized** so its output has the same style as the
     bank solutions: no automatic `variable = None` declarations at the top,
     the increment block generates `total += i` (not
     `total = (total if isinstance(total, Number) else 0) + i` nor
     `from numbers import Number`) and indentation is 4 spaces.
     `total += i` and `total = total + i` count as the same line
     (`lib/ai/normalize.ts`).
   - Otherwise a correct program never matches the solution: the
     deterministic shortcut and the cache never fire and every answer goes to
     the AI (more latency and more risk of a wrong call on the heatmap).
2. Se envía a `POST /api/evaluations` con *debounce* (≈1,2 s tras el último
   cambio). El cliente descarta respuestas que lleguen tarde.
3. **Atajo determinista:** si el código normalizado coincide con la solución, o
   con un resultado ya evaluado del mismo problema (caché por hash), no se
   llama a la IA. Así respuestas iguales de alumnos distintos reciben la misma
   nota y el mapa de calor es coherente.
4. Si no, la IA (Structured Outputs) devuelve:
   - por cada **línea de la solución**: `correct` | `wrong` | `missing`;
   - por cada **bloque del alumno**: `ok` | `incorrect` | `unnecessary`;
   - `solved: boolean`, malentendido más probable del catálogo, confianza y
     razonamiento (solo para el profe).
5. **Racha:** se cuentan los bloques añadidos seguidos que la IA marca como
   `incorrect`. Un bloque `ok` reinicia la cuenta. Al llegar a 3 → la IA genera
   una pista (con el historial de errores del alumno) y la racha vuelve a 0.
6. Se actualizan `line_results` (mapa de calor), el diagnóstico y la memoria
   del alumno.

## Fases

Cada fase termina con `npm run build` sin errores ni warnings, la
documentación al día y un commit. **Al final de cada fase se para y el equipo
revisa** (capturas para el criterio 5).

### Fase 1 · Base y deploy ✅ (falta Supabase)

Hecho: Next.js 16, helpers (`getSupabase`, `generateStructured`, `ok/fail`),
`GET /api/health`, repo en GitHub, proyecto Vercel conectado con
`OPENAI_API_KEY`, `OPENAI_MODEL=gpt-5.5` y `TEACHER_PIN`.

**Pendiente:** proyecto de Supabase (el límite gratuito de la cuenta `subils` está lleno). Cuando exista: claves en `.env.local` y en Vercel, y
`/api/health` en verde en local y en producción.

### Fase 2 · Base de datos y banco de problemas

`supabase/migrations/0001_init.sql` (RLS activado en todas las tablas, sin
políticas; índices en todas las FK):

- `topics`: `id text pk` (`variables` | `conditionals` | `loops`), `name`,
  `position`.
- `misconceptions`: `code text pk`, `topic_id fk`, `concept`, `description`.
  Catálogo de malentendidos de los 3 temas (unos 6 por tema).
- `problems` (el banco): `id`, `topic_id fk`, `type` (`blocks` | `explain`),
  `title`, `statement` (lenguaje natural), `difficulty int`,
  `target_misconceptions text[]`, `position`.
  - `blocks`: `solution_lines jsonb` (líneas de la solución en Python, la
    referencia del mapa de calor).
  - `explain`: `code_lines jsonb` (el algoritmo que se enseña) y
    `reference_explanations jsonb` (explicación correcta por línea).
  - **`solution_lines` y `reference_explanations` nunca se envían al
    alumno.**
- `classes`: `id`, `name`, `join_code text unique` (6 caracteres), `created_at`.
- `sessions`: `id`, `class_id fk`, `topic_id fk`, `status` (`active` |
  `closed`), `created_at`.
- `session_problems`: `session_id fk`, `problem_id fk`, `position`, `reason`
  (por qué lo eligió la IA). PK compuesta.
- `students`: `id`, `class_id fk`, `name`, `is_simulated bool`, `created_at`.
  Único por `(class_id, lower(name))`: así se reconoce al alumno entre
  sesiones.
- `evaluations`: `id`, `session_id fk`, `student_id fk`, `problem_id fk`,
  `answer jsonb` (Python + ids de bloque, o explicaciones), `result jsonb`
  (salida de la IA), `solved bool`, `source` (`ai` | `exact` | `cache`),
  `created_at`.
- `evaluation_cache`: `problem_id`, `code_hash`, `result jsonb`. PK compuesta.
- `line_results` (**el mapa de calor**): `session_id`, `problem_id`,
  `student_id`, `line_index`, `status` (`correct` | `wrong` | `missing` |
  `partial`), `updated_at`. PK `(session_id, problem_id, student_id,
  line_index)`; se sobrescribe con el último estado de cada alumno.
- `student_progress`: `session_id`, `student_id`, `problem_id`,
  `wrong_streak int`, `hints_shown int`, `solved bool`, `updated_at`. PK
  compuesta.
- `hints`: `id`, `student_id fk`, `problem_id fk`, `session_id fk`, `text`,
  `created_at`.
- `diagnoses`: `id`, `evaluation_id fk`, `student_id fk`,
  `misconception_code fk`, `confidence real`, `reasoning`, `created_at`.
- `student_misconceptions` (**memoria del alumno**): `student_id`,
  `misconception_code`, `confidence real`, `evidence_count int`, `resolved
  bool`, `updated_at`. PK compuesta.
- `recommendations`: `id`, `session_id fk`, `payload jsonb` (ejercicios
  recomendados y temas a reforzar, con razones), `chosen_topic_id null`,
  `created_at`.

`supabase/seed.sql`:

- Los 3 temas y el catálogo de malentendidos, con descripciones en castellano.
- **Banco:** por tema, 4 problemas `blocks` y 2 `explain` (18 en total),
  revisados a mano por el equipo.
- Clase demo `DEMO01` con **25 alumnos simulados** (`is_simulated = true`):
  - una sesión cerrada de *Variables* (para que exista memoria previa);
  - una sesión activa de *Bucles* con evaluaciones, `line_results` y
    diagnósticos con patrones claros: unos 12 fallan el final de `range`,
    unos 6 reinician el acumulador dentro del bucle y algunos lo aciertan todo.

Aceptación: la migración y el seed corren limpios en el SQL Editor y
`/api/health` devuelve `schema: "ok"`.

### Fase 3 · API

Todo con Zod y `ok()` / `fail()`. Rutas con IA: `export const maxDuration =
60`.

**Profe** (cookie de profe o 401):

- `POST /api/teacher/login` `{ pin }` (administrador: todas las clases).
- `POST /api/teacher/class-login` `{ joinCode, key }` → abre esa clase.
- `POST /api/classes` `{ name }` → `join_code` + llave de profesor. **Sin
  cookie** (cualquiera crea una clase; límite por cliente).
- Toda ruta de una clase o sesión: solo si es de ese profe (404 si no).
- `GET /api/topics`.
- `POST /api/sessions` `{ classId, topicId }` → crea la sesión y la **IA elige
  de 3 a 5 problemas** del banco de ese tema según la memoria de la clase. Se
  validan los ids devueltos (que existan y sean del tema) y se guarda la razón
  de cada uno.
- `GET /api/sessions/[id]/heatmap` → por problema y línea: alumnos que la
  aciertan, fallan o les falta; alumnos atascados (racha alta o muchas pistas)
  y alumnos que van sobrados. **Sin IA**, solo consultas: se llama cada 3 s.
- `POST /api/sessions/[id]/recommendations` → la IA recomienda ejercicios del
  banco y temas a reforzar, con razones, a partir del mapa de calor y la
  memoria de los alumnos.
- `PATCH /api/recommendations/[id]` `{ chosenTopicId }` → decisión del profe.
- `POST /api/sessions/[id]/close`.

**Alumno** (cookie de alumno o 401):

- `POST /api/join` `{ joinCode, name }` → crea o recupera al alumno (mismo
  nombre en la misma clase = mismo alumno) y pone la cookie.
- `GET /api/student/session` → la sesión activa de su clase y sus problemas
  **sin `solution_lines` ni `reference_explanations`**.
- `POST /api/evaluations` `{ problemId, kind: "blocks", code, lines: [{ text,
  blockId }], addedBlockId }` → evaluación descrita arriba. Devuelve el estado
  de cada bloque, `solved`, la racha y, si toca, la pista.
- `POST /api/explanations` `{ problemId, explanations: string[] }` → la IA
  puntúa cada línea y da feedback por línea **sin dar la explicación
  correcta**. Actualiza `line_results`, el diagnóstico y la memoria.

Aceptación: con el seed cargado, `GET /api/sessions/[id]/heatmap` muestra los
patrones de los 25 simulados. Ningún endpoint de alumno devuelve la solución
(test con `grep` sobre las respuestas).

### Fase 4 · Pantallas (esqueleto funcional)

- `/`: "Soy alumno" (código + nombre) o "Soy profe" (crear clase, volver con
  código + llave, o PIN de administrador).
- `/student`:
  - `blocks`: enunciado arriba, **Blockly** con la paleta del tema (bloques en
    castellano) y el **Python generado en vivo** al lado. Cada bloque se marca
    según la evaluación y la pista aparece cuando toca.
  - `explain`: el código línea a línea con un campo por línea y feedback por
    línea.
- `/teacher`:
  - elegir clase y tema, ver los problemas elegidos por la IA y su porqué;
  - el **mapa de calor** en vivo (polling 3 s) sobre las líneas de cada
    solución, con alumnos atascados y sobrados;
  - botón "Pedir recomendación" → opciones con razones → el profe elige el
    tema de la próxima clase.

Blockly se carga solo en la pantalla del ejercicio
(`dynamic(..., { ssr: false })`).

Aceptación: un alumno nuevo entra con `DEMO01`, coloca 3 bloques incorrectos
seguidos, recibe una pista (no la solución) y su fallo aparece en el mapa de
calor del profe en menos de 5 s.

### Fase 5 · Diseño, demo y presentación

- Identidad visual y repaso de UX con alguien de fuera del equipo (criterio 2).
- Guion de demo de 3 minutos: profe elige tema → 2 o 3 alumnos en móviles →
  mapa de calor que cambia → recomendación → el profe decide.
- Explicar en la presentación cómo cada decisión **enseña en vez de resolver**
  (para alumno y para profe).
- README final, capturas del proceso con agentes y comprobación de que ninguna
  clave aparece en `.next/static`.

## Reparto sugerido en JetBrains Air (criterio 5)

El jurado da puntos extra por flujos multiagente revisados por humanos:

- Fase 2: un agente redacta el banco de problemas y otro lo revisa contra el
  catálogo de malentendidos; el equipo valida cada problema.
- Fases 3 y 4 en paralelo: un agente en la API del profe, otro en la
  evaluación del alumno y otro en la pantalla de Blockly, cada uno en su rama.
- Para piezas delicadas (prompt de evaluación, guarda anti-solución), pedir la
  misma tarea a dos agentes y comparar resultados.
- Guardar capturas de cada revisión y de lo que se rechazó.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Latencia de la IA en cada bloque (~2 s) | Debounce, atajo determinista, caché por hash, descartar respuestas tardías. |
| La IA se equivoca al juzgar equivalencias | Solución de referencia por líneas en el prompt, salida estructurada, caché coherente y el profe ve el razonamiento. |
| La pista revela la solución | Guarda determinista: si contiene una línea de la solución, se descarta y se regenera una vez; si vuelve a fallar, no se da pista. Nada inventado. |
| 25 alumnos a la vez | Polling ligero sin IA para el profe; la IA solo en evaluaciones y pistas. |
| Sin Supabase todavía | Bloquea la fase 2: resolverlo primero. |
