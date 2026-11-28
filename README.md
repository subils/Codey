# Codey · Práctica de programación con el profe en el bucle

HackEPS 2026 (Lleida), reto "No code / Low code" de JetBrains.

Clase tipo Kahoot, sin logins: **el profe elige el tema (Variables,
Condicionales o Bucles), la IA elige problemas de un banco preparado, los
alumnos los resuelven construyendo con bloques tipo Scratch (ven el Python a la
vez) o explicando código línea a línea, y se forma en vivo un mapa de calor de
la clase.** Si un alumno coloca 3 bloques incorrectos seguidos, la IA le da una
pista, nunca la solución. La IA recomienda qué reforzar; **el profe decide** el
tema de la próxima clase.

El plan completo, con las decisiones y las fases, está en
[`docs/PLAN.md`](docs/PLAN.md). Quién hace qué y en qué orden:
[`docs/ROADMAP.md`](docs/ROADMAP.md).

## Estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| 1 | Proyecto base, helpers, `/api/health`, deploy | ✅ hecho · Supabase `codey` (eu-west-1) con la migración aplicada · `/api/health` en verde en local y producción |
| 2 | Base de datos + banco de problemas (seed) | ✅ hecho · migración y seed aplicados en Supabase (`DEMO01`, 25 alumnos simulados) |
| 3 | API | pendiente |
| 4 | Pantallas: Blockly, explicar código, dashboard con mapa de calor | en curso · `/student` hecha (entrar, esperar, sesión, bloques y explicar); evaluación y explicaciones con fixtures hasta que lleguen sus rutas · `/teacher` pendiente |
| 5 | Diseño, demo y presentación | pendiente |

## Setup en 5 pasos

1. **Clonar e instalar:** `git clone https://github.com/subils/codey && cd codey && npm install`
   (Node 20+).
2. **Supabase:** crea un proyecto en <https://supabase.com>. En *Project
   Settings → API* copia la URL y la clave `service_role` (o la nueva clave
   secreta `sb_secret_…`). Ejecuta `supabase/migrations/0001_init.sql` en el
   SQL Editor y después `supabase/seed.sql`.
3. **Variables:** `cp .env.example .env.local` y rellena los valores (ver tabla).
   `.env.local` está en `.gitignore`: nunca se sube.
4. **Arrancar:** `npm run dev` y abre <http://localhost:3000/api/health>. Debe
   responder `{"success":true,"data":{"db":"ok",...},"error":null}`.
5. **Deploy:** importa el repo en Vercel, añade las mismas variables en
   *Settings → Environment Variables* y cada push a `main` despliega solo.

## Variables de entorno

| Variable | Para qué | Dónde se usa |
| --- | --- | --- |
| `SUPABASE_URL` | URL del proyecto Supabase | `lib/supabase/server.ts` |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servidor (salta RLS). **Secreta** | `lib/supabase/server.ts` |
| `OPENAI_API_KEY` | IA del producto. **Secreta, solo producto** | `lib/openai.ts` |
| `OPENAI_MODEL` | Modelo de chat para Structured Outputs. Usamos `gpt-5.5` (≈2 s por diagnóstico con `reasoning_effort: "low"`) | `lib/openai.ts` |
| `TEACHER_PIN` | PIN de acceso del profesor | `POST /api/teacher/login` |
| `SESSION_SECRET` | Firma las cookies de sesión (HMAC). **Secreta**, aleatoria | `lib/session.ts` |

Ninguna lleva `NEXT_PUBLIC_`: ninguna llega al navegador.

## Arquitectura

- **Next.js 16** (App Router, TypeScript estricto, Tailwind CSS 4), sin `src/`.
  `cacheComponents` desactivado: sin trucos de caché.
- **API = Route Handlers** en `app/api/**`. Respuesta siempre
  `{ success, data, error }` (`lib/api-response.ts`), entrada validada con Zod.
