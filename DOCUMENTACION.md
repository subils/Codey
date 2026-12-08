# Codey · Práctica de programación con el profe en el bucle

> Documentación técnica interna del equipo. La portada pública, en inglés, es
> el [`README.md`](README.md).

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

## Entrega

- **App en producción:** <https://codey-alpha.vercel.app>
- **Vídeo de presentación** (4:59) y **post de 90 s**: en la
  [release de GitHub](https://github.com/subils/Codey/releases/latest). Hay
  tres MP4: la presentación sin audio (la que se proyecta mientras hablamos),
  la presentación con audio y el post de 90 s con audio. No están en git
  porque pesan más de 100 MB; en local van en `media/video/` (ignorada).
- **Presentación oral:** [`presentation/presentacion-oral.md`](presentation/presentacion-oral.md)
  (quién habla en cada tramo, ideas clave y preguntas del jurado) y
  [`presentation/hoja-de-tiempos.md`](presentation/hoja-de-tiempos.md)
  (el vídeo plano a plano).
- **Imágenes de Devpost:** [`media/devpost/thumbnail.png`](media/devpost/thumbnail.png)
  y la galería en [`media/devpost/gallery/`](media/devpost/gallery/).

## Estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| 1 | Proyecto base, helpers, `/api/health`, deploy | ✅ hecho · Supabase `codey` (eu-west-1) con la migración aplicada · `/api/health` en verde en local y producción |
| 2 | Base de datos + banco de problemas (seed) | ✅ hecho · migración y seed aplicados en Supabase (`DEMO01`, 25 alumnos simulados) |
| 3 | API | ✅ alumno (join, session, evaluations, explanations) · profe (topics, classes, sessions, heatmap, close, cambio de tema, pistas a la clase, recomendaciones) |
| 4 | Pantallas: Blockly, explicar código, dashboard con mapa de calor | ✅ `/student` (entrar, esperar, ficha con bloques y explicar) · ✅ `/teacher` (login, Students, problema, Topics, Overall performance) |
| 5 | Diseño, demo y presentación | landing ✅ (hero, secciones, entrar a clase desde el hero) · **Codey Wrapped** ✅ (resumen de fin de sesión; fuera de `docs/PLAN.md`, aprobado por el equipo el 28/11/2026) · vídeo, presentación oral e imágenes de Devpost ✅ (ver [Entrega](#entrega)) |

## Setup en 5 pasos

1. **Clonar e instalar:** `git clone https://github.com/subils/codey && cd codey && npm install`
   (Node 20+).
2. **Supabase:** crea un proyecto en <https://supabase.com>. En *Project
   Settings → API* copia la URL y la clave `service_role` (o la nueva clave
   secreta `sb_secret_…`). Ejecuta en orden las migraciones de
   `supabase/migrations/` (`0001_init.sql`, `0002_hardening.sql`,
   `0003_class_hints.sql`, `0004_personal_hints.sql`, `0005_announcements.sql`,
   `0006_session_wrapped.sql`) en el SQL Editor y después `supabase/seed.sql`.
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
| `OPENAI_BASE_URL` | Opcional: proveedor compatible con OpenAI en vez de OpenAI (p. ej. NVIDIA, `https://integrate.api.nvidia.com/v1`). La lee el SDK `openai` directamente | `lib/openai.ts` |
| `OPENAI_REASONING_EFFORT` | Opcional: fuerza el `reasoning_effort` de todas las llamadas. Con NVIDIA Nemotron hace falta `none` (con `low` tarda 10–14 s y salta el timeout de 15 s) | `lib/openai.ts` |
| `TEACHER_PIN` | PIN de acceso del profesor | `POST /api/teacher/login` |
| `SESSION_SECRET` | Firma las cookies de sesión (HMAC). **Secreta**, aleatoria, 32+ caracteres | `lib/session.ts` |
| `SUPABASE_DB_URL` | Opcional, solo local: conexión Postgres para `npm run db:seed` / `db:sql`. **Secreta** | `scripts/db-sql.ts` |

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
  de clase + nombre) o con las clases del profesor (crea su clase sin PIN y
  recibe una llave para volver; el PIN de `TEACHER_PIN` es el administrador).
- **IA:** SDK `openai` con Structured Outputs (`zodResponseFormat`) vía
  `generateStructured()` en `lib/openai.ts`. La IA elige problemas del banco,
  evalúa bloques y explicaciones línea a línea, da pistas y recomienda. Sin RAG
  ni embeddings.
- **Bloques:** Blockly 13 con el motor de `lib/blockly` (bloques, generador
  idéntico al banco, variables cerradas). La pantalla del alumno lo carga solo
  en la hoja de bloques, con `next/dynamic` y `ssr: false`.
- **Panel en vivo:** polling cada 3 s a la API (sin Supabase Realtime). La
  pantalla del alumno consulta cada 3 s mientras espera y cada 10 s en la
  sesión (sesión cerrada, cambio de tema, pistas del profe), y al momento al
  volver a la pestaña: los navegadores frenan los temporizadores de las
  pestañas en segundo plano.
- **Smooth scroll** (Lenis) en todas las páginas: `components/smooth-scroll.tsx`.
- **"Si funciona, está bien":** el programa de bloques se interpreta con
  `lib/blockly/interpret.ts` (un intérprete propio del lenguaje cerrado de los
  bloques, sin Python, sin E/S y con límite de pasos) y se compara con la
  solución usando los valores del enunciado y variantes de ellos
  (`lib/ai/equivalence.ts`). Si imprime lo mismo, está resuelto aunque esté
  escrito de otra forma, sin llamar a la IA. Si no, lo evalúa la IA, que
  recibe lo que imprime cada programa y juzga el comportamiento, no la
  forma.
- **Región:** las funciones corren en Dublín (`dub1`, `vercel.json`), junto a
  Supabase (`eu-west-1`). Con la región por defecto (Washington) cada consulta
  cruzaba el Atlántico.
- **Deploy:** proyecto Vercel `codey` conectado a GitHub (`subils/codey`), deploy automático en push a `main`. Variables cargadas (Production, Preview y Development): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (proyecto Supabase nuevo desde el 02/12/2026, en la cuenta de un compañero: no se cambia su esquema), `OPENAI_API_KEY` (clave de NVIDIA NIM), `OPENAI_BASE_URL`, `OPENAI_MODEL`, `OPENAI_REASONING_EFFORT`, `TEACHER_PIN` y `SESSION_SECRET`. Una variable cambiada solo vale tras un deploy nuevo (`vercel redeploy`).

## Estructura

```
app/
  api/health/route.ts   GET /api/health → comprueba la conexión con Supabase
  api/join              POST /api/join (alumno)
  api/student/session   GET /api/student/session (alumno)
  api/evaluations       POST /api/evaluations (alumno, IA)
  api/explanations      POST /api/explanations (alumno, IA)
  api/teacher/login     POST /api/teacher/login (PIN de administrador: todas las clases)
  api/teacher/class-login  POST /api/teacher/class-login (código de clase + llave de profesor)
  api/topics            GET /api/topics (profe)
  api/classes           GET /api/classes (las clases del profe) y POST (crear clase, sin cookie)
  api/sessions          POST /api/sessions (profe, IA) y, por sesión: close, heatmap, topic (IA),
                        class-hints, class-hints/draft (IA), recommendations (IA),
                        wrapped (IA, una vez) y wrapped/step
  api/recommendations   PATCH /api/recommendations/[id]: la decisión del profe
  teacher/login         /teacher/login: crear clase, volver con código + llave, o PIN de administrador
  teacher/(dashboard)   pantallas del profe: Students, problema, Topics, Overall performance
  teacher/wrapped/[sessionId]  Codey Wrapped del profe: vista previa y presentación a pantalla completa
  student/page.tsx      /student: entrar, esperar y la ficha de la sesión (alumno)
  layout.tsx, page.tsx  layout raíz (fuentes, smooth scroll) y la landing
  icon.svg, apple-icon.png  favicon e icono de Apple (isotipo)
components/
  landing/              landing: navbar, hero, caja para entrar a clase, secciones y footer
  teacher/              pantallas y piezas de la vista del profe (mapa de calor, personajes de estado…)
  student/              pantalla del alumno: ficha, hoja de bloques, panel de Python, hoja de explicar, pistas (hints.tsx), personaje con estados (mood-avatar.tsx)
  wrapped/              Codey Wrapped: las 9 tarjetas (cards.tsx), el escenario (deck.tsx), profe (presenter.tsx), alumno (audience.tsx), foto (photo.ts)
  brand/                isotipo y logo
  smooth-scroll.tsx     Lenis en todas las páginas
public/blockly-media/   sprites de Blockly copiados de node_modules (sin peticiones externas)
lib/
  student/api.ts        llamadas del alumno a la API (fetch no-store, errores tipados, fixtures solo en desarrollo)
  student/blockly-shared.ts  tipos y constantes del motor que necesitan las pantallas sin cargar Blockly
  student/preview.ts    vista previa de desarrollo con fixtures (/student?preview=…)
  ai/normalize.ts       normalizes Python programs: exact shortcut and cache hash
  ai/equivalence.ts     "if it works, it's right": same output as the solution on the given values and variants
  blockly/interpret.ts  interpreter of the closed blocks language (no Python, no I/O, step limit)
  ai/guard.ts           anti-solution guard: rejects hints that reveal the solution
  ai/blocks-evaluation.ts  blocks evaluation without I/O: schema, prompt, validation, student view
  ai/evaluate-blocks.ts evaluateBlocks(): exact shortcut or AI (one retry)
  ai/hint.ts            hints without I/O: schema, prompt and checks (guard, length, block)
  ai/generate-hint.ts   generateHint(): English hint; if it leaks, regenerated once; if it leaks again, no hint
  ai/problem-selection.ts  problem selection without I/O: schema (topic ids only), prompt, validation
  ai/select-problems.ts selectProblems(): the AI picks 3-5 bank problems with a reason (one retry, no fixed fallback)
  ai/recommendation.ts  recommendation without I/O: schema (real codes, ids, topics), prompt (counts only, no names), validation
  ai/recommend.ts      recommend(): reading of the class and options with reasons for the teacher (one retry)
  ai/explanation-evaluation.ts  explain-code evaluation without I/O: schema, prompt, validation, reference guard, student view
  ai/evaluate-explanations.ts   evaluateExplanations(): rates each explained line with feedback (one retry)
  ai/class-hint.ts      class-wide hint draft without I/O: prompt (where the class fails) and anti-solution check
  ai/generate-class-hint.ts  generateClassHintDraft(): one draft for the teacher; if it leaks, regenerated once; then none
  bank/schema.ts        formato del banco de problemas (Zod)
  api-response.ts       ok() / fail() y tipo ApiResponse<T>
  session.ts            cookies firmadas de alumno y profe (requireClassAccess, requireSessionAccess, getStudentId)
  route-errors.ts       routeError(), readJson(), firstIssue() para las rutas
  practice.ts           lógica común de evaluations/explanations (contexto, catálogo, memoria)
  heatmap.ts            buildHeatmapData(): HeatmapData de una sesión (sin IA)
  teacher/sessions.ts   consultas comunes de las sesiones del profe (entrada de selectProblems, SessionSummary, estado de la sesión)
  teacher/topic-switch.ts  reglas puras del cambio de tema sin cerrar la sesión
  blockly/              motor de Blockly: bloques, generador, paleta, estados
  env.ts                requireEnv(): lectura perezosa de variables de servidor
  openai.ts             cliente OpenAI + generateStructured(schema, system, user)
  supabase/server.ts    getSupabase(): cliente service role (solo servidor)
  teacher/*.ts(x)       datos de las pantallas del profe: provider + polling, aggregate.ts (funciones puras y tests)
  wrapped/compute.ts    Codey Wrapped: TODAS las cifras, deterministas y puras (con tests)
  wrapped/copy.ts       Codey Wrapped: prompt, comprobaciones y plantillas de los textos (sin E/S)
  wrapped/generate.ts   generateWrappedCopy(): una sola llamada a la IA; si falla, plantillas marcadas
  wrapped/load.ts, view.ts  lectura de la BD y tarjetas por espectador (nombres ocultos en el servidor)
  avatar.ts             avatarFor(): mismo nombre, mismo personaje (cliente y servidor)
scripts/check-bank.ts   npm run bank:check → valida supabase/bank/*.json
scripts/build-seed.ts   npm run seed:build → genera supabase/seed.sql
scripts/test-blockly.ts npm run test:blockly → prueba el motor de Blockly con el banco
scripts/test-topic-switch.ts  npm run test:topic-switch → prueba lib/teacher/topic-switch.ts
scripts/db-sql.ts       npm run db:seed / db:sql → ejecuta SQL con psql (SUPABASE_DB_URL)
scripts/smoke.ts        npm run smoke → test de humo de la API, alumno y profe (clase SMOKE1)
supabase/
  migrations/0001_init.sql  esquema completo (15 tablas, RLS en todas)
  migrations/0002_hardening.sql  revoca permisos de anon/authenticated (aplicada)
  migrations/0003_class_hints.sql  pistas del profe a toda la clase (aplicada)
  migrations/0004_personal_hints.sql  class_hints.student_id: pista del profe a un alumno (aplicada)
  migrations/0005_announcements.sql  anuncios generales del profe a la clase (aplicada)
  migrations/0006_session_wrapped.sql  Wrapped de la sesión: cierre, paso del profe, ajustes y texto de la IA (aplicada el 28/11/2026)
  seed.sql              generado: catálogo + clase demo DEMO01
  bank/<tema>.json      banco de problemas por tema (_example.json = formato)
LICENSE                 licencia MIT (desde el 08/12/2026)
README.md               portada pública en inglés (qué es, cómo funciona, cómo arrancarlo)
DOCUMENTACION.md        este documento: documentación técnica interna, en castellano
PRODUCT.md              quién usa Codey y para qué (contexto de diseño)
DESIGN.md               línea de diseño: tokens, tipografía, componentes, reglas
design/inspo/           las 8 referencias visuales (la app debe serles fiel)
public/brand/           isotipo oficial (negro y blanco, SVG)
docs/PLAN.md            plan definitivo: flujo, decisiones, esquema, API y fases
docs/ROADMAP.md         reparto del equipo, tareas por fase y qué recortar
AGENTS.md               reglas para agentes de código (leer antes de tocar nada)
.github/workflows/ci.yml  CI: lint, tipos, banco, Blockly y build en cada PR
vercel.json             región de las funciones (dub1, junto a Supabase)
presentation/           presentación oral y hoja de tiempos del vídeo
media/icon.png, hero.webp  icono y portada del README (isotipo sobre `ground`; thumbnail recortado)
media/devpost/          thumbnail y galería de Devpost
media/video/            MP4 de la presentación (solo local, ignorada; están en la release)
```

## Antes de la demo (checklist técnica)

1. `npm run db:seed`: deja `DEMO01` como recién cargada (25 alumnos
   simulados, sesión de Bucles activa), vacía `SMOKE1`, `TEAMUP` y la caché.
   Hazlo **poco antes** de la demo: los tiempos del seed son relativos al
   momento en que se carga, y el Wrapped los usa (duración, Last-Second Hero).
2. `SMOKE_BASE_URL=https://codey-alpha.vercel.app SMOKE_TEACHER_PIN=… npm run smoke`:
   32 comprobaciones de punta a punta contra producción (17 del alumno y 15
   del profe, 5 de ellas de las llaves de clase). Tienen que salir todas en
   verde.
3. `https://codey-alpha.vercel.app/api/health` → `db: "ok", schema: "ok"`.
4. Los alumnos entran con el código **`DEMO01`** y un nombre que no sea el de
   un alumno simulado (si lo es, la app pide añadir la inicial del apellido).
5. El profe entra con el PIN de `TEACHER_PIN` (administrador: ve `DEMO01`).
   Pásalo por un canal privado. Un profe cualquiera no lo necesita: crea su
   propia clase en `/teacher/login` → "New class".
6. Si la IA va lenta o falla, las respuestas exactas y repetidas siguen
   funcionando sin IA (atajo exacto y caché). Los límites: 40 evaluaciones
   por alumno y minuto y 4.000 respuestas con IA al día.

## Prueba en vivo con personas (`TEAMUP`)

Para jugar una sesión real (uno hace de profe y el resto de alumnos) está la
clase **`TEAMUP`** ("Team playtest"): sin alumnos y **sin sesión**, para
probar el flujo entero desde cero.

1. El profe entra en `/teacher/login` con el PIN y elige **Team playtest ·
   TEAMUP** en el desplegable de clase (el panel recuerda la elección en ese
   navegador). En Students ve la sala de espera llenarse.
2. Los alumnos abren la landing, pulsan "Join a class", escriben `TEAMUP` y su
   nombre, y se quedan en la pantalla de espera.
3. El profe va a Topics → un tema → "Select topic": la IA elige los problemas
   y los alumnos pasan solos a la ficha (consulta cada 3 s, y al momento al
   volver a la pestaña).

Cada alumno necesita su propio navegador: la cookie de alumno es una por
navegador. Dos personas con el mismo nombre en la misma clase son el mismo
alumno. Para repetir: "Close session" y abrir otra (los alumnos que vuelvan
con el mismo nombre conservan su memoria) o `npm run db:seed` para vaciar la
clase. `DEMO01` sigue siendo la clase llena para enseñar o grabar.

## Integración continua

`.github/workflows/ci.yml` se ejecuta en cada PR y en cada push a `main`:
lint, tipos, `bank:check`, `test:blockly`, `npm test` (lecturas del mapa de
calor del profe), `test:topic-switch` y `build`, sin secretos. Antes de
pedir la revisión de una PR, que esté en verde.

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

Todo lo que se ve en la página está en **inglés**. Debajo del hero hay cuatro
secciones (`components/landing/`, detalle en `DESIGN.md` → *Landing
sections*):

1. **How it works** (`#how-it-works`, ref. `03`): tres tarjetas pastel con
   pantallas reales de Codey asomando por abajo.
2. **Topics** (ref. `02`): cabecera en dos columnas (titular a la izquierda,
   descripción a la derecha) y un carril de tarjetas pintadas con un glifo por
   tema.
3. **The teacher decides**: escenario oscuro e interactivo. A la izquierda, la
   clase de ejemplo como plano de 25 personajes; a la derecha, la ventana del
   profe con el mapa de calor por línea y la recomendación de la IA. Al elegir
   una línea, los alumnos que la fallaron se destacan; al decidir la próxima
   clase, la clase reacciona. Datos etiquetados como "Sample class".
4. **Footer** (`#contact`, ref. `05`): ilustración propia con los colores
   literales de la referencia.

Los estilos de estas secciones están en `components/landing/landing-sections.css`
con prefijo `ls-`. **Los CSS Modules no funcionan en este repo:** la regla de
Turbopack para `*.css` de `next.config.ts` trata todo `.css` como global.

**Texturas pre-renderizadas.** Las texturas con filtros SVG (las tarjetas de
Topics, el racimo y el papel del footer, el fondo de "The teacher decides") se
rasterizan una vez a `public/landing/` con:

```bash
npx tsx design/textures/render-landing-textures.tsx
```

Usa WebKit headless (`wk`) si está instalado y, si no, librsvg (sharp). En vivo,
esos filtros hacían que el scroll fuera a tirones: una captura del viewport de
Topics tardaba unos 6 s y la del footer unos 5 s; ahora, de 0,2 a 0,3 s, como el
hero. Si se edita `painted-field.tsx`, `topics-palettes.ts`, `footer-cluster.tsx`
o los fondos del propio script, hay que volver a ejecutarlo. Para regenerar solo
algunos ficheros, pásalos como argumentos (por ejemplo,
`npx tsx design/textures/render-landing-textures.tsx footer-cluster.webp`).

`/` abre con el hero de
`design/inspo/06` en una tarjeta redondeada con margen
blanco, y la navbar es una réplica de catalis-temlis.webflow.io: muesca blanca
fija con esquinas invertidas, entrada escalonada, botón con texto que rueda y
menú hamburguesa por debajo de 992px. El fondo `public/landing/hero-landscape.jpg`
(1536×1024) es el paisaje del diseño original "Havens Hero Page" (Edogbo
Joshua, Behance, proyecto 241923673): la foto limpia no está publicada en
ningún sitio, así que se reconstruyó desde la exportación de 1440px y el
equipo la mejoró después con IA. Uso interno del hackathon, con permiso de la
organización para usar recursos de terceros. Los enlaces de la navbar (How it
works, Topics, For teachers, Contact) llevan a las secciones reales de la
landing y marcan la que está a la vista. Al hacer scroll, la franja blanca se
pliega y la muesca sube hasta el borde, como en Catalis.

**Entrar a clase desde la landing** (`components/landing/hero-join.tsx`): "Join
a class" no cambia de página. La píldora crece hasta un input grande con su
botón. Mientras se escribe el código, personajes pequeños de
`class-characters.tsx` la rodean asomando por detrás de los bordes.
Primero se pide el código (validado con `JoinCode`), después el nombre
(`StudentName`). Luego hace `POST /api/join`, que pone la cookie, y lleva a
`/student`. Si el código no existe, vuelve al paso del código; con un error,
la caja tiembla y las caras ponen cara de confusión. "Enter code" de la navbar
sube hasta el hero y abre la caja. Escape o un clic fuera la cierran.

**Smooth scroll en todas las páginas:** `components/smooth-scroll.tsx` (Lenis,
la misma configuración que Faktu) se monta en `app/layout.tsx`. Convierte los
enlaces `#id`/`/#id` en un scroll animado, y el logo en `/` vuelve arriba. El
hueco para la navbar sale del `scroll-padding-top` de `<html>`, que Lenis ya
resta, así que no hay que poner `scroll-mt` en las secciones. Lo que tiene
scroll propio queda fuera: cualquier contenedor que todavía pueda moverse
(`allowNestedScroll`, como la ficha del alumno con su `scroll-snap`), el
workspace de Blockly y todo lo que esté dentro de `[data-lenis-prevent]`. Con `prefers-reduced-motion` no se activa. En `wk`
no corre `requestAnimationFrame`; para probarlo, carga antes un shim con
`wk init "requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),16)" open …`.

## Teacher view · screens

Pantallas del profe (dueño: Alex). Las rutas de la API van en su propia
sección, "Teacher view · API".

`/teacher/login` (`components/teacher/teacher-access.tsx`) tiene tres
pestañas: **New class** (nombre → código de clase para los alumnos y llave de
profesor, una sola vez a la vista con "Copy code and key"), **My class**
(código de clase + llave) y **Admin PIN**. En el panel de sesión, la llave de
la clase aparece oculta bajo el código ("Show"), y el selector de clase tiene
"+ New class or another key" (`/teacher/login?add=1`). El layout
`app/teacher/(dashboard)` es la guarda: sin la cookie del profe, vuelve al
login. La composición sigue la referencia
`08`: barra lateral de 260px, lienzo central y panel de sesión de 300px a la
derecha (con el código de clase en grande), que se pliega por debajo de 1280px.

- **Mensaje a la clase** (en Students, encima de la lista de alumnos): un
  anuncio general para todos ("Class ends in 5 minutes"), con cuatro
  sugerencias que rellenan el texto (nunca se envía sin pulsar "Send to all"
  o Enter), contador de caracteres y lo enviado en la sesión.
- **Topics:** las tres tarjetas llevan la textura pintada del tema con texto
  blanco; la del tema actual se distingue solo por un borde verde y la
  etiqueta "Live".
- **Students** (`/teacher/students`): todos los alumnos con su personaje de
  estado (*stuck* arriba y *not started* al final) y un botón **Hint** en cada
  fila (en tinta si el alumno está atascado) que abre su página con la pista
  personal preparada en el problema que más le cuesta (`#hint-<problemId>`).
  Al abrir un alumno se ve su mapa de calor en cada problema. Sin sesión
  activa, una **sala de espera** con los alumnos que ya han entrado (se
  actualiza cada 3 s) y el botón para elegir tema.
- **Alumno** (`/teacher/students/[id]`): si está atascado, un aviso "Carla is
  stuck on …" con **Send Carla a hint**; si no, el mismo botón en la
  cabecera. Cada problema que ha intentado tiene al pie **Hint for Carla**
  (pista personal) y lo que ya le llegó en ese problema; abajo, todas las
  pistas personales que se le enviaron.
- **Problema** (`/teacher/problems/[id]`): el mapa de calor medio de la clase
  (al pulsar una línea roja salen los alumnos que la fallan, con apertura
  animada), quién lo ha hecho (cada fila con su botón **Hint** para una pista
  personal) y el panel **Hint to the whole class** (`#class-hint`, también
  con el botón "Hint to the class" de la cabecera), con el historial de
  pistas del problema etiquetadas "Whole class" o "To <alumno>".
- **Pistas** (`components/teacher/hint-composer.tsx`): a la clase o a un
  alumno, siempre igual: **Draft with AI** (la IA redacta; con `studentId`,
  desde las líneas de ese alumno) o **Write my own**, se edita y solo sale al
  pulsar "Send to all N students" o "Send to <nombre>". `actions.draftClassHint(problemId, studentId?)`
  y `actions.sendClassHint({ …, studentId? })` del provider pasan el
  `studentId` a la API (y la fuente de ejemplo lo imita).
- **Topics** (`/teacher/topics`): las 3 tarjetas con el arte de la landing
  (textura pintada y glifo blanco de `components/brand/topic-art.tsx`); la del
  tema de ahora se llena de su textura con el texto en blanco ("Now") y la de
  antes lleva "Before". En cada tema, su arte en la cabecera, sus problemas en
  la sesión y **SELECT TOPIC**, que cambia de tema sin cerrar la sesión (o la
  crea si no hay).
- **Overall performance** (`/teacher/overview`): cifras de la sesión (con las
  pistas enviadas, de clase y personales), la recomendación de la IA y todos
  los problemas con su tema; al final, **Hints you sent** con todo el
  historial. La recomendación se lee de un vistazo: una frase, "Where they
  slip" (cada malentendido con "12 of 25", barra y caras), "Exercises it
  suggests" (por título, nunca por id) y, aparte, la propuesta y **You
  decide** (aplicar la propuesta, una alternativa o "Ignore for now"). Códigos
  e ids que escriba la IA se muestran como palabras.

Mapa de calor: del 14 % del color al color pleno según la parte de la clase,
así que una línea que acierta todo el mundo es verde vivo (texto en tinta,
contraste ≥ 4,5:1). Movimiento: una curva y tres duraciones, alturas que se
abren sin saltos, campos que crecen con el texto y panel de sesión que entra
y sale deslizándose; todo se apaga con `prefers-reduced-motion` (detalle en
`DESIGN.md`, secciones "Pistas del profe", "Recomendación de la IA" y
"Movimiento (dashboard del profe)").

Datos: `lib/teacher/teacher-data-provider.tsx` pide `GET /api/sessions/[id]/heatmap`
cada 3 s una sola vez para todas las pantallas (sin caché, se pausa con la
pestaña oculta y conserva el último dato si falla una petición). Es el **único
sitio** que elige entre datos de ejemplo y la API: siempre usa la API real,
también en desarrollo. Para maquetar sin base de datos ni IA, pon
`NEXT_PUBLIC_TEACHER_DATA=sample` en `.env.local` (clase sintética, aviso
"Sample data" en la barra lateral); en producción esa opción no existe. La
clase de tests `SMOKE1` va siempre la última de la lista, para que el panel
nunca se abra en ella durante una demo. La clase elegida en el desplegable se
recuerda en ese navegador (`localStorage`), también al recargar. `lib/teacher/aggregate.ts` tiene las lecturas
puras del mapa de calor (medias, escala de color, vista de alumno, tema anterior, veredicto, pistas por problema y alumno, nombres legibles para lo que devuelve la IA) y
sus tests: `npm test`.

## Pantalla del alumno (`/student`)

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
  (`scroll-snap`): una portada compacta (banda y baldosa con el arte del tema
  de `components/brand/topic-art.tsx`, saludo y la lista de problemas con sus
  pistas) y una hoja por problema. A la izquierda, una barra con una pestaña
  por hoja (tipo, resuelto y una bombilla si llegó una pista que aún no ha
  visto); arriba, tema, clase y cuántos van resueltos. Si el alumno ya había
  empezado, se abre en el primer problema pendiente.
- **En orden:** un problema se abre cuando todos los anteriores están
  resueltos. Los bloqueados salen en gris con un candado (pestaña y fila de
  la portada deshabilitadas). Su hoja es la de siempre (enunciado, variables,
  espacio de trabajo y pistas) para poder leerla, pero en gris e inerte, con
  una píldora "Locked · solve problem N first" y un botón para ir al
  pendiente; cualquier navegación a uno bloqueado lleva al primero
  pendiente.
- **Anuncios del profe:** el mensaje general del profe aparece arriba de la
  pantalla, encima de cualquier ejercicio (llega con el refresco de 10 s), se
  anuncia una vez al lector de pantalla y se queda hasta "Got it" o Escape. El
  último cerrado se recuerda en ese navegador (`localStorage`).
- **Moverse entre problemas:** pestañas, "Start/Continue with problem N",
  las filas de la portada, "Next problem" y Av Pág / Re Pág (fuera de campos
  de texto y de Blockly). Scroll suave de la columna (instantáneo con reduced
  motion); la pestaña activa (`aria-current="step"`) marca el destino desde el
  primer momento, el Blockly de la hoja se monta al llegar y, si se llegó con
  un botón, el foco pasa al título de la hoja. En el raíl, ↑ ↓ Inicio Fin
  mueven el foco entre pestañas.
- **El personaje del alumno** (abajo del raíl) reacciona a la hoja en vista:
  tranquilo trabajando, preocupado con 2 bloques mal seguidos (o una
  explicación con "Not yet"), atascado cuando Codey acaba de mandar una
  pista, contento si el problema está resuelto y de celebración si están
  todos. Cambia con transiciones suaves (instantáneas con reduced motion).
- **Bloques:** enunciado y variables arriba; Blockly (motor de `lib/blockly`,
  paleta del tema a la izquierda) y el Python en vivo al lado, con el mismo
  estilo que el banco. Las variables del problema vienen fijadas, sin crear ni
  renombrar. Tras cada cambio (1,2 s de espera) se evalúa: cada bloque
  y su línea se marcan bien, mal ("Not right yet") o sobrante ("Not needed");
  las respuestas que llegan tarde se descartan. Los bloques se guardan en el
  `localStorage` del portátil, por alumno y problema.
- **Pistas:** arriba de la columna derecha de cada hoja de bloques (y bajo el
  enunciado en las de explicar), siempre visibles y persistentes: se
  construyen con `problem.hints` (las de Codey, tras 3 bloques mal seguidos) y
  `problem.classHints` (las del profe) más la que acaba de devolver
  `POST /api/evaluations`, así que sobreviven a una recarga. La más reciente
  se ve entera y las anteriores con "‹ 2 of 3 ›". Tres estilos: la de Codey
  en tarjeta de tinta, la del profe a toda la clase en lavanda claro y la
  personal ("Just for you · from your teacher") en lavanda pleno. Una pista
  nueva (de la evaluación o del refresco de la sesión) entra animada, con la
  etiqueta "New". Debajo, un aviso de racha con tres puntos: con 2 bloques mal
  seguidos dice "One more miss and Codey sends a hint.". Nunca muestran la
  solución.
- **Explicar:** el código línea a línea con un campo por línea (crece con el
  texto; Intro salta a la línea siguiente) y, tras "Check my explanations",
  una nota por línea (Right, Almost, Not yet). Los borradores también se
  guardan en el portátil.
- **Estados:** cargando, error al cargar, evaluando, pista, resuelto (y
  "Solved earlier" si se resolvió en otro portátil) y sin conexión (aviso
  abajo; lo pendiente se evalúa al volver la conexión).

La evaluación va a `POST /api/evaluations` y `POST /api/explanations`. Si
una de esas rutas no responde con el formato de la API (por ejemplo, porque
no existe), en desarrollo se usan `evaluationFixture` y `explanationFixture`
(marcados "Sample feedback") y en producción se avisa de que esa parte no está
lista. Para maquetar sin base de datos:
`/student?preview=join|waiting|session|solved|wrapped` (solo con `next dev`;
usa siempre los fixtures; con `wrapped`, `&step=N` elige la tarjeta).

## Codey Wrapped (resumen de fin de sesión)

Al cerrar la sesión, la clase entera ve **el mismo resumen tipo Spotify
Wrapped a la vez**: el profe lo proyecta y lo avanza como diapositivas, y cada
alumno lo sigue en su portátil con el polling de 3 s de la pantalla de espera.
No es un informe: es una dinámica para reírse juntos. Propuesta aprobada por
el equipo el 28/11/2026; **queda fuera de `docs/PLAN.md`** (congelado).

**Las 9 tarjetas** (una sin datos se salta sola): intro con todos los
avatares · la clase en cifras absurdas (bloques apilados frente a una tabla
fija de alturas, "0 lines of code typed") · la kriptonita (el malentendido que
más alumnos tuvieron) · el blooper del día, anónimo · Telepatía (dos alumnos
que montaron el mismo programa incorrecto, por separado, minutos de
diferencia) · los premios (Speedrunner, Last-Second Hero, Never Gives Up,
Comeback Kid, Lone Wolf; uno por alumno) · el muro de títulos (uno por
alumno) · el superpoder de la clase · la foto de grupo (descargable en PNG).

**Reglas que cumple el código:**

- **Los números son reales:** todos salen de `lib/wrapped/compute.ts`, puro y
  determinista (`lib/wrapped/compute.test.ts`). La IA solo escribe los textos
  en **una** llamada (`generateStructured`) y no ve ningún nombre: los alumnos
  son `s1`, `s2`… con sus estadísticas; los programas de los alumnos van entre
  etiquetas y escapados (regla 8d).
- **Cada texto se comprueba** (`lib/wrapped/copy.ts`): ni líneas de la
  solución (regla 6), ni cifras que la pantalla no muestre, ni nombres, ni
  títulos que señalen pistas, tamaño o fallos; títulos únicos. Lo que falla
  pasa a la plantilla de ese campo, **marcada** en la tarjeta. Si la IA no
  responde, todo son plantillas y la tarjeta dice "the AI was unavailable"
  (regla 7).
- **Los errores son de la clase:** el blooper nunca dice de quién es y nunca
  contiene una línea de la solución de ningún problema de la sesión ni un
  nombre de la clase. Premios y títulos, siempre positivos.
- **El profe decide:** antes de proyectar ve una vista previa (orden de las
  tarjetas, textos de la IA, títulos), puede cambiar o quitar el blooper y
  ocultar todos los nombres (el servidor ya no los envía; los avatares se
  mantienen y cada alumno se ve marcado como "You").

**Flujo:** "Close session" → `/teacher/wrapped/[sessionId]` (vista previa;
los alumnos ven "Your class Wrapped is coming") → "Start the Wrapped" (pantalla
completa; flechas, espacio o el botón Next; `F` alterna pantalla completa) →
"Finish" (los alumnos vuelven a la espera). Desde el panel de sesión, "Open the
last class Wrapped" lo reabre durante un día. Para los alumnos el Wrapped
caduca a las 2 horas aunque el profe no lo termine.

**Datos:** solo una tabla nueva, `session_wrapped` (migración `0006`): hora de
cierre, tarjeta actual, ajustes del profe y el texto de la IA en caché. El
resto se calcula de `evaluations`, `student_progress`, `diagnoses`,
`class_hints` y el hash normalizado de `lib/ai/normalize.ts`.

**Desarrollo sin base de datos:** `/student?preview=wrapped&step=N` (N de -1 a
8) y, con `NEXT_PUBLIC_TEACHER_DATA=sample`, `/teacher/wrapped/sample-session`.
Usan `wrappedFixture` (textos "(sample)").

**Probado** de punta a punta el 28/11/2026 contra una copia temporal de la
nueva clase demo (después borrada) con la IA real: textos en ~8 s, las 9
tarjetas, puntero del alumno, nombres ocultos sin fugas, pasos sincronizados,
blooper quitado y fin del Wrapped.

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

## Seguridad y límites

Revisión de seguridad del backend hecha el 28/11/2026. Cambios aplicados:

- **Cookies firmadas con propósito y fecha.** El formato es
  `<propósito>.<valor>.<emitida>.<firma>`. Una cookie de profe no sirve como
  de alumno, la caducidad se comprueba en el servidor y el id de alumno tiene
  que ser un UUID. `SESSION_SECRET` necesita 32 caracteres o más. Con el
  cambio de formato, las cookies antiguas dejan de valer y hay que volver a
  entrar.
- **PIN del profe y llaves de clase:** se comparan en tiempo constante. Tras 8
  fallos en 10 minutos desde la misma IP (PIN o llave), 429. Es un freno de
  mejor esfuerzo por instancia; un PIN más largo sería lo ideal. La llave tiene
  8 caracteres de 32 (2^40) y el mismo mensaje para código inexistente o llave
  mala.
- **Crear clase es abierto** (sin PIN): 5 clases por IP cada 10 minutos (por
  instancia); el administrador no tiene límite.
- **Cada profe solo ve sus clases.** `requireClassAccess` /
  `requireSessionAccess` dan 404 (no 403) para una clase o sesión ajena, para
  no confirmar que existe.
- **Coste de IA** (`lib/practice.ts`, `LIMITS`):
  - 40 evaluaciones de bloques y 8 de explicaciones por alumno y minuto;
  - 4.000 respuestas juzgadas por IA al día en total; después, 503;
  - 40 altas por clase y minuto en `/api/join`.
- **Solo JSON:** las rutas exigen `Content-Type: application/json`, así que un
  formulario de otra web no puede unir a nadie a una clase.
- **Prompts endurecidos:**
  - el texto del alumno no puede abrir ni cerrar etiquetas (`<` y `>` se
    escapan);
  - el prompt de explicaciones dice que ese texto son datos, no órdenes;
  - la guarda que impide repetir la explicación de referencia revisa todas
    las líneas, también las valoradas "correct";
  - la guarda de pistas normaliza Unicode (NFKC).
- **Caché de evaluaciones:**
  - no guarda resultados contradictorios ("todo verde pero no resuelto");
  - solo se reutiliza si coincide con la solución actual;
  - el seed la vacía.
- **Memoria:** el mismo malentendido en el mismo problema y sesión cuenta como
  evidencia una sola vez.
- **Tiempos de IA:** 15 s por llamada, sin reintentos ocultos del SDK; 25 s
  en las recomendaciones. Así el peor caso cabe en `maxDuration = 60`. La
  pista se guarda después de la evaluación.
- **Migración `0002_hardening.sql`:** quita a `anon` y `authenticated` los
  permisos por defecto (defensa en profundidad, además de RLS). **Aplicada**
  el 28/11/2026: solo `service_role` conserva permisos sobre las tablas.

- **Gramática en el servidor** (`lib/blockly/validate.ts`): `/api/evaluations`
  solo acepta líneas que los bloques pueden generar. Eso son las 7 sentencias,
  las variables del problema, textos de 40 caracteres o menos, números,
  operadores y paréntesis. Si no, devuelve 400 ("Codey could not read line N
  of your program"). Así nadie puede enviar texto libre dirigido a la IA. El
  bloque de texto de Blockly ya no deja escribir más de 40 caracteres.

- **Peticiones solapadas:** el orden de las respuestas es el orden en que
  llegan las peticiones, no el orden en que acaba la IA. Si una petición
  antigua termina después que otra más nueva, no pisa el mapa de calor ni el
  progreso (`isStale` en `lib/practice.ts`), aunque si resolvía el problema el
  `solved` no se pierde. Probado con una carrera real: petición lenta con IA
  frente a petición rápida exacta. Queda una ventana mínima entre leer y
  escribir, y la racha puede contar un fallo de menos en ese caso.

Pendiente, documentado:

- el repo es **privado**: el banco incluye las soluciones y no debe hacerse
  público.

## Contratos de la API

`lib/contracts.ts` es la **única fuente de verdad** de la fase 3: para cada
endpoint tiene el esquema Zod de entrada (las rutas validan con `safeParse`) y
el tipo de su `data` (dentro de `{ success, data, error }`). El front y el back
importan de ahí, así que un cambio de formato rompe el build en ambos lados en
vez de fallar en la demo. Lo que incluye:

- **Rutas:** las rutas en un solo sitio (`API.heatmap(id)`, `API.join`…).
- **Constantes:** `HINT_STREAK_THRESHOLD = 3` y `DASHBOARD_POLL_MS = 3000`.
- **Esquemas de salida de la IA:** `RecommendationPayload`,
  `ProblemPickOutput`, `ExplanationOutput` y `ClassHintDraftOutput`, para
  usarlos con `generateStructured()`.
- **`deriveVariables(solutionLines)`:** las variables que fija cada problema de
  bloques, que es lo único de la solución que puede ver el alumno.
- **`deriveStudentState(progress)`:** el estado de un alumno en la sesión
  (`not_started`, `working`, `stuck`, `ahead` o `solved`). La usan la ruta del
  mapa de calor y las pantallas del profe, para que coincidan siempre.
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

Cambios de la vista del profe (28/11/2026), que se apartan de `docs/PLAN.md`:

- **Sin el porqué de cada problema:** `SessionProblem` ya no trae `reason`
  (la columna sigue en `session_problems`) y trae `topicId`, porque una sesión
  puede tener problemas de varios temas.
- **Cambiar de tema no cierra la sesión:** `POST /api/sessions/[id]/topic
  { topicId }` añade los problemas del tema nuevo al final, o solo cambia el
  tema si ya tenía problemas en la sesión (sin IA).
- **El mapa de calor trae a toda la clase:** `HeatmapData.students` (cada
  alumno con su estado y el estado de cada línea en cada problema) y
  `HeatmapData.classHints`.
- **Pistas a toda la clase:** `POST /api/sessions/[id]/class-hints/draft`
  (borrador de la IA, no se guarda) y `POST /api/sessions/[id]/class-hints`
  (el profe la envía). Las dos pasan la guarda anti-solución. El alumno las
  recibe en `classHints` de cada problema.
- **El alumno sigue al tema actual:** `GET /api/student/session` solo devuelve
  los problemas del tema actual de la sesión; al cambiar de tema, la ficha
  cambia en el siguiente refresco (10 s).

## Sesiones sin login

`lib/session.ts` gestiona dos cookies httpOnly firmadas con HMAC-SHA256
(`SESSION_SECRET`), que no se pueden falsificar ni editar:

- **`codey_student`**: guarda el id del alumno firmado y dura 30 días, para
  que el mismo alumno se reconozca entre sesiones. La pone `POST /api/join`.
- **`codey_teacher`**: qué clases puede abrir el profe (`lib/teacher/access.ts`).
  - Valor `teacher` = **administrador**, todas las clases, 12 horas. La pone
    `POST /api/teacher/login` si el PIN coincide con `TEACHER_PIN`.
  - Valor `c:<id>,<id>…` = **las clases de ese navegador** (máx. 20), 30 días.
    Las añaden `POST /api/classes` (al crear) y `POST /api/teacher/class-login`
    (código + llave).

La **llave de profesor** de una clase es `HMAC-SHA256(SESSION_SECRET,
"class-key:<id>")` en 8 caracteres (`XXXX-XXXX`): no se guarda en ninguna
tabla (no se cambia el esquema de Supabase). Si se rota `SESSION_SECRET`,
cambian todas las llaves. Un profe que pierde su llave la recupera con el
PIN de administrador (el panel la muestra).

En las rutas del profe sobre una clase: `const denied = await
requireClassAccess(classId); if (denied) return denied;`; sobre una sesión,
`requireSessionAccess(sessionId)`; las que no son de una clase (temas),
`requireTeacher()`. En las del alumno, `getStudentId()` devuelve el id o `null`.
Para los errores inesperados, `routeError()` (en `lib/route-errors.ts`) los
registra en el servidor y devuelve un mensaje sin detalles internos.

### Rutas hechas

| Ruta | Qué hace |
| --- | --- |
| `POST /api/teacher/login` | Valida el PIN en tiempo constante, añade un pequeño retardo si falla y pone la cookie de administrador. |
| `POST /api/teacher/class-login` | `{ joinCode, key }`: si la llave es la de esa clase, la añade a la cookie del profe. Mismo freno y retardo que el PIN; 401 igual para código inexistente o llave mala. |
| `POST /api/join` | Busca la clase por código y crea o reconoce al alumno por su nombre, sin distinguir mayúsculas. No deja usar el nombre de un alumno simulado (409). Pone la cookie. |
| `GET /api/student/session` | Devuelve la sesión activa de la clase del alumno, con los problemas del tema actual, su progreso, las pistas que el profe mandó (a la clase o solo a él, `personal`) y las pistas de Codey para ese alumno (`hints`). **Nunca devuelve la solución**: de los problemas de bloques, solo los nombres de las variables (`deriveVariables`). |
| `POST /api/evaluations` | Evalúa un programa de bloques; detalle debajo. |
| `POST /api/sessions/[id]/recommendations` | (Profe) La IA lee la clase (mapa de calor + memoria de toda la clase) y propone qué reforzar, ejercicios del banco y temas siguientes, cada uno con su porqué. Cada llamada guarda una recomendación nueva. El servidor añade `exerciseInfo` (título, tipo y tema de cada ejercicio sugerido, sacados del banco y nunca de la IA) para nombrarlos aunque no estén en la sesión. |
| `PATCH /api/recommendations/[id]` | (Profe) La decisión del profe: `{ chosenTopicId }`, cualquier tema, no solo los propuestos. |
| `POST /api/explanations` | Puntúa la explicación de cada línea (correct / partial / wrong) con feedback que guía sin dar la explicación correcta; detalle debajo. |

**`POST /api/evaluations`** (`maxDuration = 60`) une la lógica de IA de Palou
(`lib/ai/`) con la base de datos:

1. **Comprobaciones:** cookie de alumno; el problema debe ser de la sesión
   activa de su clase (si no, 404) y de tipo bloques (si no, 400).
2. **Evaluación:** primero lo determinista, sin IA (`deterministicEvaluation`):
   programa vacío, coincidencia exacta o **misma salida que la solución** con
   los valores del enunciado y sus variantes (cambiados, iguales, mayores y
   menores), así que una forma distinta pero correcta queda resuelta y un
   `print` con la respuesta a mano no. Va antes de la caché: un veredicto
   antiguo de la IA nunca gana a un programa que funciona. Después,
   `evaluation_cache` por el hash del programa normalizado y, si no está, la
   IA (`evaluateBlocks()`), que recibe lo que imprime cada programa. Los
   resultados de IA se guardan en la caché.
3. **Racha:** si el bloque añadido (`addedBlockId`) sale `incorrect`, suma 1;
   si sale `ok`, vuelve a 0; si resuelve, 0. Al llegar a 3 pide la pista con
   `generateHint()` (memoria del alumno y pistas anteriores, con la guarda
   anti-solución), la guarda en `hints` y la racha vuelve a 0.
4. **Guarda:**
   - la evaluación;
   - `line_results` (el mapa de calor, el último estado de cada línea);
   - `student_progress`;
   - `diagnoses`;
   - la memoria (`student_misconceptions`): cada diagnóstico sube la confianza
     y la evidencia; resolver un problema baja los malentendidos que trabaja y
     los marca como resueltos por debajo de 0,3.
5. **Responde** solo `EvaluationData`: el estado de cada bloque, `solved`, la
   racha y la pista. Nunca la solución, el razonamiento ni el malentendido.

Probada de punta a punta contra `DEMO01` con la IA real:

- la solución exacta se resuelve sin IA;
- tres bloques erróneos seguidos dan una racha de 1, 2 y luego la pista;
- reenviar un programa sale de la caché, en ~1 s;
- un problema fuera de la sesión da 404, un ejercicio de explicar 400 y una
  línea con salto 400;
- cada evaluación con IA tarda unos 3,5 s.

Reenviar el mismo programa vuelve a contar como evidencia en la memoria; en la
pantalla, `watchProgram` descarta los programas idénticos seguidos.

**`POST /api/explanations`** (`maxDuration = 60`) une `evaluateExplanations()`
de Palou con la base de datos:

1. **Comprobaciones:** las mismas que evaluaciones. Además, el problema tiene
   que ser de tipo explicar y llegar una explicación por línea de código (si
   no, 400).
2. **Si todo está en blanco:** devuelve el feedback fijo, sin IA y sin
   guardar nada.
3. **Si no:**
   - la IA puntúa cada línea; si su feedback repite la explicación de
     referencia, se reintenta o se neutraliza;
   - guarda la evaluación, `line_results` (las líneas en blanco como
     `missing`), el progreso (`solved` no se pierde una vez conseguido), el
     diagnóstico y la memoria.
4. **Responde** solo la nota y el feedback de cada línea, más `solved`.

Probada contra `DEMO01` con la IA real:

- con explicaciones correctas, resuelto en ~5 s;
- con el malentendido «range(n) empieza en 1», la línea del `range` sale mal
  con feedback que guía y la memoria registra `range_starts_at_one`;
- todo en blanco devuelve feedback sin llamar a la IA;
- un número de líneas incorrecto o un problema de bloques da 400.

La lógica común de las dos rutas (alumno → sesión activa → problema de la
sesión, catálogo y memoria) está en `lib/practice.ts`.

**Mapa de calor compartido** (`lib/heatmap.ts`): `buildHeatmapData(sessionId)`
devuelve el `HeatmapData` del contrato, solo con consultas en paralelo y sin
IA. Incluye:

- por línea, los alumnos que aciertan, fallan, a medias o a los que les falta,
  y quiénes fallan;
- los malentendidos diagnosticados en la sesión que siguen sin resolver, con
  `seenBefore` si el alumno ya los traía;
- los alumnos encallados (racha ≥ 2 o ≥ 2 pistas) y los adelantados (≥ 60 %
  de los problemas resueltos).
- el tema de cada problema (`topicId`) y todos los alumnos de la clase con su
  estado de `deriveStudentState()` y el último estado de cada línea (para la
  vista del profe);
- `classHints`: las pistas que el profe mandó a la clase en la sesión, la más
  reciente primero (tabla `class_hints`, migración `0003`).

Lo usan las recomendaciones, el borrador de pista a la clase y
`GET /api/sessions/[id]/heatmap`. Con `DEMO01` refleja los patrones del seed:
la línea del `range` fallada por 12 de 25, 3 alumnos encallados y 5
adelantados.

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

## Teacher view · API

Rutas del profe (David hizo las de clases, temas y sesiones; subils, el cambio
de tema y las pistas a la clase sobre su lógica y su migración). Todas empiezan con `requireClassAccess()` / `requireSessionAccess()` (401 sin cookie de profe, 404 si la clase no es de ese profe; temas, `requireTeacher()`), salvo `POST /api/classes`, abierta,
validan con los esquemas de `lib/contracts.ts` y devuelven su tipo exacto.

| Ruta | Qué hace |
| --- | --- |
| `GET /api/topics` | Los 3 temas ordenados por `position` (`TopicsData`). |
| `GET /api/classes` | Cada clase con su número de alumnos, su sesión activa, si la hay, y su último Wrapped del último día (`lastWrapped`) (`ClassesData`), para elegir clase, volver a una sesión en marcha como la de DEMO01 o reabrir el Wrapped. Cuatro consultas en paralelo, sin una por clase. |
| `GET /api/classes/[id]/students` | Los alumnos de la clase, el más reciente primero (`ClassStudentsData`). El panel lo consulta cada 3 s mientras no hay sesión: la **sala de espera**. |
| `POST /api/classes` `{ name }` | Crea la clase con un código de 6 caracteres sin `0/O` ni `1/I` (se lee en voz alta y desde el proyector). Si el código ya existe, reintenta con otro (hasta 5 veces). Responde 201 con `CreateClassData`. |
| `POST /api/sessions` `{ classId, topicId }` | Abre la sesión: `selectProblems()` elige 3–5 problemas del banco del tema con la memoria de la clase. 409 si la clase ya tiene una sesión activa (se comprueba antes de llamar a la IA). La IA va antes de cualquier escritura; si falla al guardar los problemas, se borra la sesión. Responde 201 con `SessionSummary`. |
| `POST /api/sessions/[id]/close` | Cierra la sesión y abre su **Wrapped** (fila en `session_wrapped`, todavía en vista previa). Idempotente: cerrar una sesión ya cerrada devuelve lo mismo (un doble clic no da error). |
| `GET /api/sessions/[id]/wrapped` | El Wrapped de una sesión **cerrada** (`WrappedData`), para el profe o un alumno de esa clase (409 si sigue abierta). La primera llamada del profe escribe los textos con la IA y quedan en caché; los alumnos nunca llaman a la IA. Con los nombres ocultos, no salen del servidor. `maxDuration = 60`. |
| `PATCH /api/sessions/[id]/wrapped` `{ hideNames?, blooperChoice? }` | Ajustes del profe: ocultar todos los nombres, otro blooper o ninguno (`-1`). Sube `revision` para que los alumnos recarguen. |
| `POST /api/sessions/[id]/wrapped/step` `{ step, finished? }` | El profe muestra otra tarjeta (los alumnos la siguen) o termina el Wrapped (los alumnos vuelven a la espera). |
| `GET /api/sessions/[id]/heatmap` | `HeatmapData` de la sesión con `buildHeatmapData()` de `lib/heatmap.ts`, el mismo que usan las recomendaciones. Sin IA; lo consulta el panel cada 3 s. |
| `POST /api/sessions/[id]/topic` `{ topicId }` | Cambia de tema **sin cerrar la sesión**, con las reglas puras de `lib/teacher/topic-switch.ts` (`npm run test:topic-switch`): mismo tema → nada; tema que ya tiene problemas en la sesión → solo `topic_id`, sin IA; tema nuevo → `selectProblems()` elige y los problemas van detrás de los que ya hay. La IA va antes de cualquier escritura: si falla, no cambia nada. 409 con la sesión cerrada. |
| `POST /api/sessions/[id]/class-hints/draft` `{ problemId, studentId? }` | La IA redacta **una** pista para toda la clase a partir de las líneas que más falla y de sus malentendidos (con `studentId`, una pista personal con las líneas de ese alumno) (`lib/ai/class-hint.ts`). No se guarda ni se envía: es el punto de partida que el profe edita. Pasa la guarda anti-solución (líneas y fragmentos de lo que la clase falla; en explicar, que no copie la explicación de referencia) con un reintento; si vuelve a fallar, 502 y el profe la escribe. |
| `POST /api/sessions/[id]/announcements` `{ text }` | **Anuncio general** del profe a todos los alumnos de la sesión activa, sin problema concreto ("Class ends in 5 minutes"; hasta 160 caracteres, tabla `announcements`, migración `0005`). 409 con la sesión cerrada. |
| `POST /api/sessions/[id]/class-hints` `{ problemId, studentId?, text, source }` | El profe envía la pista a todos los alumnos de la sesión o, con `studentId`, solo a ese alumno (mensaje personal; tabla `class_hints`, migración `0004`). 400 si contiene una línea de la solución que no esté ya en el enunciado. Responde 201 con `ClassHint`. |

Las consultas comunes (entrada de `selectProblems`, guardar los problemas,
leer el `SessionSummary` y el estado de la sesión) están en
`lib/teacher/sessions.ts`.

## Motor de Blockly

`lib/blockly/` es la parte de Blockly **sin interfaz**. La pantalla del alumno
solo tiene que colocar el espacio de trabajo en su diseño.

- **Bloques** (`blocks.ts`): 12 bloques en inglés con forma de Python. Cubren
  justo lo que usa el banco:
  - sentencias: `set … to`, `print` con uno o dos valores, `if`,
    `if / else`, `for … in range( , )` y `while`;
  - valores: números, textos, variables, aritmética y comparaciones.

  Colores por tema según `DESIGN.md`.
- **Variables cerradas** (`variables.ts`): el desplegable solo ofrece las
  variables del problema (`setProblemVariables`, antes de `Blockly.inject`).
- **Generador** (`generate.ts`): `generateProgram(ws)` devuelve
  `{ lines: [{ text, blockId }], code }`. Usa el mismo estilo que el banco:
  sangría de 4 espacios, comillas dobles, `range(a, b)` y paréntesis solo
  cuando hacen falta. El `else:` lleva el id de su `if`, un cuerpo vacío da
  `pass` sin id y un hueco vacío se ve como `___`.
- **Paleta y opciones** (`toolbox.ts`): `createWorkspaceOptions(topic,
  variables)` da una paleta por tema, el tema visual claro con Figtree y el
  renderizador `zelos` (tipo Scratch).
- **Integración** (`status.ts`):
  - `watchProgram(ws, cb)` avisa en cada cambio real con el programa y el
    `addedBlockId` (para la racha de 3 fallos). El *debounce* de ~1,2 s lo
    pone la pantalla.
  - `applyBlockStatuses(ws, blocks)` añade a cada bloque las clases
    `codey-block--ok`, `--incorrect` o `--unnecessary`; el aspecto lo define
    la pantalla.

`npm run test:blockly` monta con bloques la solución de los 12 problemas de
bloques del banco y comprueba que el Python generado es **idéntico**. También
comprueba que `isExactMatch` la acepta, es decir, que una respuesta correcta
no llama a la IA. Además prueba los ids por línea, los huecos y los cuerpos
vacíos, el desplegable cerrado y `watchProgram`. También está comprobado en el
navegador con Next: hay que cargar los mensajes en inglés de Blockly, cosa que
ya hace `registerCodeyBlocks()`.

### Ejecutar SQL sin el SQL Editor

Con `psql` instalado (`brew install libpq`) y `SUPABASE_DB_URL` en
`.env.local`. Es la cadena de conexión del *session pooler* (host
`aws-1-eu-west-1.pooler.supabase.com`, usuario `postgres.ojaaxzjrulebjfudkamd`).
La contraseña es secreta: pídela por un canal privado.

- `npm run db:seed` recarga `supabase/seed.sql`: deja `DEMO01` y `SMOKE1`
  como recién creadas y vacía la caché de evaluaciones. Úsalo justo antes de
  una demo.
- `npm run db:sql -- <archivo.sql>` ejecuta cualquier archivo, por ejemplo una
  migración nueva.

El script nunca muestra la cadena de conexión.

## Seed y clase demo

`supabase/seed.sql` lo **genera** `npm run seed:build` a partir del banco
(`supabase/bank/*.json`); no se edita a mano. Si cambia el banco, se regenera
y se vuelve a ejecutar en el SQL Editor. Es re-ejecutable: borra la clase
`DEMO01` (todo lo que cuelga de ella se borra en cascada) y actualiza temas,
malentendidos y problemas.

Contenido de la clase demo **`DEMO01`** (datos sintéticos, todos los alumnos
con `is_simulated = true`):

- 25 alumnos simulados con nombre y apellido, como en una plantilla de Notion
  («Sofia Martínez», «Leo Park», «Aisha Rahman»…);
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
  - 5 alumnos que van por delante, ya en el factorial y la explicación (dos
    tras unos fallos: Never Gives Up y Comeback Kid del Wrapped);
  - 2 alumnos a medias y 1 que resuelve la suma como última respuesta de la
    sesión, unos minutos después de cargar el seed (Last-Second Hero);
  - 3 alumnos encallados, con 3 fallos seguidos y 2 pistas cada uno;
  - historial para el **Wrapped**: intentos anteriores sin filas de mapa de
    calor (dos bloopers anónimos sin ninguna línea de la solución) y 11
    alumnos con el mismo programa incorrecto (Telepatía).

El seed crea además **`SMOKE1`**, una clase vacía con una sesión activa de
Bucles (`loops-sum-to-n`, `loops-factorial` y `loops-explain-accumulator`).
Es **solo para tests automáticos**: así los alumnos de prueba nunca aparecen en
el panel de `DEMO01` durante una demo.

Y crea **`TEAMUP`** ("Team playtest"), una clase vacía y sin sesión para las
pruebas en vivo con personas (sección "Prueba en vivo con personas").

Los resultados sembrados de los ejercicios de explicar usan una forma reducida
(`{ lines: [{ index, rating }] }`), sin el texto del feedback.

## Test de humo

`npm run smoke` (`scripts/smoke.ts`) recorre la API de punta a punta hablando **solo con la API pública** (fetch y un pequeño tarro de
cookies): nunca con Supabase ni leyendo `.env.local`. Siempre entra en la clase
**`SMOKE1`** con un nombre único por ejecución (`Smoke <fecha ISO>`), nunca en
`DEMO01`, para que los alumnos de prueba no salgan en el panel de la demo.

Qué comprueba (cada paso imprime ✓/✗ con su tiempo; sale con código 1 si
falla alguno):

1. `GET /api/health`: `db` y `schema` en `ok`.
2. `GET /api/student/session` sin cookie: 401.
3. `POST /api/join`: código mal formado 400 con mensaje, código inexistente
   404, `SMOKE1` con cookie httpOnly y, al volver a entrar con otras
   mayúsculas, `returning: true` y el mismo id.
4. `GET /api/student/session`: Bucles con sus 3 problemas, `variables` en los
   de bloques y `codeLines` en el de explicar. El JSON no contiene ninguna
   línea de las soluciones del banco (salvo las que también son código del
   ejercicio de explicar o salen en un enunciado) ni las palabras
   `solution`, `reference`, `reasoning` o `misconception`.
5. `POST /api/evaluations`: los programas se montan con bloques reales en un
   espacio de trabajo de Blockly sin interfaz y se generan con
   `generateProgram()`. El factorial exacto se resuelve sin IA; una suma con
   `range(1, n)` marca el `for` como `incorrect` (IA) y, reenviada, sale de la
   caché (< 2,5 s y más rápida que la llamada a la IA; imprime los dos
   tiempos); el programa vacío da `blocks: []`; un problema fuera de la sesión,
   404; el de explicar, 400.
6. `POST /api/explanations`: todo en blanco da el feedback fijo sin IA; un
   número de líneas incorrecto, 400; unas explicaciones buenas se puntúan
   línea a línea (si la IA no lo da por resuelto, es un aviso, no un fallo).
7. **Profe** (solo con `SMOKE_TEACHER_PIN`): login con cookie; `GET /api/topics`
   con los 3 temas; `GET /api/classes` con `SMOKE1` y su sesión activa; la
   **llave de profesor** de `SMOKE1` (leída de esa lista): una llave mala da
   401, la buena abre `SMOKE1` (en minúsculas también), con ella
   `GET /api/classes` solo devuelve `SMOKE1`, su mapa de calor da 200 y otra
   clase da 404 (con su propia cookie; luego vuelve la de administrador); el
   mapa de calor con el alumno de esta ejecución; una pista con una línea de
   la solución da 400; el borrador de la IA no contiene la solución; enviar la
   pista da 201 y el alumno la ve en su problema; cambiar a Condicionales
   mueve la ficha del alumno a ese tema, y volver a Bucles no llama a la IA y
   recupera sus 3 problemas.

Ninguna respuesta de evaluaciones o explicaciones puede contener líneas de la
solución, explicaciones de referencia ni claves `reasoning`/`misconception`.
Hace **2 llamadas a la IA** por ejecución (4 con el profe: el borrador y, la
primera vez que `SMOKE1` pasa por Condicionales, la elección de problemas): la suma errónea lleva un `print`
con la marca de la ejecución para que la primera llamada nunca salga de la
caché compartida. Cada ejecución deja un alumno nuevo en `SMOKE1`; volver a
ejecutar el seed los borra.

```bash
npm run dev            # en otra terminal
npm run smoke          # contra http://localhost:3000
SMOKE_BASE_URL=https://codey-alpha.vercel.app npm run smoke   # contra producción
SMOKE_TEACHER_PIN=… npm run smoke                              # también el lado del profe
```

Requiere que la base de datos tenga el seed con `SMOKE1` aplicado.

## `GET /api/health`

- `200 { db: "ok", schema: "ok" }`: conexión y tablas listas.
- `200 { db: "ok", schema: "pending" }`: conecta, pero aún no se ha ejecutado
  la migración de la fase 2.
- `500 "Server configuration is missing."`: falta alguna variable (el nombre
  sale en el log del servidor, no en la respuesta).
- `503`: Supabase no responde o la clave es incorrecta.
