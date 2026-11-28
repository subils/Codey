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
  block-output: "#6E6A80"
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
  en la tarjeta del tema, en su personaje y en los bloques de Blockly de esa
  categoría.
- **Variables de tema en la app del alumno** (`components/student/visuals.tsx`,
  `topicStyle()`): la raíz de la hoja de trabajo define `--topic` (el color),
  `--topic-soft` (tinte claro: `topic-*-soft`), `--topic-ink` (texto oscuro
  sobre el tinte: `topic-*-ink`) y `--topic-on` (texto sobre el color pleno).
  `--topic-on` es tinta sobre cielo y naranja y blanco sobre ciruela, para
  llegar a 4,5:1. Toda pieza que lleve el color del tema lee estas variables,
  nunca un hex fijo.
- **Bloques de Blockly** (`lib/student/blockly.ts`): un color por categoría
  del toolbox. Variables en cielo, lógica (condicionales y comparaciones) en
  ciruela, bucles en naranja, números y aritmética en azul (`blue`) y salida
  (`print`) en gris violáceo (`block-output`). Cada estilo lleva un tono
  secundario más claro y uno terciario más oscuro (en el sidecar).
- **Mapa de calor:** fallos en tomate (`heat-wrong`) y aciertos en verde
  (`heat-right`). La intensidad es la frecuencia: el fondo de la línea mezcla
  el color con la superficie del 8 % (pocos) al 70 % (casi todos).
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
  para el borde al pasar el ratón, las barras de desplazamiento de Blockly y
  la rejilla de puntos. **Tinta suave** (`ink-soft`) para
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
muy cerrado. **JetBrains Mono** se reserva para el código Python (bloques,
mapa de calor, código a explicar) y los stickers. (Se probó Onest el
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
  texto, y la píldora de cristal "SCROLL".
- **Navbar (`components/landing/navbar.tsx`):** basada en
  catalis-temlis.webflow.io. Es fija y está formada por una franja blanca de
  0,75rem y una "muesca" blanca centrada (radio inferior de 1,5rem) unida a la
  franja por dos esquinas invertidas de 24px.
  - **The Even Rhythm Rule:** margen interior de 8px a la izquierda del logo
    y a la derecha del botón; 28px del logo al primer enlace, entre enlaces y
    del último enlace al botón; logo y botón con la misma altura (44px).
  - Enlaces de 15px en #4c4c4c al 80 %; pasan a opacidad 1 en 0,3s y el actual
    va en #131313 seminegrita.
  - CTA **"Enter code"** (en Codey se empieza introduciendo el código de
    clase): píldora #1d1d1d con flecha ↗. Al pasar el ratón, el texto rueda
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
    Las hojas se separan 14px. El raíl sigue la hoja visible (umbral del
    55 %) y salta entre hojas.
  - **Portada:** campo del tema a la izquierda (5/12) con el glifo grande y
    el nombre del tema; a la derecha (7/12), saludo, lista de problemas y CTA
    "Start problem 1".
  - **Hoja de bloques:** cabecera (número, título, enunciado, chips de
    variables y estado a la derecha) y, debajo, Blockly (toolbox de 132px y
    espacio de trabajo blanco) junto a un panel de Python de 320 a 400px con
    16px de separación.
  - **Hoja de explicar:** filas de 3 columnas (número de 28px, la línea de
    código en 5/12 y el campo de explicación en 7/12) separadas por filetes.
    Abajo, una franja con el envío o el resultado.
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
- **Radios de la app del alumno:** hoja `lg` (24px); campo del tema `field`
  (20px); paneles de Blockly y Python `pane` (18px); pestañas del raíl, filas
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
estado del alumno o malentendido.

### Cards / Containers

- **Tarjeta pastel de sección (`03`):** campo pastel, titular centrado,
  subtítulo de dos líneas y una captura real de Codey asomando por abajo
  (bloques, mapa de calor, recomendación).
- **Tarjeta de tema (`02`):** vertical, con un fondo pintado con textura en el
  color del tema, el personaje o glifo del tema en blanco en el centro, y el
  nombre y la descripción abajo a la izquierda en blanco.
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

### Stickers

Píldoras pastel con texto en mayúsculas de JetBrains Mono y un icono de
trazo, inclinadas entre -12° y 12° y apiladas en el borde del hero (`07`). El
contenido es del mundo de Codey: `VARIABLES`, `IF / ELSE`, `FOR I IN RANGE`,
`HEATMAP`, `HINTS`, `THE TEACHER DECIDES`.

### Mapa de calor

Cada línea de la solución, en JetBrains Mono, sobre un fondo cuya intensidad
de tomate (fallos) o verde (aciertos) refleja cuántos alumnos la fallan o la
aciertan. A la derecha, el porcentaje y una fila de mini personajes de los
alumnos afectados.

### Iconos

Una sola familia de iconos de trazo dibujada por Codey
(`components/student/visuals.tsx`): rejilla de 16px, trazo de 1,6 en
`currentColor`, extremos y uniones redondeados, sin rellenos. Se usan a 14-20px
(flechas, check, bombilla, desconexión, reintentar, bloques, líneas, sesión,
zoom). Los glifos de tema son la versión de trazo (rejilla de 24px, trazo de
2,2) de los de las tarjetas de tema.

### Raíl índice y barra superior (app del alumno)

- **Pestaña del raíl:** 56×64px, radio de 16px, borde `line` sobre blanco,
  con el número (20px, seminegrita, cifras tabulares) o el icono de sesión y
  una etiqueta de 11px debajo ("session", "blocks", "explain"). Al pasar el
  ratón, borde `line-strong` y texto tinta.
- **Activa:** rellena del color del tema, texto `--topic-on`.
- **Resuelta:** insignia verde de 20px con check blanco en la esquina
  superior derecha, con un anillo blanco de 2px.
- **Barra superior:** chip de tema (30px de alto, radio de 10px, punto del
  color del tema) y metadatos de 14px en tinta suave con la cifra clave en
  tinta.

### Hoja (signature)

Cada problema es una hoja blanca (`sheet`) que encaja al hacer scroll. La
cabecera lleva el número grande en el color del tema, el título, el
enunciado en tinta suave y, a la derecha, el estado en vivo (`role="status"`):
"Checking your blocks…" con spinner, "Building…", "Checked: …", "Solved" en
verde oscuro o el error en `status-wrong-ink` con un botón "Retry" en píldora.
Una hoja resuelta añade la píldora "Solved" junto al título.

- **Chips de variables:** "Your variables" y cada nombre en JetBrains Mono de
  13px sobre el tinte de variables, radio de 8px.
- **Portada:** campo del tema (`--topic` con dos luces radiales, texto
  `--topic-on`) y lista de problemas: filas blancas de radio 16px con una
  casilla de 40px (número en `--topic-soft` / `--topic-ink`, o verde con check
  si está resuelto), título, tipo con icono y flecha.

### Blockly

- **Bloques propios** (`lib/student/blockly.ts`) con la etiqueta del Python
  que generan: el bloque y la línea se leen igual (`total += i`,
  `for i in range(1, 6):`). Texto de bloque en JetBrains Mono de 12,5px, peso
  500. Las variables se eligen de un desplegable con los nombres del
  problema; no hay "crear" ni "renombrar".
- **Toolbox:** lista sobria de 132px sobre `canvas-app`, cada categoría con
  un cuadrado de color de 10px, etiqueta de 14px en tinta suave y fila de
  36px y radio de 10px; la seleccionada pasa a blanco con sombra mínima. El
  flyout va sobre `surface-sunk`.
- **Espacio de trabajo:** blanco, con rejilla de puntos de 24px a la que se
  ajustan los bloques. Marcador de inserción en tinta al 18 %.

### Marcas de evaluación de bloques

- **Bien:** insignia verde de 20px con check blanco a 10px a la derecha del
  bloque.
- **Mal:** el contorno del bloque pasa a blanco (3px), se rodea de un halo
  tomate de 10px y lleva la píldora "Not right yet" (`status-wrong-pill` /
  `status-wrong-ink`, 24px de alto, 12px seminegrita).
- **Sobra:** relleno al 45 %, contorno discontinuo en tinta tenue y la
  píldora blanca con borde "Not needed".

### Panel de Python

Cabecera de 48px ("Your Python", "made from your blocks") y el código en
JetBrains Mono de 15px con interlineado 1,75. Cada línea hereda el estado de
su bloque: punto verde en el margen si está bien; fondo `status-wrong-soft`,
punto tomate con anillo y "Not right yet" si está mal; texto en tinta suave
(nunca tenue: hay que leerlo), punto discontinuo y "Not needed" si sobra. Resaltado sobrio: palabras clave en
ciruela oscuro seminegrita, `range`/`print` en cielo oscuro, números en azul,
cadenas en naranja oscuro y los huecos vacíos en una píldora `surface-sunk`.
El pie del panel es una sola ranura: aviso de pistas, pista o resuelto.

### Tarjeta de pista

Tarjeta de tinta (`hint-card`) con texto blanco: "Hint" con el icono de
bombilla y el texto de la pista al 90 % de opacidad. Llega con la animación
`rise`. Es la única superficie oscura dentro de una hoja.

### Tarjeta de resuelto

Campo `solved-field` con la flor rosa (`rose`, cara de resuelto) de 56px,
"Solved!", una línea en tinta suave y el botón de tinta "Next problem" (o
"Back to the session"). En la hoja de explicar es una franja sin campo: la
flor de 48px y el texto junto al botón.

### Hoja de explicar

Cada línea de código, en una caja `canvas-app` de radio 12px, al lado de su
campo de explicación. Tras corregir, debajo del campo aparece una píldora
"Right" / "Almost" / "Not yet" con los tintes de estado y el comentario en
tinta suave.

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
`prefers-reduced-motion` (también el scroll suave):

- **breathe:** el personaje de la espera escala a 1,045 y vuelve en 3,2s.
- **pop:** los personajes de la entrada aparecen desde 0,6 de escala en 0,6s,
  escalonados 70ms.
- **ping:** un anillo de tinta se abre 8px alrededor del punto de espera en
  1,6s.
- **rise:** pista, resuelto y comentarios suben 8px desde un desenfoque de
  2px en 0,45s.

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
- **Do** etiquetar cada bloque de Blockly con el Python que genera.
- **Do** mostrar cada estado con su tinte claro y su texto oscuro
  (`status-*-soft` / `status-*-ink`), y la pista siempre en la tarjeta de
  tinta.

### Don't:

- **Don't** usar las imágenes, los personajes ni los logos de las referencias
  (Headspace, Journal.io, Haven, Kintsugi y los avatares 3D): son de otros.
- **Don't** usar tomate ni verde como decoración: significan mal y bien.
- **Don't** poner etiquetas pequeñas en mayúsculas con espaciado encima de los
  titulares (el "ORGANIZE" de `03`): el titular se sostiene solo.
- **Don't** usar degradados en el texto ni cristal o desenfoque como adorno.
- **Don't** usar emoji como iconos: una sola familia de iconos de trazo, la
  dibujada en `components/student/visuals.tsx`.