- **Supabase solo como Postgres.** Acceso solo desde
  el servidor con la service role (`lib/supabase/server.ts`, `server-only`).
  RLS activado sin políticas: la `anon key` no lee nada. Sin Supabase Auth.
- **Sesiones sin login complejo:** cookie httpOnly con el id del alumno (código
  de clase + nombre) o del profesor (PIN).
- **IA:** SDK `openai` con Structured Outputs (`zodResponseFormat`) vía
  `generateStructured()` en `lib/openai.ts`. La IA elige problemas del banco,
  evalúa bloques y explicaciones línea a línea, da pistas y recomienda. Sin RAG
  ni embeddings.
- **Bloques:** Blockly 12 (`blockly`) con bloques propios y generador de
  Python con el estilo del banco (`lib/student/blockly.ts`). Se carga solo en
  la hoja de bloques, con `next/dynamic` y `ssr: false`.
- **Panel en vivo:** polling cada 3 s a la API (sin Supabase Realtime).
- **El código del alumno nunca se ejecuta:** lo evalúa la IA frente a la
  solución del banco, con atajo determinista y caché por hash.
- **Deploy:** proyecto Vercel `codey` conectado a GitHub (`subils/codey`), deploy automático en push a `main`. Variables ya cargadas: `OPENAI_API_KEY` (sensitive), `OPENAI_MODEL`, `TEACHER_PIN`.

## Estructura

```
app/
  api/health/route.ts   GET /api/health → comprueba la conexión con Supabase
  api/join              POST /api/join (alumno)
  api/student/session   GET /api/student/session (alumno)
  api/teacher/login     POST /api/teacher/login (profe)
  student/page.tsx      /student: entrar, esperar y la ficha de la sesión (alumno)
  layout.tsx, page.tsx
  icon.svg, apple-icon.png  favicon e icono de Apple (isotipo)
components/student/     pantalla del alumno: ficha, hoja de bloques, panel de Python, hoja de explicar, personajes e iconos
lib/student/
  api.ts                llamadas del alumno a la API (fetch no-store, errores tipados, fixtures solo en desarrollo)
  blockly.ts            bloques de Codey, tema de colores, caja de herramientas y generador de Python (solo navegador)
  preview.ts            vista previa de desarrollo con fixtures (/student?preview=…)
public/blockly-media/   sprites de Blockly copiados de node_modules (sin peticiones externas)
lib/
  ai/normalize.ts       normaliza programas Python: atajo exacto y hash de la caché
  ai/guard.ts           guarda antisolución: descarta pistas con una línea de la solución
  ai/blocks-evaluation.ts  evaluación de bloques sin I/O: esquema, prompt, validación y vista del alumno
  ai/evaluate-blocks.ts evaluateBlocks(): atajo exacto o IA (con un reintento)
  ai/hint.ts            pistas sin I/O: esquema, prompt y comprobación (guarda, longitud, bloque)
  ai/generate-hint.ts   generateHint(): pista en inglés; si se filtra la solución, se regenera una vez o no hay pista
  bank/schema.ts        formato del banco de problemas (Zod)
  api-response.ts       ok() / fail() y tipo ApiResponse<T>
  session.ts            cookies firmadas de alumno y profe (requireTeacher, getStudentId)
  route-errors.ts       routeError(), readJson(), firstIssue() para las rutas
  env.ts                requireEnv(): lectura perezosa de variables de servidor
  openai.ts             cliente OpenAI + generateStructured(schema, system, user)
  supabase/server.ts    getSupabase(): cliente service role (solo servidor)
scripts/check-bank.ts   npm run bank:check → valida supabase/bank/*.json
scripts/build-seed.ts   npm run seed:build → genera supabase/seed.sql
supabase/
  migrations/0001_init.sql  esquema completo (15 tablas, RLS en todas)
  seed.sql              generado: catálogo + clase demo DEMO01
  bank/<tema>.json      banco de problemas por tema (_example.json = formato)
PRODUCT.md              quién usa Codey y para qué (contexto de diseño)
DESIGN.md               línea de diseño: tokens, tipografía, componentes, reglas
design/inspo/           las 8 referencias visuales (la app debe serles fiel)
public/brand/           isotipo oficial (negro y blanco, SVG)
docs/PLAN.md            plan definitivo: flujo, decisiones, esquema, API y fases
docs/ROADMAP.md         reparto del equipo, tareas por fase y qué recortar
AGENTS.md               reglas para agentes de código (leer antes de tocar nada)
```

