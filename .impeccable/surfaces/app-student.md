---
version: 1
slug: "app-student"
primary_target: "app/student"
related_targets: ["components/student"]
---

# Student screen (`/student`)

Mode: **Operate**. Laptop first (1440×900 down to 1280×720); phone only for joining.

## Job and audience

A Bachillerato student (16–18) on a classroom laptop, mid-lesson, joins with the class code and their name, waits for the teacher, then works through the 3–5 problems the AI picked for the session: building with blocks (Python appears live) or explaining code line by line. Success: they finish a problem by reasoning, not by being handed the answer, and every attempt reaches the teacher's heatmap.

## Scope

One route, `/student`, with four screens: join + waiting, the session cover, the blocks sheet and the explain sheet. Data from `lib/contracts.ts`; `POST /api/evaluations` and `POST /api/explanations` are not merged yet, so development falls back to the `(sample)` fixtures, clearly labelled. Landing files and `docs/` stay untouched.

## States

Loading, join errors (404 unknown code, 409 name taken, 400 validation), welcome back, waiting (session null, polls every 3 s), session closed (back to waiting), evaluating (~2 s), hints always visible and persistent (Codey's after 3 incorrect blocks in a row, the teacher's class-wide or personal), streak warning at 2, solved, offline (banner, work kept locally, retried on reconnect), route missing.

## Decisions a builder must not reinvent

- Free navigation between problems; the order is a suggestion.
- Problem variables are fixed: the Variables palette lists them, no "create variable".
- Blocks are labelled in Python-like English and coloured by category with the topic colours (variables sky, conditionals plum, loops orange).
- Hints never show the solution; explanations never show the reference.
- Tomato and green only mean wrong and right.

## Direction contract

THESIS: The session is a worksheet: every problem is a full-screen sheet and the next one waits one snap away. It refuses the category default of a side-nav dashboard with a cramped editor.

OWN-WORLD: Codey's app world: canvas `#FAFAFA`, white sheets with 1px line and long soft shadow, radius 24, Figtree for the interface and JetBrains Mono for code. Topic colour owns the active tab, the sheet number and the loop blocks; tomato and green only for block status; Codey's hint is an ink card, the teacher's notes are lavender; the student's character in the rail reacts to the sheet in view (calm, worried, stuck, happy, celebrate).

STORY: The student sees where they are in the session at a glance, reads one short statement, builds or explains, gets per-block or per-line feedback within seconds, receives a guiding hint when stuck, and moves on when solved.

FIRST VIEWPORT: Left, a 96px white index rail: Codey badge, the session tab and numbered tabs (type and solved state), the student's character at the bottom. Right, a 72px top bar (topic chip, class, solved count, name), then the current sheet: big topic-coloured number, title, statement and variable chips, status on the right; below, Blockly (toolbox + dotted workspace) beside a 400px column: the sheet's hints (newest open, older ones paged; Codey ink, teacher lavender, "Just for you" solid lavender) and the streak line on top, the Python panel below. The cover is a compact notebook page: a band of the topic's painted texture, the topic tile, title and the problem list. The next sheet's header peeks 72px at the bottom.

FORM: Position 6 of 6 on the ranked list (the worksheet in snap pages), dealt as the lead. seed:ddd7a517165ae2a8. Signature move: scroll-snap paging between whole problem sheets, with the index rail tracking the sheet in view.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
