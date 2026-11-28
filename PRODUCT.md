# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Profesor de Bachillerato** que enseña Python (variables, condicionales,
  bucles) en un aula real. Usa Codey en su portátil, a menudo proyectado en
  clase, para elegir el tema, ver en vivo cómo va el grupo y decidir qué da en
  la próxima clase.
- **Alumnos de Bachillerato** (16–18 años) que empiezan a programar. Resuelven
  los problemas en **portátil u ordenador**; el móvil solo tiene que servir para
  entrar a la clase.

## Product Purpose

Codey es la parte práctica de la clase de programación, tipo Kahoot y sin
logins. El profe elige el tema, la IA elige problemas de un banco preparado,
los alumnos los resuelven construyendo con bloques (y ven el Python a la vez)
o explicando código línea a línea, y se forma en vivo un mapa de calor de la
clase. La IA recomienda qué reforzar; el profe decide. Éxito: el profe ve algo
de su clase que sin Codey no vería y cambia lo que hace en la próxima clase.

## Positioning

No es un tutor 1:1: la unidad es el aula. El mapa de calor por línea de código
y la decisión final del profe son el centro del producto.

## Operating Context

Hackathon HackEPS 2026 (reto JetBrains "No code / Low code"), demo en vivo
ante jurado: profe en portátil/proyector y 2–3 alumnos en sus dispositivos.
Alcance y fases en `docs/PLAN.md` y `docs/ROADMAP.md`.

## Capabilities and Constraints

- Temas: Variables, Condicionales, Bucles (Python).
- Tipos de ejercicio: construir con bloques (Blockly) y explicar código.
- Pistas solo tras 3 bloques incorrectos seguidos; nunca la solución.
- Todo lo que se ve en la página, en inglés (decisión del 28/11/2026).
- Stack: Next.js 16 + Supabase (Postgres) + OpenAI, desplegado en Vercel.

## Brand Commitments

- Nombre: **Codey**. Isotipo oficial de bloques apilados en
  `public/brand/codey-icon-black.svg` (entregado por el equipo el 28/11/2026).
- Referencias visuales vinculantes en `design/inspo/` (8 imágenes): la app
  debe ser muy fiel a ellas y la landing se copia casi al 100 % en
  composición. Decisión del equipo (28/11/2026).

## Evidence on Hand

- No hay testimonios, clientes, métricas ni logos de centros. No se inventan.
- Los datos de demo (25 alumnos simulados de la clase `DEMO01`) son
  sintéticos y se etiquetan como tales.

## Product Principles

1. La IA propone, el profe decide.
2. Enseñar, no resolver: guiar sin dar la solución.
3. El aula es la unidad: lo que el profe ve del grupo manda.
4. Claridad para alguien de fuera sin explicaciones.