## Diseño

La línea visual está en [`DESIGN.md`](DESIGN.md) y sale de las referencias de
`design/inspo/`: la landing copia su composición casi al 100 % y el dashboard
sigue `08-dashboard-app`. Los tokens ya están en `app/globals.css` y se usan
con Tailwind (`bg-ground`, `text-ink-soft`, `bg-topic-loops`, `rounded-card`,
`font-mono`, `shadow-soft`…). Tipografía: **Figtree** en toda la página y
JetBrains Mono solo para el código. El logo es el isotipo oficial de bloques
apilados: los archivos están en `public/brand/`, los componentes en
`components/brand/codey-mark.tsx` y el favicon en `app/icon.svg` y
`app/apple-icon.png`.

### Landing

Todo lo que se ve en la página está en **inglés**. `/` es el hero de
`design/inspo/06` (de momento, solo el hero) en una tarjeta redondeada con margen
blanco, y la navbar es una réplica de catalis-temlis.webflow.io: muesca blanca
fija con esquinas invertidas, entrada escalonada, botón con texto que rueda y
menú hamburguesa por debajo de 992px. El fondo `public/landing/hero-landscape.jpg`
(1536×1024) es el paisaje del diseño original "Havens Hero Page" (Edogbo
Joshua, Behance, proyecto 241923673): la foto limpia no está publicada en
ningún sitio, así que se reconstruyó desde la exportación de 1440px y el
equipo la mejoró después con IA. Uso interno del hackathon, con permiso de la
organización para usar recursos de terceros. Los enlaces "How it works" y
"Contact" y la ruta `/teacher` todavía no existen (fase 4).

### Pantalla del alumno (`/student`)

Pensada para el portátil del alumno; en el móvil solo se entra, se espera y se
ve la lista de problemas. Todo en inglés, Figtree para la interfaz y JetBrains
Mono solo para el Python. La dirección elegida (la ficha por páginas) está en
`.impeccable/surfaces/app-student.md`.

- **Entrar:** código de clase de 6 caracteres y nombre (`POST /api/join`).
  Errores en el campo que toca: código inexistente (404), nombre ocupado
  (409) y validación (400). Si el nombre ya existía, "Welcome back".
- **Esperar:** si no hay sesión activa (`session: null`), un personaje que
  respira y un aviso que se actualiza solo (consulta cada 3 s).
- **La ficha:** la sesión es una columna que avanza por páginas
  (`scroll-snap`): una portada con el tema y la lista de problemas, y una hoja
  por problema. A la izquierda, una barra con una pestaña por hoja (tipo y
  resuelto); arriba, tema, clase y cuántos van resueltos. Si el alumno ya
  había empezado, se abre en el primer problema pendiente.
- **Bloques:** enunciado y variables arriba; Blockly con la paleta del tema
  (variables, bucles, lógica, números y salida) y el Python en vivo al lado.
  Los bloques se rotulan como el Python que generan (`total += i`,
  `for i in range(1, n):`) y las variables del problema vienen fijadas, sin
  crear ni renombrar. Tras cada cambio (1,2 s de espera) se evalúa: cada bloque
  y su línea se marcan bien, mal ("Not right yet") o sobrante ("Not needed");
  las respuestas que llegan tarde se descartan. La pista aparece cuando la API
  la devuelve (3 bloques mal seguidos). Los bloques se guardan en el
  `localStorage` del portátil, por alumno y problema.
