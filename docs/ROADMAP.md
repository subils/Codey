# Roadmap de Codey

Qui fa què i en quin ordre. El **què** i el **com** (decisions, esquema, API)
són a [`PLAN.md`](PLAN.md). Si es contradiuen, mana `PLAN.md`.

## Objectiu

Una demo que funcioni de punta a punta:

1. El profe tria un tema.
2. 2 o 3 alumnes entren amb el mòbil i resolen problemes.
3. El mapa de calor canvia en directe.
4. La IA recomana.
5. El profe decideix.

## Equip

| Qui | Àrea | Entrega |
| --- | --- | --- |
| **subils** | Next.js, Supabase, Blockly, integració | Base de dades, API d'alumne, pantalla de blocs, deploy |
| **alex** | Vista del professor | Dashboard: triar tema, mapa de calor, recomanacions |
| **david** | Banc de problemes | 18 problemes i catàleg d'errors, revisats |
| **palou** | *Per definir* (proposta: **IA**) | Prompts i rutes d'avaluació, pistes i recomanacions, i guió de la presentació |

> Proposta per a palou: la IA és la peça més delicada i no té amo. Confirmeu-ho
> o canvieu-ho aquí mateix.

## Normes de treball

- **Una branca per persona i tasca** (`alex/heatmap`, `david/banc`…). Es
  treballa amb PR a `main`, i cada PR té la seva URL de prova a Vercel.
- **Primer el contracte, després el codi.** Els tipus de cada endpoint van a
  `lib/contracts.ts` abans d'implementar-lo. Així el frontend avança amb dades
  falses del mateix format mentre l'API no està feta.
- **Claus:** el `.env.local` es passa per un canal privat. Mai a git, mai al
  xat d'un agent. La clau d'OpenAI és només per al producte.
- **Agents a JetBrains Air (criteri 5):**
  - Cadascú fa servir agents a la seva àrea i revisa el que proposen.
  - Captureu les revisions i el que rebutgeu a `docs/proceso/`.
  - En el prompt d'avaluació, demaneu-lo a 2 agents i compareu els resultats.

## Fases

### Fase 0 · Desbloquejar (ara)

- [ ] **subils:** projecte de Supabase. Les claus van al `.env.local` i a
      Vercel, i `/api/health` ha de sortir en verd.
- [ ] **Tots:** WebStorm + Air instal·lats, repo clonat, `npm install`,
      `npm run dev` funcionant.

**Fet quan:** tothom té l'app corrent en local connectada a la base de dades.

### Fase 1 · Base ✅

Feta: Next.js, helpers, Vercel, GitHub i model `gpt-5.5`.

### Fase 2 · Base de dades i banc

- [ ] **subils:** `supabase/migrations/0001_init.sql`, amb l'esquema de
      `PLAN.md`.
- [ ] **david:** el banc en `supabase/bank/*.json`, un fitxer per tema. Per tema:
  - 4 problemes de blocs, amb enunciat i solució línia a línia;
  - 2 problemes d'explicar codi, amb el codi i l'explicació correcta de
    cada línia.
  - Comproveu a mà que cada solució és correcta.
- [ ] **david + palou:** catàleg d'errors típics, uns 6 per tema, amb una
      descripció curta.
- [ ] **subils:** `seed.sql` a partir dels JSON, amb la classe `DEMO01` i 25
      alumnes simulats amb errors realistes.
- [ ] **alex:** esbós en paper del dashboard (què es veu i on).

**Fet quan:** el seed carrega sense errors i `/api/health` diu
`schema: "ok"`.

### Fase 3 · API

- [ ] **subils:** `lib/contracts.ts`, amb tots els tipus de petició i resposta.
      **Va primer.**
- [ ] **subils:** rutes d'alumne: `join`, `student/session`.
- [ ] **alex:** rutes de professor: `teacher/login`, `classes`, `topics`,
      `sessions` (crear i tancar), `heatmap`.
- [ ] **palou:** rutes amb IA:
  - triar problemes en crear una sessió;
  - `evaluations` (blocs), amb el comptador de 3 errors seguits i la pista;
  - `explanations`;
  - `recommendations`.
- [ ] **palou:** comprovació que cap pista contingui una línia de la solució.

**Fet quan:**

- amb el seed, `heatmap` mostra els patrons dels 25 alumnes;
- cap resposta d'alumne conté la solució.

### Fase 4 · Pantalles

- [ ] **subils:** `/` (entrar com a alumne o com a profe).
- [ ] **subils:** `/student`, problemes de blocs:
  - Blockly amb els blocs en castellà;
  - el Python generat al costat;
  - cada bloc marcat segons l'avaluació;
  - la pista quan toca.
- [ ] **subils o palou:** `/student`, problemes d'explicar codi: un camp per
      línia i el feedback de cada línia.
- [ ] **alex:** `/teacher`:
  - triar classe i tema;
  - els problemes triats per la IA i el perquè;
  - el mapa de calor en directe (cada 3 s);
  - alumnes encallats i alumnes que van sobrats;
  - el botó de recomanació i triar el tema següent.

**Fet quan:** un alumne nou entra amb `DEMO01`, posa 3 blocs malament, rep una
pista i el profe ho veu al mapa en menys de 5 s.

### Fase 5 · Poliment i presentació

- [ ] **alex + subils:** disseny visual. Una persona de fora de l'equip prova
      l'app sense explicacions i apuntem on s'encalla.
- [ ] **palou:** guió de demo de 3 minuts i diapositives. Cal explicar com
      cada pantalla **ensenya en lloc de resoldre**, tant per a l'alumne com
      per al profe.
- [ ] **david:** dades de la demo preparades i un assaig amb 3 mòbils.
- [ ] **subils:** README final i comprovació que cap clau surt a
      `.next/static`.

**Fet quan:** hem fet la demo sencera dues vegades sense que res falli.

## Si anem justos, retallem en aquest ordre

1. Problemes d'explicar codi: ens quedem només amb els de blocs.
2. Memòria entre sessions: ens quedem només amb el mapa de la sessió.
3. Alumnes encallats i sobrats al dashboard.

**No es retalla mai:** blocs + avaluació amb IA + pista + mapa de calor +
recomanació + decisió del profe. Això és la demo.
