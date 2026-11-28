---
version: 1
slug: "app-teacher-wrapped"
primary_target: "app/teacher/wrapped"
related_targets: ["components/wrapped"]
---

# Codey Wrapped (`/teacher/wrapped/[sessionId]` + the student screen)

Mode: **Experience**. Projected on the classroom screen (1440×900 and 1280×720) and mirrored on every student laptop; phone never.

## Job and audience

When the teacher closes a session, the whole class watches the same full-screen recap at the same time, Spotify Wrapped style, and laughs together. The teacher advances it like slides and can stop to comment; students follow with the 3 s polling. Success: the room reacts on the titles wall and the teacher knows what failed and what to teach next.

## Scope

Nine cards (intro, absurd numbers, kryptonite, anonymous blooper, telepathy, awards, titles wall, superpower, group photo). Cards without data are skipped. A teacher backstage before projecting (AI texts, blooper swap/skip, hide names). Student waiting card while the teacher previews. Group photo downloads as a PNG. Data from `lib/contracts.ts` (`WrappedData`); fixture `wrappedFixture`.

## Decisions a builder must not reinvent

- Mistakes belong to the class or stay anonymous; awards and titles carry names and are always positive.
- Every number comes from `lib/wrapped/compute.ts`; AI only writes the texts, and template texts say so.
- Never the solution; the blooper passed the guard. Tomato and green stay semantic: never a card field.
- Names hidden means no name leaves the server; avatars still come from the name.

## Direction contract

THESIS: The end of class is a show, not a report: one full-bleed colour field per card, one giant fact, Codey's characters as the cast. It refuses the category default of a results table or a dashboard summary.

OWN-WORLD: Codey's world turned up to Drenched: each card owns a field from the character palette (blue, sun, ink, lavender, sky, rose, canvas, topic colour, ground), Figtree at display scale with tight tracking, JetBrains Mono only for the blooper's program, flat characters with stroke faces, stickers as award badges.

STORY: The class sees who was there, laughs at the numbers, owns its shared nemesis, laughs at an anonymous bug, gasps at two classmates who built the same wrong program, cheers the awards, finds itself on the wall, learns what it masters and leaves with a group photo.

FIRST VIEWPORT: Full-screen card; at the top a segmented progress bar (one segment per card); the fact sits left-aligned at 9-16vw; characters fill the field; the teacher's control pill floats bottom-centre (back, next, hide names, end), the student sees "Following your teacher" instead.

FORM: seed: none (pinned) "Nueve tarjetas a pantalla completa, con un dato grande en cada una" + "resumen tipo Spotify Wrapped". Signature move: each card enters with its own authored moment (cast pours in, numbers count up, two characters meet, the wall cascades) behind a clip-path curtain that wipes the next field in.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