- **Explicar:** el código línea a línea con un campo por línea y, tras
  "Check my explanations", una nota por línea (Right, Almost, Not yet). Los
  borradores también se guardan en el portátil.
- **Estados:** cargando, error al cargar, evaluando, pista, resuelto (y
  "Solved earlier" si se resolvió en otro portátil) y sin conexión (aviso
  abajo; lo pendiente se evalúa al volver la conexión).

Mientras `POST /api/evaluations` y `POST /api/explanations` no estén en
`main`, en desarrollo la pantalla usa `evaluationFixture` y
`explanationFixture` (marcados "Sample feedback"); en producción muestra que
esa parte aún no está lista. Cuando lleguen las rutas no hay que cambiar nada:
los tipos ya son los de `lib/contracts.ts`. Para maquetar sin base de datos:
`/student?preview=join|waiting|session|solved` (solo con `next dev`).

## Banco de problemas

Un fichero por tema en `supabase/bank/`: `variables.json`,
`conditionals.json` y `loops.json`. El formato está en `lib/bank/schema.ts`,
y en `supabase/bank/_example.json` hay un ejemplo (los ficheros que empiezan
por `_` se ignoran).

Convenciones del banco:

- Todo lo que llega a la página va en inglés: títulos, enunciados, textos de
  los `print`, nombres de variables y descripciones de los malentendidos.
- Los datos de entrada van en el enunciado ("Given n = 5…") y en las primeras
  líneas de la solución (`n = 5`), con valores inventados entre 1 y 10. Sin
  `input()`. Los nombres de variables los fija la solución (la paleta de
  Blockly los trae ya creados).
- Estilo: `total = total + i`, nunca `+=`. Solo variables, `if`/`else` y
  bucles `for`/`while`; de 3 a 6 líneas por problema.
- Cada problema sale de un ejercicio real y lo cita en el campo opcional
  `source` (`{ name, url }`), que solo ve el profe.

Antes de cada commit:

```
npm run bank:check
```

Comprueba ids únicas con el prefijo del tema, sangría de 4 espacios, que cada
explicación corresponda a una línea de código y que los malentendidos citados
existan en el catálogo del tema. Avisa si no hay 4 problemas de bloques, 2 de
explicar y unos 6 malentendidos por tema.

## Contratos de la API

`lib/contracts.ts` es la **única fuente de verdad** de la fase 3: para cada
endpoint tiene el esquema Zod de entrada (las rutas validan con `safeParse`) y
el tipo de su `data` (dentro de `{ success, data, error }`). El front y el back
importan de ahí, así que un cambio de formato rompe el build en ambos lados en
vez de fallar en la demo. Lo que incluye:

- **Rutas:** las rutas en un solo sitio (`API.heatmap(id)`, `API.join`…).
- **Constantes:** `HINT_STREAK_THRESHOLD = 3` y `DASHBOARD_POLL_MS = 3000`.
- **Esquemas de salida de la IA:** `RecommendationPayload`,
  `ProblemPickOutput` y `ExplanationOutput`, para usarlos con
  `generateStructured()`.
- **`deriveVariables(solutionLines)`:** las variables que fija cada problema de
  bloques, que es lo único de la solución que puede ver el alumno.
- **Seguridad:** los tipos del alumno no tienen ningún campo de solución,
  razonamiento ni malentendido.
- **Uso en el navegador:** el archivo se puede importar desde el cliente
  (solo usa zod e importaciones de tipos).

`lib/contracts.fixtures.ts` tiene respuestas de ejemplo tipadas, con la forma
del seed `DEMO01`, para maquetar antes de que existan las rutas (también
`explanationFixture`, la respuesta de `POST /api/explanations`). Son **solo
para desarrollo**: sus textos dicen "(sample)" y nunca se muestran en
producción como datos o IA reales.

Una ruta añadida respecto a `docs/PLAN.md`: `GET /api/classes` (lista de
clases con su sesión activa). La pantalla del profe la necesita para elegir
clase y reabrir una sesión en curso, como la de `DEMO01`.

