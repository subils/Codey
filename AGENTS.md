# AGENTS.md — reglas para cualquier agente de código en este repo

Proyecto: HackEPS 2026, reto JetBrains "No code / Low code". Herramienta de
práctica de **bucles en Python** con el profesor en el bucle. El alumno nunca
escribe código desde cero (corrige, ordena, predice o rellena un hueco).

## Reglas críticas (no negociables)

1. **`OPENAI_API_KEY` es solo para el producto.** Solo puede estar en
   `.env.local` y en las variables de Vercel. Nunca en el código, en commits,
   en logs ni en el contexto de un asistente de código. **Ningún agente lee
   `.env.local`.**
2. `SUPABASE_SERVICE_ROLE_KEY` y `OPENAI_API_KEY` **sin** prefijo
   `NEXT_PUBLIC_`. Todo módulo que las use lleva `import "server-only"`.
3. **El navegador nunca habla con Supabase.** Todo acceso a BD va por Route
   Handlers (`app/api/**`) con `getSupabase()` (service role). RLS activado en
   todas las tablas sin políticas.
4. **Sin Supabase Auth ni NextAuth.** Alumno: código de clase + nombre → cookie
   httpOnly con su id. Profesor: `TEACHER_PIN` → cookie httpOnly.
5. **Nunca se ejecuta código del alumno.** Corrección determinista
   (salida, orden, hueco) y, solo en `fix_bug`, con IA.
6. **`solution` nunca sale hacia el cliente** en endpoints de alumno. Las pistas
   no revelan la solución.
7. **Nada de IA falsa.** Prohibido hardcodear respuestas haciéndolas pasar por IA.
8. Toda respuesta de la API: `{ success, data, error }` con `ok()` / `fail()`
   de `lib/api-response.ts`. Toda entrada validada con Zod. Errores claros en
   castellano, sin detalles internos (se loguean con `console.error`).
9. IA con `generateStructured()` de `lib/openai.ts` (Structured Outputs + Zod).
   Rutas con IA: `export const maxDuration = 60`.
10. Sin Server Actions ni trucos de caché de Next (`cacheComponents` está
    desactivado a propósito). Route Handlers + `fetch` con `cache: "no-store"`.
    Panel en vivo: polling cada 3 s, sin Supabase Realtime.
11. Código e identificadores en inglés; textos de la interfaz en castellano.
12. Commits con Conventional Commits. Sin `Co-Authored-By` de asistentes.
13. La documentación (`README.md`, este fichero) se actualiza en el mismo commit
    que el cambio que la afecta.
14. Alcance cerrado: un solo tema (bucles en Python). Nada fuera del alcance sin
    preguntar al equipo.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
