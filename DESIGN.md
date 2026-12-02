---
name: Codey
description: Práctica de programación en clase, con personajes geométricos, color de juguete y calma de producto.
colors:
  ground: "#F8F4F2"
  surface: "#FFFFFF"
  surface-sunk: "#F1ECE9"
  canvas-app: "#FAFAFA"
  line: "#E7E1DD"
  ink: "#161616"
  ink-soft: "#5E5853"
  ink-faint: "#8F8883"
  pink: "#FFA6D5"
  rose: "#FF6FB5"
  plum: "#9A62C8"
  lilac: "#B48ADB"
  sky: "#19A7FF"
  blue: "#0B63F3"
  forest: "#0A8A43"
  green: "#12A957"
  tomato: "#FF5A1E"
  orange: "#FF7A00"
  amber: "#FF9E0C"
  sun: "#FFC40D"
  pastel-lavender: "#C3CBF6"
  pastel-sky: "#B2DDF6"
  pastel-mint: "#C6EBCF"
  pastel-lime: "#DDF6AE"
  pastel-pink: "#F9CDE5"
  pastel-lilac: "#DCD0FA"
  topic-variables: "#19A7FF"
  topic-conditionals: "#9A62C8"
  topic-loops: "#FF7A00"
  heat-wrong: "#FF5A1E"
  heat-right: "#12A957"
  line-strong: "#D9D2CD"
  topic-variables-soft: "#E3F4FF"
  topic-variables-ink: "#0A5E99"
  topic-conditionals-soft: "#F1E8FA"
  topic-conditionals-ink: "#6A3BA6"
  topic-loops-soft: "#FFF1E3"
  topic-loops-ink: "#A64F00"
  status-wrong-soft: "#FFF0EA"
  status-wrong-pill: "#FFE6DC"
  status-wrong-ink: "#A3330B"
  status-right-soft: "#E3F6EA"
  status-right-ink: "#0A6B36"
  status-partial-soft: "#FFF1D6"
  status-partial-ink: "#8A5300"
  solved-field: "#FDE8F3"
typography:
  display-serif:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  display-sans:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  heading:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  small:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
  sheet-number:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "4rem"
    fontWeight: 600
    lineHeight: 0.9
    letterSpacing: "-0.05em"
  sheet-title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  statement:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  class-code:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.28em"
  sticker:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.04em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
rounded:
  sm: "10px"
  snug: "12px"
  md: "14px"
  tile: "16px"
  pane: "18px"
  field: "20px"
  lg: "24px"
  xl: "32px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
  2xl: "96px"
  bar: "72px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "14px 24px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "12px 20px"
    height: "44px"
  nav-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "6px 6px 6px 16px"
    height: "52px"
  sticker:
    backgroundColor: "{colors.pastel-lime}"
    textColor: "{colors.ink}"
    typography: "{typography.sticker}"
    rounded: "{rounded.pill}"
    padding: "16px 28px"
  feature-card:
    backgroundColor: "{colors.pastel-lavender}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "40px 32px 0"
  app-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.small}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
  index-rail:
    backgroundColor: "{colors.surface}"
    width: "96px"
  rail-tab:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.tile}"
    width: "56px"
    height: "64px"
  rail-tab-active:
    backgroundColor: "{colors.topic-variables}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
  top-bar:
    backgroundColor: "{colors.canvas-app}"
    textColor: "{colors.ink-soft}"
    height: "{spacing.bar}"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "28px 32px 24px"
  python-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.pane}"
    width: "400px"
  hint-card:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.tile}"
    padding: "16px"
  teacher-note:
    backgroundColor: "#F3F5FE"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    padding: "12px 16px 16px"
  teacher-note-personal:
    backgroundColor: "{colors.pastel-lavender}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    padding: "12px 16px 16px"
  solved-card:
    backgroundColor: "{colors.solved-field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    padding: "16px"
  status-pill-right:
    backgroundColor: "{colors.status-right-soft}"
    textColor: "{colors.status-right-ink}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
  status-pill-partial:
    backgroundColor: "{colors.status-partial-soft}"
    textColor: "{colors.status-partial-ink}"
    rounded: "{rounded.pill}"
    padding: "0 9px"
  status-pill-wrong:
    backgroundColor: "{colors.status-wrong-pill}"
    textColor: "{colors.status-wrong-ink}"
    rounded: "{rounded.pill}"
    padding: "0 9px"
  variable-chip:
    backgroundColor: "{colors.topic-variables-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "8px"
    padding: "3px 9px"
  join-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "40px"
    width: "440px"
  class-code-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.class-code}"
    rounded: "{rounded.md}"
    height: "64px"
---

# Design System: Codey

## Overview

Codey vive entre dos mundos de las referencias (`design/inspo/`) y los une con
una sola regla: **calma de producto en la estructura, juguete en los
personajes.**

- **Juguete:** personajes geométricos planos con caras de trazo negro
  (`01-personajes-emociones`), stickers en forma de píldora inclinados
  (`07-landing-hero-serif-stickers`) y un racimo de formas de colores en la
  cabecera (`05-landing-hero-ilustracion`). Color saturado, alegre, de
  Bachillerato sin ser infantil.
- **Producto:** fondo claro casi blanco, tipografía grande y limpia, mucho
  aire, navegación en píldora flotante (`06`, `07`), tarjetas pastel con un
  trozo de interfaz real asomando (`03`) y un dashboard blanco y ordenado
  (`08`).

Tema claro único: Codey se usa en aulas iluminadas y se proyecta; el claro
se lee mejor desde la última fila.

Fidelidad: la composición de la landing se copia casi al 100 % de `05`, `06`
y `07`, y el dashboard del profe sigue `08`. **Se copia la composición, el
ritmo y el lenguaje; nunca el arte ni las marcas ajenas.** Los personajes, la
ilustración de cabecera y los avatares son dibujos propios de Codey en este
estilo.

## Colors

Estrategia: neutros cálidos de base y una paleta de juguete completa que solo
vive en personajes, stickers, temas y el mapa de calor.

### Primary

- **Tinta** (`ink`): todo el texto principal, el botón primario y los trazos
  de las caras de los personajes. Casi negro, nunca negro puro.

### Secondary

- **Paleta de personajes** (`pink` … `sun`, 12 colores sacados de `01`):
  rellenos planos de personajes, stickers y la ilustración de cabecera. Un
  personaje = un color plano, sin degradados.
- **Pasteles** (`pastel-*`): campos de las tarjetas de sección (`03`) y de los
  stickers (`07`).

### Tertiary

- **Colores de tema:** Variables = cielo (`topic-variables`), Condicionales =
  ciruela (`topic-conditionals`), Bucles = naranja (`topic-loops`). Se repiten
  en la tarjeta del tema, en su personaje y en los bloques de Blockly de ese
  tema.
- **Variables de tema en la app del alumno** (`components/student/visuals.tsx`,
  `topicStyle()`): la raíz de la hoja de trabajo define `--topic` (el color),
  `--topic-soft` (tinte claro: `topic-*-soft`), `--topic-ink` (texto oscuro
  sobre el tinte: `topic-*-ink`) y `--topic-on` (texto sobre el color pleno).
  `--topic-on` es tinta sobre cielo y naranja y blanco sobre ciruela, para
  llegar a 4,5:1. Toda pieza que lleve el color del tema lee estas variables,
  nunca un hex fijo.