## Sesiones sin login

`lib/session.ts` gestiona dos cookies httpOnly firmadas con HMAC-SHA256
(`SESSION_SECRET`), que no se pueden falsificar ni editar:

- **`codey_student`**: guarda el id del alumno firmado y dura 30 días, para
  que el mismo alumno se reconozca entre sesiones. La pone `POST /api/join`.
- **`codey_teacher`**: marca firmada que dura 12 horas. La pone
  `POST /api/teacher/login` si el PIN coincide con `TEACHER_PIN`.

En las rutas del profe: `const denied = await requireTeacher(); if (denied)
return denied;`. En las del alumno, `getStudentId()` devuelve el id o `null`.
Para los errores inesperados, `routeError()` (en `lib/route-errors.ts`) los
registra en el servidor y devuelve un mensaje sin detalles internos.

### Rutas hechas

| Ruta | Qué hace |
| --- | --- |
| `POST /api/teacher/login` | Valida el PIN en tiempo constante, añade un pequeño retardo si falla y pone la cookie del profe. |
| `POST /api/join` | Busca la clase por código y crea o reconoce al alumno por su nombre, sin distinguir mayúsculas. No deja usar el nombre de un alumno simulado (409). Pone la cookie. |
| `GET /api/student/session` | Devuelve la sesión activa de la clase del alumno, con sus problemas y su progreso. **Nunca devuelve la solución**: de los problemas de bloques, solo los nombres de las variables (`deriveVariables`). |

Probadas contra `DEMO01`:

- sin cookie, 401;
- JSON inválido o datos mal formados, 400;
- código inexistente, 404;
- nombre de un alumno simulado, 409;
- el mismo nombre con otras mayúsculas se reconoce como el mismo alumno;
- una cookie manipulada da 401;
- PIN incorrecto, 401;
- ninguna respuesta de alumno contiene la solución, el razonamiento de la IA
  ni los malentendidos.

## Seed y clase demo

`supabase/seed.sql` lo **genera** `npm run seed:build` a partir del banco
(`supabase/bank/*.json`); no se edita a mano. Si cambia el banco, se regenera
y se vuelve a ejecutar en el SQL Editor. Es re-ejecutable: borra la clase
`DEMO01` (todo lo que cuelga de ella se borra en cascada) y actualiza temas,
malentendidos y problemas.

Contenido de la clase demo **`DEMO01`** (datos sintéticos, todos los alumnos
con `is_simulated = true`):

- 25 alumnos simulados;
- una sesión **cerrada de Variables** de hace 2 días (7 alumnos cambiaron dos
  variables sin auxiliar y luego lo resolvieron), para tener memoria entre
  sesiones;
- una sesión **activa de Bucles** con 4 problemas elegidos y con su razón,
  evaluaciones con el formato de `BlocksEvaluation`, mapa de calor, progreso,
  pistas y diagnósticos:
  - 12 alumnos con `range_end_inclusive`: la línea
    `for i in range(1, n + 1):` aparece en rojo para 12 de 25;
  - 6 alumnos con `accumulator_reset_in_loop`: la línea `total = 0`, en rojo
    para 6;
  - 5 alumnos sin errores, que ya van por el factorial y la explicación;
  - 3 alumnos a medias;
  - 3 alumnos encallados, con 3 fallos seguidos y 2 pistas cada uno.

Los resultados de los ejercicios de explicar usan una forma provisional
(`{ lines: [{ index, rating }] }`) hasta que exista el endpoint de
explicaciones.

## `GET /api/health`

- `200 { db: "ok", schema: "ok" }`: conexión y tablas listas.
- `200 { db: "ok", schema: "pending" }`: conecta, pero aún no se ha ejecutado
  la migración de la fase 2.
- `500 "Falta configuración del servidor."`: falta alguna variable (el nombre
  sale en el log del servidor, no en la respuesta).
- `503`: Supabase no responde o la clave es incorrecta.
