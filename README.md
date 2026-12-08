<p align="center">
  <img src="media/icon.png" width="128" alt="Codey icon">
</p>

<h1 align="center">Codey</h1>

<p align="center">
  Your class, line by line.<br>
  <sub>🥇 1st place · JetBrains Challenge · HackEPS 2026 (Lleida)</sub>
</p>

<p align="center">
  <a href="https://codey-alpha.vercel.app">Live app</a> ·
  <a href="https://devpost.com/software/codey-rnty21">Devpost</a> ·
  <a href="https://github.com/subils/Codey/releases/tag/v1.0">5-minute presentation</a>
</p>

<p align="center">
  <img src="media/hero.webp" width="880" alt="Codey's class heatmap, a hint for a student and an AI recommendation for the teacher">
</p>

Codey is a live Python practice class, Kahoot-style and with no logins. The
teacher picks a topic (variables, conditionals or loops), the AI picks problems
from a prepared bank, and students solve them by building with Scratch-style
blocks while they see the Python, or by explaining code line by line. As they
work, a heatmap shows the teacher which lines the class gets right and where it
gets stuck.

The AI stays in its lane: after three wrong blocks in a row it gives the student
a hint, never the solution, and at the end it recommends what to reinforce. **The
teacher decides** what the next class covers.

## How it works

| Who | What |
| --- | --- |
| Teacher | Creates a class, picks the topic and shares a join code |
| Student | Joins from a laptop or phone, then builds the program with blocks (the Python updates live) or explains existing code line by line |
| Codey | Checks every answer, sends a hint after three misses in a row and never shows the answer |
| Teacher | Watches the heatmap fill in live, sends hints to one student or the whole class, and accepts or ignores the AI's recommendation |
| Everyone | At the end, **Codey Wrapped**: a Spotify Wrapped-style recap the teacher projects and the class follows together |

<table>
  <tr>
    <td><img src="media/devpost/gallery/04-student-blocks.png" alt="A student building a loop with blocks"></td>
    <td><img src="media/devpost/gallery/06-teacher-heatmap.png" alt="The teacher's live heatmap"></td>
  </tr>
  <tr>
    <td align="center"><sub>Student: blocks and the live Python</sub></td>
    <td align="center"><sub>Teacher: the class heatmap</sub></td>
  </tr>
</table>

## Stack

Next.js 16 and React 19 · Supabase (Postgres) · Blockly · OpenAI Structured
Outputs · Tailwind CSS 4 · Vercel. All secrets stay on the server: no
environment variable reaches the browser.

## Run it locally

```sh
git clone https://github.com/subils/Codey && cd Codey
npm install
cp .env.example .env.local   # Supabase, OpenAI, teacher PIN, session secret
npm run dev                  # then open http://localhost:3000/api/health
```

Before the first run, apply the migrations in `supabase/migrations/` and then
`supabase/seed.sql` to a Supabase project. Step-by-step setup, architecture, API
contracts and the problem bank are documented (in Spanish) in
[`DOCUMENTACION.md`](DOCUMENTACION.md).

## Team

Built at HackEPS 2026 by a team of four:

- [**subils**](https://github.com/subils): Next.js, Supabase, Blockly and integration
- [**alex**](https://github.com/AlexMT-dev): the teacher view
- [**david**](https://github.com/lazdev72): the problem bank
- [**palou**](https://github.com/palou45): AI prompts and the presentation

## License

[MIT](LICENSE).