- **Bloques de Blockly** (`BLOCK_COLOURS` en `lib/blockly/blocks.ts`, motor
  del equipo): un color por familia de bloque. Variables (`set … to` y la
  variable) en cielo (`sky`, #19A7FF), valores (números, texto y aritmética)
  en rosa intenso (`rose`, #FF6FB5), lógica (`if`, `if/else` y comparaciones)
  en ciruela (`plum`, #9A62C8), bucles (`for`, `while`) en naranja
  (`orange`, #FF7A00) y salida (`print`) en tinta suave (`ink-soft`,
  #5E5853). Un solo color por bloque: los tonos secundario y terciario los
  deriva Blockly.
- **Mapa de calor:** fallos en tomate (`heat-wrong`) y aciertos en verde
  (`heat-right`). La intensidad es la frecuencia: el fondo de la línea mezcla
  el color con la superficie del 14 % (pocos) al 100 % (todos), con una curva
  (potencia 0,8) que levanta los valores medios. Una línea que acierta toda
  la clase es el verde pleno y vivo; el texto es siempre tinta (5,9:1 sobre
  el verde pleno, 5,8:1 sobre el tomate pleno). En la vista de un alumno, una
  línea bien o mal es el color pleno y "casi" es un tomate claro.
- **Tintes de estado** (pantalla del alumno): cada estado es una pareja de
  fondo claro y texto oscuro, nunca el color saturado como texto.
  - Mal: fondo `status-wrong-soft` en líneas y avisos, `status-wrong-pill` en
    las píldoras ("Not right yet", "Not yet"), texto `status-wrong-ink`.
  - Bien: fondo `status-right-soft` y texto `status-right-ink` ("Solved",
    "Right"). Las insignias redondas de resuelto son verde pleno con check
    blanco.
  - Casi: fondo `status-partial-soft` y texto `status-partial-ink`
    ("Almost", solo en las explicaciones).
- **Campo de resuelto** (`solved-field`): rosa muy claro de la tarjeta
  "Solved!", junto a la flor rosa (`rose`).

### Neutral

- **Suelo** (`ground`): fondo de la landing, blanco roto rosado de `01`.
- **Lienzo de la app** (`canvas-app`) y **superficie** (`surface`): dashboard
  y tarjetas de `08`.
- **Línea** (`line`): bordes finos de 1px. **Línea marcada** (`line-strong`)
  para el borde al pasar el ratón y las barras de desplazamiento de Blockly; la
  rejilla de puntos va en `line`. **Tinta suave** (`ink-soft`) para
  subtítulos y **tinta tenue** (`ink-faint`) solo para metadatos, nunca para
  texto que hay que leer.

### Named Rules

**The Semantic Colors Rule.** Tomate y verde están reservados al mapa de
calor y al estado de los bloques, líneas y problemas (mal / bien). Ningún
adorno los usa.

**The Topic Variable Rule.** En la app, el color del tema llega siempre por
`--topic`, `--topic-soft`, `--topic-ink` y `--topic-on`; el texto sobre el
color pleno usa `--topic-on` y nunca blanco por defecto.

**The One Shape One Color Rule.** Cada personaje es una forma con un único
color plano y una cara negra. Sin sombras, sin degradados, sin contorno.

## Typography

**Figtree en toda la página** (landing y app): sans geométrica y amable, de
peso variable. El titular del hero usa un peso intermedio (560) con tracking
muy cerrado. **JetBrains Mono** se reserva para el código Python (panel de Python,
mapa de calor, código a explicar, chips de variables) y los stickers. Los
bloques de Blockly llevan sus etiquetas en Figtree (tema `codeyTheme`). (Se probó Onest el
28/11/2026 y el equipo volvió a Figtree.)

### Hierarchy

- **Display** (`display-sans`): titular del hero, de 2,9 a 5,75rem (5,6vw), con
  peso 560, tracking de -0,045em e interlineado 1.
- **Display serif** (`display-serif`): en desuso. Se mantiene la clave por
  compatibilidad, pero también es Figtree.
- **Heading** (`heading`): títulos de tarjeta y de pantalla de la app.
- **Body** (`body`): texto corrido, con un máximo de 65 caracteres por línea.
- **Small** (`small`): etiquetas, chips y metadatos.
- **Sticker** (`sticker`): mayúsculas en las píldoras inclinadas.
- **Code** (`code`): todo el Python.
- **Número de hoja** (`sheet-number`): el número grande de cada problema, en
  el color del tema y con cifras tabulares.
- **Título de hoja** (`sheet-title`) y **enunciado** (`statement`, 66
  caracteres como máximo): cabecera de cada problema.
- **Código de clase** (`class-code`): el campo de la tarjeta de entrada, en
  mayúsculas, cifras tabulares y espaciado de 0,28em. El build lo escribe en
  Figtree, no en JetBrains Mono como decía la sección de campos.

### Named Rules

**The One Face Rule.** La interfaz solo usa Figtree. Una segunda familia solo
entra para el código (JetBrains Mono).

## Layout

- **Landing:** columna central de 1200px como máximo, todo centrado como en
  `05`, `06` y `07`. Navegación en píldora flotante, centrada arriba. El hero
  es un panel redondeado (`rounded.xl`) sobre el suelo, con la ilustración en
  la mitad superior y el titular, el subtítulo y el CTA en la inferior. Los
  stickers caen inclinados en el borde inferior del primer viewport.
- **Hero construido (`components/landing/hero.tsx`):** el paisaje y el texto
  de `06` en una tarjeta como la de Catalis: margen blanco de 0,75rem y radio
  de 2rem (1,5rem por debajo de 992px), con una insignia translúcida, el
  titular, un subtítulo de 2 líneas, la CTA en píldora blanca más una CTA de
  texto, y una flecha ↓ que flota suavemente como indicador de scroll. Las
  flechas de las CTA son ↗, como la de "Enter code".
- **Caja para entrar a clase (`components/landing/hero-join.tsx`):** al
  pulsar "Join a class" o "Enter code", la píldora pasa de 46px de alto a 64px
  y hasta 460px de ancho (650ms, curva con un poco de rebote). Dentro hay un
  input de 19px y un botón #1d1d1d ("Enter" y después "Join"). Debajo hay una
  pista en una cápsula translúcida, como la insignia. Solo mientras se
  escribe el código, siete personajes pequeños (18-30px) rodean la caja de
  forma desordenada, girados y asomando por detrás de sus bordes. Aparecen
  escalonados 50ms, con escala y giro con rebote
  (`cubic-bezier(0.34,1.56,0.64,1)`), y luego flotan. Su posición va en % del
  ancho de la caja, así que la composición la sigue en móvil. Se hace con
  estilos inline y la Web Animations API, sin CSS global. Con un error la caja
  tiembla y las caras pasan a `stuck`; al entrar, el botón se pone verde.
- **Navbar (`components/landing/navbar.tsx`):** basada en
  catalis-temlis.webflow.io. Es fija y está formada por una franja blanca de
  0,75rem y una "muesca" blanca centrada (radio inferior de 1,5rem) unida a la
  franja por dos esquinas invertidas de 24px.
  - **The Even Rhythm Rule:** margen interior de 8px a la izquierda del logo
    y a la derecha del botón; 28px del logo al primer enlace, entre enlaces y
    del último enlace al botón; logo y botón con la misma altura (44px).
  - Enlaces a las secciones de la landing: How it works, Topics, For
    teachers y Contact. Son de 15px, en #4c4c4c al 80 %, y pasan a opacidad 1
    en 0,3s. El de la sección que está a la vista (`aria-current="location"`)
    va en #131313 al 100 %.
  - **Scroll (IX2 "Navbar Spacer" de Catalis):** la franja de 12px se pliega
    durante el primer 5 % del scroll de la página, con suavizado. La muesca
    sube hasta el borde superior y vuelve a bajar al volver arriba. Se hace
    con un `translate` de toda la barra (sin layout); con reduced motion va
    sin suavizado.
  - CTA **"Enter code"** (en Codey se empieza introduciendo el código de
    clase): píldora #1d1d1d con flecha ↗. No navega: sube hasta el hero y
    abre la caja para entrar a clase. Al pasar el ratón, el texto rueda
    hacia arriba y la píldora crece a 1,05 (500ms `outQuad`). Está hecha con
    utilidades de Tailwind, sin CSS global.
  - Al cargar, cada elemento pasa de escala 0 a 1, escalonado desde el centro
    en 0,5s (`sine.out`).
  - Por debajo de 992px aparece una hamburguesa (rayas de 2px) que se
    convierte en X y abre un panel redondeado con sombra suave; el panel
    incluye el CTA. Por debajo de 768px se ocultan las esquinas, la muesca
    ocupa el 75 % del ancho y el CTA solo está en el panel.
  - Logo: el isotipo en un disco oscuro (`CodeyBadge`), de 44px.
- **Secciones:** titular centrado, subtítulo en tinta suave y una fila
  de 3 tarjetas pastel (`03`), con mucho aire entre secciones (`spacing.2xl`).
- **App del profe (`08`):** barra lateral blanca de 260px, lienzo central y
  panel de información de 300px a la derecha. En pantallas medianas, el panel
  derecho se pliega.
- **Pantalla del alumno (`/student`, construida):** una hoja de trabajo.
  Sobre el lienzo `canvas-app`, a la izquierda un **raíl índice** blanco de
  96px (logo `CodeyBadge`, la pestaña de la sesión, una pestaña numerada por
  problema y el personaje del alumno abajo) y a la derecha una **barra
  superior** de 72px (chip de tema, clase, "N of M solved" y nombre).
  - Debajo, una columna con **scroll-snap** vertical: la portada de la sesión
    y cada problema son una **hoja** de altura `100dvh − 144px` (mínimo
    560px), de modo que la cabecera de la hoja siguiente asoma 72px abajo.
    Las hojas se separan 14px. El raíl sigue la hoja visible (la más cercana
    a la posición del scroll) y salta entre hojas (ver "Navegación entre
    hojas").
  - **Portada (compacta, tipo página de cuaderno):** una banda de 72-112px
    (`clamp(72px, 11dvh, 112px)`) con la textura pintada del tema a todo el
    ancho de la hoja; debajo, una columna centrada de 1000px como máximo con
    la baldosa del tema (96px, radio 24px, glifo blanco al 54 %, anillo blanco
    de 4px y sombra suave) montada medio fuera de la banda, el título del tema
    (32-44px), una línea con el saludo, la CTA "Start problem 1" a la derecha
    y la lista de problemas justo debajo.
  - **Hoja de bloques:** cabecera (número, título, enunciado, chips de
    variables y estado a la derecha) y, debajo, Blockly (paleta plana a la
    izquierda, unos 200px sobre blanco, y espacio de trabajo `canvas-app`)
    junto a una columna de 320 a 400px con 16px de separación: arriba las
    pistas y el aviso de racha (a la altura de los ojos, junto a los bloques)
    y debajo el panel de Python, que ocupa el resto.
  - **Hoja de explicar:** las notas del profe bajo el enunciado y filas de 3
    columnas (número de 28px, la línea de código en 5/12 y el campo de
    explicación en 7/12) separadas por filetes. Abajo, una franja con el envío
    o el resultado.
  - **Entrada y espera:** centradas en el lienzo, bajo una barra de 72px con
    el logo. Tarjeta de entrada de 440px como máximo; la espera es una columna
    de 520px como máximo.
  - **Móvil (< 768px):** solo entrada, espera y portada. Sin raíl ni snap,
    las hojas de problema se ocultan y la portada pide abrir Codey en un
    portátil.
- Espaciado en múltiplos de 4px; más aire encima de un titular que debajo.

## Elevation & Depth

Profundidad suave y física, nunca dura:

- **Tarjetas de la app:** borde de 1px en `line` y una sombra larga y difusa
  (desplazamiento vertical de 12px, desenfoque de 32px y tinta al 10 %).
- **Tarjetas de carpeta (`08`):** relleno con un degradado vertical muy leve
  de superficie a `surface-sunk`, como objetos blandos. La activa se rellena
  de su color de tema.
- **Tarjetas pastel (`03`):** sin borde. El trozo de interfaz que asoma lleva
  sombra suave y se corta por el borde inferior de la tarjeta.

- **Hojas del alumno y tarjeta de entrada:** la sombra suave (`shadow-soft`)
  con borde `line`. Las filas de la lista de la portada solo la ganan al pasar
  el ratón. El aviso flotante de desconexión usa la sombra alta
  (`shadow-lift`).
- **Paneles dentro de una hoja** (Blockly, Python): planos, solo borde de 1px.

**The Soft Shadow Rule.** Toda sombra tiene desplazamiento y desenfoque
amplio. Nada de sombras duras desplazadas ni halos de color. La única
excepción es el halo tomate de un bloque incorrecto: es una marca de estado,
no una sombra.

## Shapes

- **Radios:** botones `md` (14px); tarjetas `lg` (24px); el panel del hero
  `xl` (32px); navegación, stickers y botones secundarios en píldora.
- **Radios de la app del alumno:** hoja `lg` (24px); baldosa del tema de la
  portada 24px (22px en móvil); paneles de Blockly y Python `pane` (18px); pestañas del raíl, filas
  de problema, pista y tarjeta de resuelto `tile` (16px); casillas de número,
  líneas de código a explicar y avisos `snug` (12px); chip de tema `sm`
  (10px). Las píldoras de estado van en `pill`.
- **Personajes:** círculo, flor de 4 lóbulos, hexágono, triángulo
  redondeado, cuadrado redondeado, forma de nube apilada y cuarto de círculo,
  como en `01`. Esquinas siempre suavizadas. Las caras se dibujan con un trazo
  negro redondeado de unos 2,5px a tamaño de 64px: ojos cerrados (calma),
  ojos abiertos con pupila (atención) o espiral (confusión).

## Components

### Buttons

- **Primario:** fondo de tinta, texto blanco y radio de 14px (CTA de `05`).
  Un solo primario por vista.
- **Secundario:** píldora blanca con borde fino y una flecha a la derecha
  ("Join a class →", de `06`), o un enlace de texto sin caja ("I'm a
  teacher").

### Chips

Etiquetas pequeñas con un punto de color y un borde fino (tags de `08`): tema,
estado del alumno o malentendido. En el dashboard del profe, el chip de tema
lleva en vez del punto una baldosa de 16px con el arte del tema
(`TopicTile`).

### Cards / Containers

- **Tarjeta pastel de sección (`03`):** campo pastel, titular centrado,
  subtítulo de dos líneas y una captura real de Codey asomando por abajo
  (bloques, mapa de calor, recomendación).
- **Tarjeta de tema (`02`):** vertical, con un fondo pintado con textura en el
  color del tema, el personaje o glifo del tema en blanco en el centro, y el
  nombre y la descripción abajo a la izquierda en blanco.
- **Tarjeta de tema del profe** (`components/teacher/topic-card.tsx`): tarjeta
  de galería tipo Notion de 300px de alto. Arriba, una portada (56 %) con la
  textura pintada del tema y su glifo blanco grueso de la landing
  (`components/brand/topic-art.tsx`); abajo, el nombre (19px), los problemas
  en la sesión y el porcentaje resuelto. La del tema actual se llena entera
  de su textura (la portada crece en 500ms), con una sombra suave de negro
  abajo y **todo el texto en blanco**, y lleva la píldora blanca "Now"; la
  anterior, "Before". Al pasar el ratón la tarjeta (no el enlace) sube 3px y
  la textura y el glifo crecen un poco.
- **Arte de tema pequeño** (`TopicTile` en `components/teacher/ui.tsx`): la
  misma textura y glifo en una baldosa redondeada. 16px en los chips de tema,
  28-48px en la recomendación y 64px en la cabecera de un tema.
- **Tarjeta de app (`08`):** blanca, con borde fino y sombra suave.

### Inputs / Fields

Campos altos (48px), fondo de superficie, borde fino y radio de 14px. Al
enfocar, un anillo de 2px en tinta. El código de clase va en mayúsculas y con
espaciado amplio ("DEMO01"); en la tarjeta de entrada construida es un campo
de 64px con el estilo `class-code` (Figtree). Con error, el borde pasa a
tomate y el mensaje aparece en una caja `status-wrong-soft` con texto
`status-wrong-ink`. Los campos de explicación (hoja de explicar) siguen la
misma regla con radio de 12px y 46px de alto mínimo.

### Navigation

Píldora blanca flotante (`06`, `07`): logo a la izquierda, 3 o 4 enlaces y
un botón negro en píldora a la derecha ("Entrar"). En la app, la barra lateral
de `08`.

### Logo

**Isotipo oficial** (lo entregó el equipo el 28/11/2026): bloques de código
apilados que encajan entre sí, monocromo.

- **Fuente de verdad:** `public/brand/codey-icon-black.svg` (viewBox de
  178×190). Hay versión blanca en `public/brand/codey-icon-white.svg`.
- **Componentes** (`components/brand/codey-mark.tsx`):
  - `CodeyMark`: el isotipo en `currentColor`.
  - `CodeyBadge`: el isotipo blanco en un disco oscuro. Es el logo de la
    navbar, con el formato de Catalis.
  - `CodeyLogo`: el isotipo con la palabra "Codey" en Figtree seminegrita.
- **Favicon:** `app/icon.svg` es negro y pasa a blanco en modo oscuro.
  `app/apple-icon.png` es de 180×180, en negro sobre blanco.
- **Reglas:** el isotipo siempre va en un solo color: tinta sobre claro,
  blanco sobre oscuro. No se recolorea por partes, no se deforma (se respeta
  la proporción 178:190) y nunca se sustituye por `</>` ni por llaves.

### Personajes de estado (signature)

La paleta de emociones de `01`, convertida en el estado de cada alumno en el
dashboard del profe:

- **Concentrado:** ojos cerrados y sonrisa, lila.
- **Encallado** (racha de fallos o muchas pistas): ojo en espiral, hexágono
  azul.
- **Va sobrado:** ojos mirando hacia arriba, círculo bosque.
- **Lo ha resuelto:** sonrisa amplia, flor rosa.

También son los avatares de los alumnos al entrar, tipo Kahoot. **Mismo
nombre, mismo personaje:** `avatarFor()` (`components/student/visuals.tsx`)
hace un hash del nombre (minúsculas, sin espacios en los extremos) sobre 8
avatares fijos de forma y color (nube lila, círculo rosa, cuadrado redondeado
cielo, cuarto de círculo sol, flor rosa intenso, hexágono azul, círculo ámbar
y cuadrado redondeado ciruela). Los personajes de la app están en ese mismo
fichero (`Character`, cara de trazo de 2,6px en un lienzo de 64px). Los avatares
3D de `04` son una referencia de personalidad: no se usan sus imágenes. Si
algún día hay avatares 3D, serán un modelado propio.

**Personaje del alumno** (`components/student/mood-avatar.tsx`): el avatar
del alumno abajo del raíl cambia según la hoja en vista (cada hoja informa de
su estado al raíl):

- **calm** (trabajando): ojos cerrados y sonrisa.
- **worried** (2 bloques mal seguidos, o una explicación con "Not yet"):
  ojos abiertos mirando abajo, cejas levantadas por dentro y boca ondulada;
  el cuerpo se inclina -6°.
- **stuck** (Codey acaba de mandar una pista, hasta el siguiente bloque bien):
  la cara de confusión con espiral; se inclina 8°.
- **happy** (el problema en vista está resuelto): la sonrisa abierta; salta
  una vez.
- **celebrate** (todos resueltos): salta dos veces y suelta tres destellos de
  4 puntas (sol, rosa y cielo) que parpadean tres veces y se quedan.

Transiciones: las caras se cruzan con un parpadeo (la que sale se aplasta en
vertical al 25 % mientras se funde, la que entra se abre 80ms después), el
cuerpo se inclina con un muelle suave (550ms) y da un pequeño aplastamiento
en cada cambio. Con reduced motion, todo es instantáneo. El nombre accesible
dice el estado ("You, Sofia Martínez: a bit worried").

### Stickers

Píldoras pastel con texto en mayúsculas de JetBrains Mono y un icono de
trazo, inclinadas entre -12° y 12° y apiladas en el borde del hero (`07`). El
contenido es del mundo de Codey: `VARIABLES`, `IF / ELSE`, `FOR I IN RANGE`,
`HEATMAP`, `HINTS`, `THE TEACHER DECIDES`.

### Mapa de calor

Cada línea de la solución, en JetBrains Mono, sobre un fondo cuya intensidad
de tomate (fallos) o verde (aciertos) refleja cuántos alumnos la fallan o la
aciertan (del 14 % al color pleno; ver "Colors"). A la derecha, el porcentaje
y una fila de mini personajes de los alumnos afectados (se ocultan en móvil
para dejar sitio al código). La leyenda de la vista de clase es una escala
(de claro a pleno) de cada color; la de un alumno, los dos colores plenos. Al
cambiar un dato con el polling, el fondo pasa al nuevo tono en 700ms, sin
parpadeo.

### Iconos

Una sola familia de iconos de trazo dibujada por Codey
(`components/student/visuals.tsx`): rejilla de 16px, trazo de 1,6 en
`currentColor`, extremos y uniones redondeados, sin rellenos. Se usan a 14-20px
(flechas, chevrones, check, bombilla, bocadillo de nota, persona,
desconexión, reintentar, bloques, líneas, zoom).

**Temas en la app del alumno:** siempre el arte compartido
`components/brand/topic-art.tsx` (`TopicArt`: la textura pintada y el glifo
blanco de las tarjetas de "Topics" de la landing), nunca un glifo de trazo:
banda y baldosa de la portada, pestaña "session" del raíl (baldosa de 24px,
radio 7px) y chip de la barra superior (baldosa de 20px, radio 6px).

### Raíl índice y barra superior (app del alumno)

- **Pestaña del raíl:** 56×64px, radio de 16px, borde `line` sobre blanco,
  con el número (20px, seminegrita, cifras tabulares) o la baldosa del tema y
  una etiqueta de 11px debajo ("session", "blocks", "explain"). Al pasar el
  ratón, borde `line-strong` y texto tinta.
- **Activa:** rellena del color del tema, texto `--topic-on` y una sombra
  neutra de tinta (`0 12px 24px -12px`, tinta al 35 %), nunca teñida del
  tema.
- **Resuelta:** insignia verde de 20px con check blanco en la esquina
  superior derecha, con un anillo blanco de 2px. Entra con `pop`.
- **Pista nueva sin ver:** si llega una pista (p. ej. una nota del profe con
  el refresco de la sesión) a un problema que no está a la vista, su pestaña
  lleva una insignia de tinta de 20px con la bombilla en la esquina superior
  izquierda (y ", new hint" en su nombre accesible) hasta que se abre.
- **Personaje del alumno:** abajo del raíl, 48px, reacciona a la hoja en
  vista (ver "Personaje del alumno").
- **Barra superior:** chip de tema (30px de alto, radio de 10px, baldosa del
  tema de 20px) y metadatos de 14px en tinta suave con la cifra clave en
  tinta.

### Hoja (signature)

Cada problema es una hoja blanca (`sheet`) que encaja al hacer scroll. La
cabecera lleva el número grande en el color del tema, el título, el
enunciado en tinta suave y, a la derecha, el estado en vivo (`role="status"`):
"Checking your blocks…" con spinner, "Building…", "Checked: …", "Solved" en
verde oscuro o el error en `status-wrong-ink` con un botón "Retry" en píldora.
La columna del estado tiene un ancho fijo de 340px (alineada a la derecha):
el texto cambia cada pocos segundos y no debe mover el enunciado. Una hoja
resuelta añade la píldora "Solved" junto al título (entra con `pop`). El
título (`h2`, `tabIndex=-1`) recibe el foco cuando un botón lleva a la hoja.

- **Chips de variables:** "Your variables" y cada nombre en JetBrains Mono de
  13px sobre el tinte de variables, radio de 8px.
- **Portada:** banda y baldosa del tema (`TopicArt`) y lista de problemas:
  filas blancas de radio 16px con una casilla de 40px (número en
  `--topic-soft` / `--topic-ink`, o verde con check si está resuelto),
  título, tipo con icono, "· N hints" con la bombilla si el problema tiene
  pistas y flecha. Debajo, en tinta tenue: "Scroll, use the numbers on the
  left or press Page Down to move between problems."

### Navegación entre hojas

Pestañas del raíl, la CTA de la portada, las filas de la lista, "Next
problem" y Re Pág / Av Pág pasan todos por `goTo()`
(`components/student/worksheet.tsx`):

- Scroll suave de la columna (nunca de la página; sin `scrollIntoView`), o
  instantáneo con reduced motion. Lenis no interviene: la columna es un
  scroller anidado (`allowNestedScroll`).
- Durante un viaje programado el raíl marca ya el destino (no parpadea por
  las hojas que cruza) y no se monta nada por el camino. El viaje acaba al
  llegar a su hoja (o a los 2,5 s, o si el alumno toma el control con rueda,
  dedo o teclado).
- En reposo (`scrollend` o 140ms sin scroll) la hoja más cercana pasa a
  activa (`aria-current="step"` en su pestaña), su Blockly se monta y, si lo
  pidió un botón (CTA, filas, "Next problem", Av Pág), el foco va a su
  título sin mover el scroll (`preventScroll`).
- Con el foco en el raíl, ↑ ↓ Inicio Fin mueven el foco entre pestañas
  (Intro o Espacio abre la hoja). Av Pág / Re Pág fuera de campos de texto y
  de Blockly pasan de hoja.

### Blockly

- **Motor del equipo** (`lib/blockly/`, Blockly 13): bloques en
  `blocks.ts`, paleta y tema en `toolbox.ts`, generador en `generate.ts`,
  clases de estado en `status.ts` y variables cerradas en `variables.ts`. La
  pantalla del alumno (`components/student/blocks-workbench.tsx` y
  `blockly.css`) solo añade el guardado local, los controles dibujados y las
  marcas de evaluación; no define bloques propios.
- **Bloques:** etiquetas en inglés que se leen como el Python que generan
  (`set … to`, `for … in range( , )`, `if`, `else`, `while`, `print`),
  renderizador `zelos` y tema `codeyTheme` (Figtree, peso 600, 12px). Las
  variables se eligen de un desplegable con los nombres del problema; no hay
  "crear" ni "renombrar".
- **Generador fiel al banco:** sangría de 4 espacios, `total = total + i`
  (no hay bloque `+=`), comillas dobles y `range(a, b)` con los dos límites.
  Un hueco vacío sale como `___`, y el panel de Python lo pinta en la píldora
  `surface-sunk`.
- **Paleta:** un flyout plano por tema (sin categorías ni cuadrados de
  color), sobre blanco con un filete `line` a la derecha. Los temas se
  suman: condicionales añade `if/else` y comparaciones; bucles, `for` y
  `while`. Los huecos de número llegan con un 0 editable.
- **Espacio de trabajo:** `canvas-app`, rejilla de puntos de 24px en `line`
  sin ajuste (`snap: false`), marcador de inserción en tinta al 20 % y
  escala inicial 0,78.
- **Controles de la pantalla:** sin papelera ni sprites de zoom de Blockly
  (los medios se sirven de `public/blockly-media`). Abajo a la derecha, una
  columna dibujada de 36px con acercar, alejar y encajar (radio 12px, borde
  `line`, `shadow-soft`) y, a su lado, la nota en tinta tenue de 12px "To
  delete a block, drag it back to the palette."

### Marcas de evaluación de bloques

`applyBlockStatuses` (`lib/blockly/status.ts`) pone en cada bloque la clase
`codey-block--ok`, `codey-block--incorrect` o `codey-block--unnecessary`; la
pantalla dibuja encima las marcas dentro del grupo SVG del bloque, para que se
muevan con él.

- **Bien:** insignia verde de 20px con check blanco a 10px a la derecha del
  bloque.
- **Mal:** el contorno del bloque pasa a blanco (3px), se rodea de un halo
  tomate de 10px (una copia del contorno detrás del bloque) y lleva la píldora "Not right yet" (`status-wrong-pill` /
  `status-wrong-ink`, 24px de alto, 12px seminegrita).
- **Sobra:** relleno al 45 %, contorno discontinuo en tinta tenue, texto al
  70 % y la píldora blanca con borde "Not needed" en tinta suave.

### Panel de Python

Cabecera de 48px ("Your Python", "made from your blocks") y el código en
JetBrains Mono de 15px con interlineado 1,75. Cada línea hereda el estado de
su bloque: punto verde en el margen si está bien; fondo `status-wrong-soft`,
punto tomate con anillo y "Not right yet" si está mal; texto en tinta suave
(nunca tenue: hay que leerlo), punto discontinuo y "Not needed" también en
tinta suave si sobra. Resaltado sobrio: palabras clave en
ciruela oscuro seminegrita, `range`/`print` en cielo oscuro, números en azul,
cadenas en naranja oscuro y los huecos vacíos en una píldora `surface-sunk`.
El pie del panel solo lleva la tarjeta de resuelto, que entra deslizando
(altura animada); las pistas viven encima del panel.

### Pistas (baraja de la hoja)

Las pistas son un elemento fijo de cada hoja (`components/student/hints.tsx`):
se construyen con `problem.hints` (las de Codey) y `problem.classHints` (las
del profe) más la que acaba de devolver la evaluación, así que sobreviven a
una recarga. En la hoja de bloques van arriba de la columna derecha, junto a
los bloques; en la de explicar, bajo el enunciado (máximo 66 caracteres de
ancho).

- **Una tarjeta, tres voces** (radio 16px, borde de 1px, cabecera de 13,5px
  seminegrita con icono):
  - **Codey:** la tarjeta de tinta (`hint-card`), texto blanco al 92 %,
    bombilla y "Hint from Codey". Es la única superficie oscura de la hoja.
  - **El profe a toda la clase:** lavanda muy claro (#F3F5FE) con borde
    `pastel-lavender`, bocadillo y "From your teacher · to the class".
  - **El profe solo a este alumno:** `pastel-lavender` pleno con borde
    #AEB8F0, icono de persona y "Just for you · from your teacher".
- **La más reciente abierta, las anteriores a un clic:** paginador a la
  derecha de la cabecera (chevrones en botones redondos de 28px y "2 of 3").
  Todos los textos ocupan la misma celda de rejilla, así que la tarjeta mide
  lo que la pista más larga (máximo 176px, con scroll fino dentro) y pasar de
  una a otra no mueve nada: el texto se funde y se desliza 8px y el color de
  la tarjeta cambia en 300ms.
- **Llegada de una pista nueva** (de la evaluación o del refresco de la
  sesión): la columna se abre con altura animada, la tarjeta sube 12px desde
  un desenfoque de 3px con escala 0,97 (520ms) y un anillo de tinta se abre
  10px una vez (1,4s). Lleva la píldora "New" durante 8s y se anuncia una vez
  a lectores de pantalla. Las pistas que ya estaban al cargar no se animan.
- **Aviso de racha** (`StreakMeter`, solo bloques y sin resolver): tres
  puntos (tinta = bloque mal seguido, `line` = libre) y una línea de 13px.
  Sin racha y sin pistas: "Stuck? After 3 blocks in a row that need another
  look, Codey sends a hint. Never the answer."; con 1: "Codey sends a hint
  after 3 blocks in a row…"; con 2: fondo `surface-sunk`, texto tinta, el
  tercer punto late dos veces y "One more miss and Codey sends a hint.". Sin
  racha y con pistas, no se muestra. La API reinicia la racha al llegar a 3.
- Ninguna pista muestra la solución: la pantalla solo enseña lo que la API ya
  ha filtrado.

### Tarjeta de resuelto

Campo `solved-field` con la flor rosa (`rose`, cara de resuelto) de 56px,
"Solved!", una línea en tinta suave y el botón de tinta "Next problem" (o
"Back to the session"). En la hoja de explicar es una franja sin campo: la
flor de 48px y el texto junto al botón.

### Hoja de explicar

Cada línea de código, en una caja `canvas-app` de radio 12px, al lado de su
campo de explicación. El campo es un solo párrafo que crece con el texto (sin
scroll dentro de una caja de una línea); Intro salta al campo de la línea
siguiente. Tras corregir, debajo del campo aparece una píldora "Right" /
"Almost" / "Not yet" con los tintes de estado y el comentario en tinta suave;
la fila crece con altura animada. El botón de corregir tiene un ancho mínimo
de 228px para que "Checking…" / "Check again" no lo hagan saltar.

### Tarjeta de entrada y espera

- **Entrada:** cuatro personajes inclinados (entre -10° y 9°) asoman sobre
  una tarjeta blanca de radio 24px; título centrado de 30-34px, el campo de
  código, el campo de nombre y el botón primario a todo el ancho
  ("Join class →").
- **Espera:** el personaje del alumno a 112px respirando, el titular, una
  línea en tinta suave y una píldora blanca con un punto de tinta que late
  ("ping").
- **Error de carga:** hexágono azul con cara de confusión y botón
  "Try again".

### Movimiento (app del alumno)

Pocas animaciones, todas con propósito y todas desactivadas con
`prefers-reduced-motion` (también el scroll suave y el spinner de
"Checking your blocks…", que se detiene):

- **breathe:** el personaje de la espera escala a 1,045 y vuelve en 3,2s.
- **pop:** los personajes de la entrada aparecen desde 0,6 de escala en 0,6s,
  escalonados 70ms.
- **ping:** un anillo de tinta se abre 8px alrededor del punto de espera en
  1,6s.
- **Personaje:** inclinación con muelle, parpadeo entre caras, salto y
  destellos (ver "Personaje del alumno").
- **Pista nueva:** subida con desenfoque y anillo de tinta (ver "Pistas").
- **Altura animada** (`AutoHeight`): todo lo que aparece dentro de una hoja
  (pistas, notas del profe, comentarios por línea, tarjeta de resuelto)
  anima su altura (220-420ms, `cubic-bezier(0.16, 1, 0.3, 1)`, interrumpible)
  para que lo de debajo se deslice en vez de saltar.
- **rise:** pista, resuelto y comentarios suben 8px desde un desenfoque de
  2px en 0,45s.

### Pistas del profe (dashboard)

Mandar una pista a un alumno o a toda la clase tiene que ser evidente. Un
solo componente, `HintComposer` (`components/teacher/hint-composer.tsx`), con
dos botones de inicio: **"Draft with AI"** (la IA redacta desde las líneas que
falla la clase o, si es personal, ese alumno) y **"Write my own"**. Al elegir
uno se abre en altura el editor: etiqueta, "Discard", el campo que crece con
el texto, una línea fija para errores, progreso y contador, y el botón
primario **"Send to all N students"** o **"Send to Carla"**. Mientras la IA
redacta, tres barras con brillo (`t-shimmer`) ocupan el campo y el texto
aparece con un fundido de color; nada sale sin pulsar enviar. Tras enviar, el
editor se cierra y queda la línea "Sent to … at 16:52" con un check verde.

- **A un alumno:** botón "Hint" (píldora de 32px con bombilla) en cada fila
  de Students (relleno de tinta si el alumno está atascado) y de "Students
  who tried it" en un problema, que abre el editor debajo de la fila; en la
  página del alumno, un aviso "Carla is stuck on …" con el botón primario
  "Send Carla a hint", "Send Carla a hint" en la cabecera si no está
  atascado, y "Hint for Carla" al pie de cada problema.
- **A la clase:** tarjeta "Hint to the whole class" con un disco de tinta y
  el icono de tres cabezas, botón "Hint to the class" en la cabecera del
  problema y "Send a hint" al pie de cada tarjeta de problema.
- **Historial** (`HintHistory`): filas en `surface-sunk` al 60 %, radio 14px.
  Delante, el disco de tinta con tres cabezas ("Whole class") o el personaje
  del alumno ("To Carla Romero"); luego problema, hora y "AI draft, sent by you"
  o "Your words", y el texto. Una pista nueva sube con `t-reveal`; las que ya
  estaban no se mueven.

### Anuncio a la clase (dashboard y alumno)

- **Profe:** tarjeta "Message to the class" a todo el ancho en Students,
  encima de la lista (el panel de sesión no la lleva). A la izquierda (240px),
  el megáfono en una baldosa de tinta de 40px, el título y una línea de
  ayuda; a la derecha, el campo de una línea que crece hasta tres y el botón
  primario de ancho fijo "Send to all" → "Sending…" → "Sent" en la misma
  fila; debajo, cuatro sugerencias en píldoras ("5 min left", "2 min left",
  "Eyes on the board", "Save your work"; rellenan la frase completa, nunca
  envían) y el contador "N left · Enter to send". Abajo, separado por una
  línea, "Sent in this session" con la hora de los tres últimos en una fila.
  Por debajo de 1024px las dos columnas se apilan.
- **Alumno:** tarjeta de tinta fija arriba y centrada (máx. 560px, radio
  20px, sombra profunda) con el megáfono en un círculo `sun`, "FROM YOUR
  TEACHER · hora" en versalitas al 65 %, el texto a 17px seminegrita y "Got
  it" en una píldora translúcida. Entra cayendo desde arriba con un rebote
  (`EASE_SPRING`) y el megáfono gira al llegar; con reduced motion, solo
  aparece. `role="status"` asertivo para el lector de pantalla, Escape cierra.

### Tarjetas de tema (dashboard)

Las tres llevan la textura pintada completa del tema (la de la landing) con
el glifo blanco y el texto en blanco sobre una sombra suave abajo. El tema
actual no cambia de aspecto: se marca con un anillo verde (`green`, 3px, con
3px de separación) y la etiqueta "Live" con un punto verde que late; el
anterior, con "Before".

### Problemas bloqueados (alumno)

Pestaña del raíl con borde discontinuo, fondo `surface-sunk`, número en
`ink-faint` y un candado en lugar del tipo; fila de la portada igual, con
"Solve the one before first". La hoja es la misma de siempre, legible pero
en gris (opacidad 55 % y escala de grises) e inerte, y abajo una píldora
blanca flotante con el candado, "Locked · solve problem N first" y el botón
de tinta "Go to problem N". Al desbloquearse, el gris se va en 500ms.

### Recomendación de la IA (dashboard)

`components/teacher/recommendation-panel.tsx`, en Overall performance. Se lee
en segundos, sin muros de texto:

- **Cabecera:** disco de tinta con la chispa ("respira" mientras la IA lee),
  "AI recommendation" y "Read at 16:01 · it proposes, you decide"; a la
  derecha "Read again".
- **Izquierda (7/12):** la lectura en una frase grande (19px, 560); **"Where
  they slip"**: por malentendido, su nombre, "12 of 25", una barra tomate que
  se llena desde la izquierda (`t-grow`), las caras de los alumnos y una sola
  línea de descripción; **"Exercises it suggests"**: filas con el icono del
  tipo, el título del problema (nunca su id), tipo y tema, y una razón de dos
  líneas como máximo.
- **Derecha (5/12):** panel `surface-sunk` con "Next step it proposes" (arte
  del tema de 48px y "Stay on Loops") y, separado por un filete, **"You
  decide"**: botón primario con la propuesta, las alternativas como botones
  con su arte y su razón, e "Ignore for now".
- Códigos de malentendido e ids de problema que la IA escriba en el texto se
  muestran como palabras (`readableText` de `lib/teacher/aggregate.ts`).
- **Carga:** "Reading the class…" y un esqueleto con la forma final; al
  llegar, cada bloque sube escalonado 60ms. Al pedirla otra vez, la anterior
  queda al 45 % hasta que llega la nueva.

### Codey Wrapped (fin de sesión)

`components/wrapped/`. El resumen tipo Spotify Wrapped que ven a la vez el
proyector y los portátiles al cerrar la sesión. Es la única pantalla de Codey
en modo espectáculo: **cada tarjeta es un campo de color a sangre** de la
paleta de personajes, con un dato enorme y los personajes como reparto. La
dirección está en `.impeccable/surfaces/app-teacher-wrapped.md`.

- **Campos:** intro en tinta (todos los colores de avatar se ven sobre ella),
  cifras en `sun`, kriptonita en `plum` con texto blanco, blooper en
  `pastel-lavender`, Telepatía en `pastel-sky`, premios en `rose`, muro de
  títulos en `canvas-app`, superpoder en el color de su tema (`--topic-on`
  para el texto) y foto de grupo en `ground`. Ningún campo es tomate ni verde,
  y ninguno coincide con un color de avatar que tenga que verse encima.
- **Tipografía:** Figtree a escala de pantalla (peso 620, tracking -0,045em,
  tamaños con `vw` y `vh` para que 1280×720 y 1440×900 lean igual); JetBrains
  Mono solo en el programa del blooper.
- **Cromo:** arriba, una barra segmentada (un segmento por tarjeta) y la línea
  "Codey Wrapped · clase", con píldoras de borde para "Simulated class" y para
  los textos de plantilla. Abajo, una píldora flotante que invierte el campo
  (`--w-ink` de fondo): los controles del profe (atrás, n / total, Next o
  Finish, Hide names, Save photo, End) o "Following your teacher" del alumno.
- **Piezas:** el blooper en una hoja blanca de radio 24px inclinada -2°; la
  Telepatía como dos tarjetas blancas con la silueta del programa en barras de
  colores (nunca el código) sobre los dos personajes; los premios como
  tarjetas blancas inclinadas con el personaje del ganador grande y el premio
  como sticker (píldora inclinada, JetBrains Mono en mayúsculas, borde de
  tinta e icono de trazo) pegado a sus pies; un personaje acompaña también al
  blooper (preocupado, asomando tras la hoja) y al superpoder; el
  muro como cuadrícula de baldosas blancas de radio 18px, la del alumno que
  mira en tinta con "You".
- **Movimiento** (`wrapped.css`, prefijo `w-`): cada tarjeta nueva entra con
  una cortina de `clip-path` (sube al avanzar, baja al volver) y luego tiene
  su momento propio: el reparto cae del cielo con muelle (intro), las cifras
  cuentan hacia arriba y la torre de bloques se construye, la hoja del blooper
  aterriza y se tambalea, los dos personajes de Telepatía se encuentran con
  un destello, los premios se pegan como pegatinas, el muro cae en cascada y
  la foto salta. Con `prefers-reduced-motion`, todo instantáneo.
- **Vista previa del profe:** pantalla de trabajo en `ground` con el estilo
  del dashboard: orden de tarjetas con su color, blooper con "Show another" y
  "Leave it out", textos de la IA y títulos, "Hide every name" y el botón
  primario "Start the Wrapped".

### Movimiento (dashboard del profe)

Una curva para todo, `--ease-calm` (`cubic-bezier(0.22, 1, 0.36, 1)`, en
`app/globals.css`), y tres duraciones: 160ms para respuesta de controles,
320ms para cambios de estado y de altura, 420ms para contenido que llega.
Clases globales con prefijo `t-` (no hay CSS Modules):

- `t-reveal` (sube 6px y aparece, escalonado con `--i`), `t-fade`, `t-grow`
  (barra que se llena), `t-shimmer` (esqueletos), `t-breathe` (chispa).
- `t-collapse` (componente `Collapse`): abre y cierra en altura con
  `grid-template-rows` 0fr ↔ 1fr, sin saltos ni cortes; el contenido sigue
  montado, deja 4px para los anillos de foco y, cerrado, es `inert`. Lo usan
  el editor de pistas, la lista de alumnos de una línea del mapa de calor, la
  confirmación de "Close session" y los errores de la entrada del profe
  (nombre de clase, código + llave de profesor y PIN de administrador).
- `t-pop`: el menú de clases se abre desde el disparador (escala 0,97 y 4px)
  y se cierra con el mismo movimiento.
- `t-sheet`: por debajo de 1280px el panel de sesión entra desde la derecha
  en 380ms y sale en 220ms antes de cerrar el `<dialog>` (también con
  Escape y el fondo).
- Los campos crecen con su texto (`AutoTextarea`, medido en un gemelo
  oculto), sin asa de redimensionar; un borrador entero se desliza a su
  altura y al escribir crecen línea a línea. El foco es un borde de tinta y
  un anillo suave de 3px que no mueve nada.
- Los botones cuyo texto cambia ("Sending…") tienen ancho mínimo; los
  mensajes van en líneas de altura fija o dentro de un `Collapse`.
- Con `prefers-reduced-motion` todo esto queda sin animación (el panel se
  cierra en 1ms).

## Do's and Don'ts

### Do:

- **Do** copiar la composición de `05`, `06`, `07` (landing) y `08`
  (dashboard): proporciones, centrado, aire y jerarquía.
- **Do** dibujar personajes propios en SVG, planos, con una cara de trazo
  negro.
- **Do** usar el color de tema de forma consistente: tarjeta, personaje y
  bloques.
- **Do** etiquetar como sintéticos los datos de demo.
- **Do** dar estilo a la selección de texto, al foco y a las barras de
  desplazamiento con la paleta.
- **Do** etiquetar cada bloque de Blockly como el Python que genera, en
  inglés, con el motor de `lib/blockly/`.
- **Do** mostrar cada estado con su tinte claro y su texto oscuro
  (`status-*-soft` / `status-*-ink`), la pista de Codey siempre en la
  tarjeta de tinta y las notas del profe en lavanda.

### Don't:

- **Don't** usar las imágenes, los personajes ni los logos de las referencias
  (Headspace, Journal.io, Haven, Kintsugi y los avatares 3D): son de otros.
- **Don't** usar tomate ni verde como decoración: significan mal y bien.
- **Don't** poner etiquetas pequeñas en mayúsculas con espaciado encima de los
  titulares (el "ORGANIZE" de `03`): el titular se sostiene solo.
- **Don't** usar degradados en el texto ni cristal o desenfoque como adorno.
- **Don't** usar emoji como iconos: iconos de trazo dibujados por Codey, uno
  por zona (`components/landing/icons.tsx` en la landing y
  `components/student/visuals.tsx` en la app), con el mismo grosor y remate.

## Landing sections

Secciones bajo el hero (`app/page.tsx`, sobre blanco salvo el escenario oscuro
de "The teacher decides"), en `components/landing/`. CSS propio en
`landing-sections.css` con prefijo `ls-`: la regla de Turbopack de
`next.config.ts` procesa todo `*.css` como global, así que los CSS Modules
**no** se aíslan en este proyecto. Datos de demo en `sample-class.ts`: el
problema real `loops-sum-to-n` del banco (mismas líneas, estilo
`total = total + i`) con recuentos sintéticos de 25 alumnos y qué alumnos
fallan cada línea (`WRONG_STUDENTS`, barajado con semilla), siempre etiquetados
"Sample class". Iconos de trazo propios en `icons.tsx` (16×16, trazo 1,5,
redondeado).

**Cabecera de sección en dos columnas** (Topics y The teacher decides, como la
referencia de módulos que dio el equipo): titular grande a la izquierda (Figtree
560, de 2,25 a 3,5rem, tracking -0,04em), alineado con el borde izquierdo del
contenido, y la descripción en tinta suave en la columna derecha (31rem como
máximo, pegada al borde derecho del contenido), alineadas por arriba. Rejilla
`1.15fr / 1fr` desde 768px; en móvil se apilan. How it works y el footer
mantienen su composición centrada (`03` y `05`).

**Rendimiento: nada de filtros SVG en vivo en áreas grandes.** WebKit vuelve a
ejecutar `feTurbulence`/`feDisplacementMap` en cada repintado: una captura del
viewport de Topics tardaba unos 6 s y la del footer unos 5 s. Las texturas
procedurales (`painted-field.tsx`, `footer-cluster.tsx`, el papel del footer y
el escenario oscuro) siguen siendo la fuente en SVG, pero se rasterizan una vez
con `npx tsx design/textures/render-landing-textures.tsx` (WebKit headless vía
`wk` si está instalado; si no, librsvg con sharp) a `public/landing/`, y la
página sirve esos ficheros tal cual (`unoptimized`: recodificar a q75 borraría el
grano). Las texturas finas en alfa van en PNG de 16 colores; el resto, en WebP.
Solo quedan en vivo los papeles rasgados de How it works (`card-paint.tsx`), que
son pequeños y miden lo mismo que el hero. Si cambias una de esas fuentes,
vuelve a ejecutar el script.

- **How it works** (`how-it-works.tsx`, `id="how-it-works"`), composición de
  `03`: titular centrado de 2 líneas (Figtree 560, de 2,25 a 3,5rem, tracking
  -0,04em), subtítulo de una línea en `ink-soft` y 3 tarjetas pastel de 430px
  de alto (radio 24px, separación 24px, fila de 1136px como máximo; en una
  columna de 440px como máximo por debajo de 1024px). Campos: lavanda
  `#CBD2F8→#B6C0F2`, cielo `#BCE2F8→#9DD2F2`, menta `#D3F0DA→#BEE6C7`. Abajo,
  papel rasgado con grano (`card-paint.tsx`, feTurbulence +
  feDisplacementMap) y nubes blancas en la de cielo. Los fragmentos de UI
  (`hiw-fragments.tsx`) están dibujados para una tarjeta de 362px, centrados y
  recortados por los bordes: selector de tema (Loops elegido) y los 4
  problemas que eligió la IA del banco con su motivo; bloques tipo Scratch
  (Variables `#19A7FF`, Loops `#FF7A00`) con un bloque marcado mal, el Python
  en vivo y la pista tras 3 fallos seguidos; tabla del mapa de calor que se
  sale por la derecha. A la derecha de la sección, una nube de semitono hecha
  con CSS (`ls-halftone-cloud`).
- **Topics** (`topics.tsx`), composición de `02`: cabecera en dos columnas
  ("Three topics, one bank each" a la izquierda, descripción a la derecha). El
  titular empieza exactamente en el borde izquierdo de la primera tarjeta y la
  descripción acaba en el borde derecho de la tercera. Debajo, un carril
  horizontal con scroll snap que sangra por la derecha (`ls-rail`):
  - Tarjetas de proporción 380:490 (radio 24px, separación 20px; 16px en
    móvil). Desde 1024px, tres tarjetas llenan exactamente la columna de 1200px
    (ancho calculado con `100cqw`, la sección es un contenedor) y la 4.ª, "More
    soon", asoma por la derecha; por debajo, `min(78vw, 380px)`.
  - El carril lleva 24px de relleno arriba y 64px abajo compensados con
    márgenes negativos: así la sombra suave de las tarjetas (tres capas
    neutras) no se corta en el recorte del scroll.
  - Fondo pintado: `painted-field.tsx` (manchas desplazadas por turbulencia, 64
    pinceladas, trama de lienzo y sombra inferior para el texto) rasterizado a
    `public/landing/topic-*.webp` (760×1000, q90 para conservar la trama).
    Paletas en `topics-palettes.ts`. Cada tema va en su familia de color.
  - Glifos blancos propios (116px; 96px en móvil): Variables = bloque cayendo
    en una ranura, Conditionals = rombo de decisión que se bifurca, Loops =
    ciclo con flecha. Su sombra es un degradado radial estático, no un filtro.
- **The teacher decides** (`teacher-decides.tsx`, componente de cliente):
  escenario oscuro de radio 2rem (1,5rem en móvil) con un margen de 0,75rem.
  - Fondo: tinta cálida `#141217` con tres luces suaves en los colores de tema
    (cielo arriba a la izquierda, ciruela arriba a la derecha, naranja desde
    abajo), grano de película, una rejilla de puntos de 24px que se desvanece en
    elipse y un foco que sigue al cursor (`ls-decides-spot`: solo `transform`,
    solo con puntero fino y sin `prefers-reduced-motion`). Luces, grano y
    puntos son imágenes (`stage-lights.webp`, `stage-grain.png`,
    `stage-dots.png`): con degradados, capa de opacidad y máscara en vivo, el
    escenario costaba unos 0,7 s por repintado.
  - Cabecera en dos columnas, en blanco: "The AI recommends. You decide." y la
    descripción al 64 %.
  - Desde 1024px, dos columnas `5fr / 7fr`; en móvil se apilan.
  - Izquierda, **la clase como plano de asientos**: tarjeta translúcida (sin
    desenfoque) con "Sample class · 25 students", leyenda Stuck / Got it, una
    franja "Board" y 25 personajes propios (`class-characters.tsx`: círculo,
    hexágono, flor, cúpula, cuadrado, nube apilada, cuarto de círculo y
    triángulo; 9 colores de la paleta sin tomate ni verde). Al elegir una línea
    del mapa de calor, los alumnos que la fallaron dan un paso al frente con
    ojo en espiral y el resto pasa a "fantasma" (cuerpo `#34313A`, cara
    `#8E8995`). Abajo, el recuento grande ("12 of 25 students got line 3
    wrong") en `aria-live`; el plano es `role="img"` con etiqueta dinámica.
  - Derecha, la **ventana de producto** blanca: barra con Live (el pulso se
    pausa fuera de pantalla) y "Sample class", mapa de calor con escala
    Wrong→Right integrada, líneas seleccionables con `aria-pressed`, detalle de
    la línea en `aria-live` y barras que crecen al entrar en pantalla.
  - Recomendación de la IA en una tarjeta con borde fino en los tres colores
    de tema ("Reinforce `range` end values — 12 of 25 students", "You decide")
    y dos decisiones: "Reinforce Loops" y "Move on to Conditionals". Al elegir,
    la ventana muestra "You decided the next class" con "Change decision" y el
    foco devuelto, y la clase reacciona: un salto escalonado; con Loops, los 12
    alumnos que fallaron `range` miran atentos con un anillo naranja y, con
    Conditionals, toda la clase sonríe. Abajo, "Next class: …".
  - Movimiento solo en `transform`/`opacity`, desactivado con
    `prefers-reduced-motion`.
- **Footer** (`landing-footer.tsx` + `footer-cluster.tsx`, `id="contact"`),
  diseño de `05`: panel de papel gris con radio de 2rem y un margen de 0,75rem.
  El papel son dos imágenes: fibras sobre `#E8E8E6` estiradas al panel
  (`paper-fibres.webp`) y grano en mosaico de 220px (`paper-grain.png`).
  - Racimo SVG propio de 1200×632 con el viewBox desde y = -112
    (`footer-cluster.tsx`), rasterizado a `public/landing/footer-cluster.webp`
    (2400×1264) y mostrado con `object-cover object-bottom` (el
    `xMidYMax slice` de antes), 340px de alto como mínimo. El panel no corta
    las formas: la fila de arriba tiene la parte superior redondeada y deja
    encima una franja de papel, para que el pie no entre de golpe después de
    la sección oscura. Formas con relleno, rayas de cera, halo de papel
    `#F6F6F4` y contorno de lápiz `#141414` con grano.
  - Movimiento: el único momento del pie. Al entrar en pantalla, el racimo
    sube 72px y pasa de opacidad 0,55 a 1, ligado al scroll
    (`animation-timeline: view()`, clase `ls-footer-cluster`). Sin soporte o
    con movimiento reducido, queda quieto.
  - Debajo, la marca "Codey" en `#90908E`, el titular negro `#0B0B09`, el
    subtítulo `#676765` y la CTA `#0B0B0B` (56px de alto, radio de 14px,
    enlaza a `/student`). Después, una fila mínima con `CodeyMark`, "Built at
    HackEPS 2026 · JetBrains challenge" y los enlaces.
  - **Colores muestreados de `05`** (k-means por forma):

    | Elemento | Colores |
    | --- | --- |
    | Papel | `#E8E8E6` (tonos `#E4E4E2` y `#ECECEA`); fondo exterior de la referencia `#F7F7F7` |
    | Naranja rojizo | `#F84E03`, con rayas mostaza `#F7A813` |
    | Mostaza | `#EEB20B`, con rayas negras `#180B00` o naranjas `#EE7C04` |
    | Negro | `#010000`, con rayas mostaza `#E3AB1E` o lila `#D8A6D9` |
    | Lila/rosa | `#E1ABE4`, con rayas verde oscuro `#174538`, menta `#B3CED5` o naranja `#E56149` |
    | Verde oscuro | `#01472A`, con lazo lila `#C6A0CE` o motas menta `#ABD2CD` |
    | Menta | `#B0D2D2`, con rayas `#104B36` o naranja `#E45615` |
    | Trazos de la estrella | `#E6DFD8` (aproximado) |
