# Codey · Práctica de bucles en Python

HackEPS 2026 (Lleida), reto de JetBrains.

Reto "No code / Low code". **La teoría la da el profesor en clase; esta
app es la práctica.** El profesor sube sus apuntes, la IA genera ejercicios
alineados con ellos (RAG), el profesor los revisa y publica, los alumnos los
resuelven sin escribir código desde cero (`fix_bug`, `predict_output`,
`parsons`, `fill_blank`), reciben pistas por niveles (nunca la solución) y la IA
diagnostica sus malentendidos. El profesor ve en vivo los patrones de la clase
y pide a la IA formas alternativas de reexplicar un concepto. **La IA propone,
el profesor decide.**

## Estado

| Fase | Contenido | Estado |
| --- | --- | --- |
| 1 | Proyecto base, helpers, `/api/health`, deploy | ✅ hecho · Vercel conectado · **falta proyecto Supabase** |
| 2 | Esquema de BD + seed | pendiente |
| 3 | API | pendiente |
| 4 | Páginas mínimas | pendiente |

## Setup en 5 pasos

1. **Clonar e instalar:** `git clone https://github.com/subils/codey && cd codey && npm install`
   (Node 20+).
2. **Supabase:** crea un proyecto en <https://supabase.com>. En *Project
   Settings → API* copia la URL y la clave `service_role` (o la nueva clave
   secreta `sb_secret_…`). *(Fase 2: ejecutar `supabase/migrations/0001_init.sql`
   y `supabase/seed.sql` en el SQL Editor.)*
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
| `TEACHER_PIN` | PIN de acceso del profesor | login de profesor (fase 3) |

Ninguna lleva `NEXT_PUBLIC_`: ninguna llega al navegador.

## Arquitectura

- **Next.js 16** (App Router, TypeScript estricto, Tailwind CSS 4), sin `src/`.
  `cacheComponents` desactivado: sin trucos de caché.
- **API = Route Handlers** en `app/api/**`. Respuesta siempre
  `{ success, data, error }` (`lib/api-response.ts`), entrada validada con Zod.
- **Supabase solo como Postgres** (+ `pgvector` para el RAG). Acceso solo desde
  el servidor con la service role (`lib/supabase/server.ts`, `server-only`).
  RLS activado sin políticas: la `anon key` no lee nada. Sin Supabase Auth.
- **Sesiones sin login complejo:** cookie httpOnly con el id del alumno (código
  de clase + nombre) o del profesor (PIN).
- **IA:** SDK `openai` con Structured Outputs (`zodResponseFormat`) vía
  `generateStructured()` en `lib/openai.ts`; embeddings
  `text-embedding-3-small` (1536 dim).
- **Panel en vivo:** polling cada 3 s a la API (sin Supabase Realtime).
- **El código del alumno nunca se ejecuta:** corrección determinista y, solo en
  `fix_bug`, con IA.
- **Deploy:** proyecto Vercel `codey` conectado a GitHub (`subils/codey`), deploy automático en push a `main`. Variables ya cargadas: `OPENAI_API_KEY` (sensitive), `OPENAI_MODEL`, `TEACHER_PIN`.

## Estructura

```
app/
  api/health/route.ts   GET /api/health → comprueba la conexión con Supabase
  layout.tsx, page.tsx
lib/
  api-response.ts       ok() / fail() y tipo ApiResponse<T>
  env.ts                requireEnv(): lectura perezosa de variables de servidor
  openai.ts             cliente OpenAI + generateStructured(schema, system, user)
  supabase/server.ts    getSupabase(): cliente service role (solo servidor)
AGENTS.md               reglas para agentes de código (leer antes de tocar nada)
```

## `GET /api/health`

- `200 { db: "ok", schema: "ok" }`: conexión y tablas listas.
- `200 { db: "ok", schema: "pending" }`: conecta, pero aún no se ha ejecutado
  la migración de la fase 2.
- `500 "Falta configuración del servidor."`: falta alguna variable (el nombre
  sale en el log del servidor, no en la respuesta).
- `503`: Supabase no responde o la clave es incorrecta.
