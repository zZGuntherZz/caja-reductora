# DESIGN_SYSTEM.md — Ingeniería Inversa de la Referencia y Planificación

Referencia analizada:
- URL: `https://danifendyk.github.io/puente-grua-30t/#viga-1`
- Repositorio clonado en: `_ref/index.html` (archivo único autocontenido de 3.016.846 bytes, 5.034 líneas, sin dependencias externas de red).

---

## 1. Paleta de Colores Exacta

### Variables CSS (`:root`, `color-scheme: dark`)
| Variable | Valor Hex | Uso |
|---|---|---|
| `--bg` | `#0e141b` | Fondo base del documento |
| `--panel` | `#151e28` | Contenedor `.visual`, tarjetas `.load-card` |
| `--panel-deep` | `#111923` | Región de gráficos `.chart-region` |
| `--edge` | `#2c3a48` | Bordes principales (header, footer, tablas, divisores, métricas) |
| `--soft-edge` | `#25313e` | Bordes secundarios sutiles |
| `--white` | `#f2f3ee` | Texto primario de alto contraste |
| `--muted` | `#aab9c7` | Texto secundario, etiquetas, fuentes, subtítulos |
| `--quiet` | `#8798a9` | Texto terciario, indicadores de progreso inactivos |
| `--amber` | `#ffc06a` | Acento primario (eyebrow, botón siguiente, paso activo, datos destacados) |
| `--teal` | `#77ddc9` | Acento secundario (status dot, enlaces, verificaciones aprobadas) |

### Fondos, Bordes y Estados Específicos
- **Body background**: `radial-gradient(ellipse at 74% 22%, #192331 0%, transparent 56%), var(--bg)`
- **Theme color**: `#111820`
- **Masthead**: fondo `#101821e8`, borde inferior `1px solid var(--edge)`
- **Footer navigation**: fondo `#101821`, borde superior `1px solid var(--edge)`
- **Brand mark**: fondo `#282522`, borde `1px solid #705136`, color `var(--amber)`
- **Botón estándar (`.button`)**: fondo `#1b2632`, borde `1px solid var(--edge)`; hover: borde `#74889b`, fondo `#253543`
- **Botón expandido (`[aria-expanded="true"]`)**: borde `#9b784a`, color `var(--amber)`, fondo `#25231f`
- **Botón primario Siguiente (`.nav-button.next`)**: fondo `var(--amber)`, color `#171b23`, borde `var(--amber)`; hover: `#ffd29a`
- **Visual panel (`.visual`)**: borde `1px solid #344352`, sombra `0 20px 68px #02060a42`
- **Viewport 3D (`.viewport`)**: fondo `#101823` con `radial-gradient(ellipse at 50% 52%, #253543 0%, #16212c 48%, #0e161f 100%)` y retícula de puntos `::before` (`radial-gradient(circle at 1px 1px, #536779 1px, transparent 1.2px) 0 0 / 22px 22px`, opacidad `0.43`, `mask-image: radial-gradient(ellipse, #000, transparent 93%)`)
- **Reading board (`.reading-board`)**: `linear-gradient(135deg, #172330, #101923)`
- **Segmented control (`.segmented`)**: fondo `#0f161e`, borde `1px solid #273646`; activo (`aria-pressed="true"`): fondo `#29394a`, borde `#516375`, texto `var(--white)`
- **View chips (`.view-chip`)**: fondo `#121b24`, borde `1px solid var(--edge)`; activo: fondo `#2d3d4e`, borde `#687e91`
- **Callout (`.callout`)**: borde izquierdo `2px solid #a87643`, texto `var(--muted)`, negrita `var(--white)`
- **Verificaciones (`.brake-checks`)**: aprobada fondo `#1a2835` borde `3px solid var(--teal)`; falla (`.fail`) fondo `#2a1f24` borde `#ff8f7e`, ícono `#ff8f7e`
- **Diálogos (`dialog`)**: fondo `#171f29`, borde `1px solid #43566a`, sombra `0 24px 106px #000a`, backdrop `#080d13c9`
- **Panel de notas (`.notes-panel`)**: fondo `#17222e`, borde `1px solid #53677c`, sombra `0 14px 56px #05080cc9`

### Paletas de Datos, Piezas 3D y Mapa Von Mises
- **Colores de piezas / vigas (`Ut`)**: `["#8eacc8", "#ffc06a", "#699dff", "#59d9b7", "#a0b8e8", "#b9aee6"]`
- **Colores de fuerzas / capas (`iA`)**: `main: "#ffc06a"`, `aux: "#f1a284"`, `equipment: "#b6bbfa"`, `wheel: "#79ddc8"`, `gravity: "#c2d1dc"`
- **Paleta Von Mises (Turbo 25 stops)**:
  `#30123b → #3b2f80 → #434eba → #466be3 → #4685fa → #3ba0fd → #28bceb → #1ad2d2 → #1ae4b6 → #32f298 → #55fa76 → #80ff53 → #a4fc3c → #bef434 → #d9e436 → #eecf3a → #faba39 → #fe9e2f → #fb7e21 → #f26014 → #e4450a → #d02f05 → #b91e02 → #9b0f01 → #7a0403`
- **Zonas omitidas Von Mises**: `#a3a9b3`

---

## 2. Tipografía Exacta

### Familias
- **Principal (`--font`)**: `"Segoe UI", system-ui, sans-serif` (`font-synthesis: none`)
- **Monospace / Datos (`--mono`)**: `"Bahnschrift", "Consolas", monospace`
- **Matemática (`math`)**: `"Cambria Math", "STIX Two Math", math` (`math-style: normal`, o `compact` en ecuaciones densas)

### Escala Tipográfica Detallada
| Elemento | Familia | Peso | `font-size` | `line-height` | `letter-spacing` | Otros |
|---|---|---|---|---|---|---|
| Título portada (`.cover h1`) | `--font` | `760` | `clamp(3rem, 5.47vw, 6.3rem)` | `0.98` | `-0.058em` | `text-wrap: balance`, `margin-bottom: 22px` |
| Título diapositiva (`h1`) | `--font` | `760` | `clamp(2.26rem, 3.68vw, 4.15rem)` | `1.03` | `-0.058em` | `text-wrap: balance`, `margin-bottom: 16px` |
| Eyebrow (`.eyebrow`) | `--mono` | `640` | `0.76rem` | `1.4` | `0.11em` | `uppercase`, línea previa `21px × 2px` |
| Masthead title | `--mono` | `600` | `0.76rem` | normal | `0.13em` | `uppercase`, color `var(--muted)` |
| Intro (`.intro`) | `--font` | `400` | `clamp(1rem, 1.37vw, 1.24rem)` | `1.52` | normal | `max-width: 40ch` (35ch portada), `#ccd6de` |
| Métrica valor (`.metric strong`) | `--mono` | `650` | `clamp(1.55rem, 2.85vw, 3rem)` | `1.05` | `-0.06em` | `tabular-nums` |
| Métrica unidad (`.metric span`) | `--mono` | `550` | `0.84rem` | `1.03` | normal | `var(--amber)` |
| Métrica etiqueta (`.metric small`) | `--font` | `400` | `0.83rem` | `1.35` | normal | `var(--muted)` |
| Lista técnica título (`.technical-list b`) | `--font` | `700` | `0.95rem` | `1.34` | normal | rombo `6px × 6px` rotado 45° |
| Lista técnica texto (`.technical-list span`) | `--font` | `400` | `0.91rem` | `1.34` | normal | `var(--muted)` |
| Callout (`.callout`) | `--font` | `400` | `0.96rem` | `1.45` | normal | borde izq `#a87643` |
| Ecuaciones label (`.equations dt`) | `--font` | `400` | `0.79rem` | `1.25` | normal | `var(--muted)` |
| Ecuaciones expresión (`.equations dd`) | `--font`/Math | `400` | `1rem` | normal | normal | `#f2f0e8` |
| Ecuaciones resultado (`.equations output`) | `--mono` | `650` | `0.94rem` | normal | normal | `var(--amber)` |
| Tablas (`table` / `thead th`) | `--font` | `400`/`650` | `0.88rem` / `0.78rem` | `1.3` | normal | `tabular-nums` |
| Encabezado visual (`.visual-title`) | `--font` | `630` | `0.84rem` | normal | normal | `#dbe3ea` |
| Botones segmentados | `--font` | `630` | `0.76rem` | `1.15` | normal | `min-height: 28px` |
| Pines 3D (`.pin`) | `--mono` | `640` | `0.72rem` | normal | normal | `min-height: 24px` |
| Contador (`.count`) | `--mono` | `620` | `0.8rem` | normal | normal | `tabular-nums` |
| Grupos del trail (`.trail-group-name`) | `--font` | `400`/`650` | `0.70rem` | normal | normal | activo en `var(--amber)` |
| Fuente / pie (`.source`) | `--font` | `400` | `0.75rem` | `1.4` | normal | `var(--muted)` |

---

## 3. Estructura de Layout, Navegación y Controles

### Grilla Principal (`.deck`)
- `min-height: 100svh; display: grid; grid-template-rows: 71px minmax(0, 1fr) 78px`
- En pantallas bajas (`max-height: 770px` y `min-width: 1001px`): `58px minmax(0, 1fr) 62px`
- Padding lateral unificado de header, main y footer: `clamp(20px, 3.2vw, 56px)`
- Contenedor `#presentation`: `padding: clamp(18px, 4vh, 44px) clamp(20px, 3.2vw, 56px)`
- Diapositiva `.slide`: `width: min(100%, 1640px); margin: 0 auto; display: grid; grid-template-columns: minmax(330px, 0.84fr) minmax(470px, 1.42fr); gap: clamp(24px, 3.25vw, 62px)`
  - Columna izquierda (`article.copy`): texto editorial, métricas, ecuaciones MathML, listas técnicas, tablas, callout y botón "Cómo se calculó" + fuente.
  - Columna derecha (`section.visual`): tarjeta de visualización en 4 filas (`auto minmax(250px, 1fr) auto auto`), `border-radius: 13px`, `min-height: min(530px, 64vh)`:
    1. `.visual-header`: punto teal + título + control `.segmented` de modos de vista.
    2. `.scene-frame` (viewport 3D + opcional `aside.cut-panel` en `.with-cut` `minmax(0, 1fr) minmax(191px, 31%)`) **o** `#reading-board` (gráficos 2D, SVG, barras animadas, verificaciones).
    3. `.visual-toolbar`: chips de piezas/capas, sliders, leyenda Von Mises o selector de cargas.
    4. `#chart-region`: diagrama interactivo de 2D Canvas (`height: clamp(94px, 15vh, 142px)`) con selector compacto de variable y lectura en vivo `#chart-point`.

### Breakpoints Responsivos
- `max-height: 770px and min-width: 1001px`: compacta filas de `.deck` y espaciados verticales.
- `max-width: 1000px`: `.slide` pasa a `minmax(270px, 0.95fr) minmax(330px, 1.2fr)`, oculta `.model-hint` y `.masthead-title`.
- `max-width: 690px`: `.deck` y `.slide` pasan a `flex-direction: column`, `.navigation` se vuelve `position: sticky; bottom: 0`, `.trail-group-name` y `.trail-label` se ocultan, `.index-list` pasa a 1 columna, `.cut-panel` se reubica debajo del viewport.

### Sistema de Navegación por Anclas y Teclado
- **Hash routing (`#id`)**: cada diapositiva tiene un `id` único; al navegar se ejecuta `history.replaceState(null, "", "#" + slide.id)` y existe listener `window.addEventListener("hashchange", ...)` para enlaces profundos directos.
- **Footer trail agrupado**: `nav.slide-trail` agrupa los pasos en bloques `.trail-group` con etiqueta superior `.trail-group-name`; los pasos previos llevan `.past` (`#8a7157`), el actual `aria-current="step"` (`var(--amber)`).
- **Diálogo Índice (`#index-dialog`)**: `<dialog>` nativo con grilla de 2 columnas (`.index-list`), secciones agrupadas y cierre al hacer clic en el backdrop.
- **Diálogo Detalle (`#detail-dialog`)**: `<dialog>` nativo con deducción completa, fórmulas MathML y tablas detalladas ("Cómo se calculó").
- **Panel de Notas de Exposición (`#notes-panel`)**: `<aside>` flotante (`left: clamp(14px, 3.2vw, 56px); bottom: 90px; width: min(410px, calc(100vw - 28px))`) con 3 bloques fijos: *Frase de arranque*, *Qué señalar* y *Posible pregunta* (con `<details>` desplegable *"Ver una respuesta posible"*).
- **Atajos de teclado**: `←`/`PageUp` (anterior), `→`/`PageDown` (siguiente), `Home` (inicio), `End` (final), `F` (pantalla completa), `N` (notas), `Escape` (cerrar notas), y `←`/`→` con foco sobre `#chart` para recorrer estaciones de cálculo.

---

## 4. Animaciones y Transiciones

| Elemento | Propiedad / Keyframe | Duración | Curva / Timing | Detalle |
|---|---|---|---|---|
| Barras `.brake-track i`, `.brake-range-track i` | `@keyframes brake-fill`: `from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) }` | `900ms` | `cubic-bezier(.22, .8, .3, 1)` `both` | Cascada escalonada: `nth-child(2)` `150ms`/`200ms`, `(3)` `300ms`/`350ms`, `(4)` `450ms`/`500ms`, barra `.alt` `650ms` |
| Poster fallback `.poster` | `transition: opacity 120ms` | `120ms` | default | Ocultación suave al inicializar WebGL (`.is-rendered .poster`) |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` | — | — | Desactiva `scroll-behavior`, `transition` y `animation` en barras |
| Interacción 3D | Render bajo demanda + animación fluida `requestAnimationFrame` en modo giro | 60 fps | Directo | Órbita por pointer drag (`-dx*0.008`, `dy*0.008`), zoom exponencial con rueda (`Math.exp(-deltaY*0.0013)`), botones `↶ ↷ + − ⌂` |
| Detección de colisión de pines 3D | Recolocación en 10 offsets candidatos con línea líder `.pin-leader` | Instantáneo por frame | — | Evita solapamiento de etiquetas proyectadas desde 3D a 2D |

---

## 5. Arquitectura de Simulaciones Interactivas

1. **Motor 3D (Three.js autocontenido)**:
   - `THREE.OrthographicCamera` con encuadre automático por caja envolvente (`fitSize`) y vector `up = (0, 0, 1)` (o Y-up adaptado al ensamblaje).
   - `THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" })`, `pixelRatio <= 1.75`, `SRGBColorSpace`, `ACESFilmicToneMapping` (`toneMappingExposure = 1.26`).
   - Iluminación de estudio técnico de 3 fuentes: `HemisphereLight("#d8ecff", "#324357", 2.25)`, `DirectionalLight("#fff0da", 2.65)` (key cálida), `DirectionalLight("#77b9f7", 1.35)` (rim fría).
   - Grilla base `GridHelper(..., "#426072", "#2b3e50")` con opacidad `0.3`.
   - Material estándar técnico (`MeshStandardMaterial`: `roughness: 0.66`, `metalness: 0.18`, `side: DoubleSide`) + aristas marcadas (`EdgesGeometry(geom, 28)`, `LineBasicMaterial("#c9ddf0", opacity: 0.26)`).
   - Shader GLSL personalizado (`ShaderMaterial`) con `DataTexture` de 25 colores (paleta Turbo) para mapas de tensiones / Von Mises y raycasting con lectura de valor en el punto clickeado.
   - Plano de corte translúcido ámbar (`#ffc06a`, opacidad `0.3` + borde `0.95`) sincronizado con el puntero sobre el diagrama 2D inferior (`setCut`).
   - Flechas vectoriales 3D (`CylinderGeometry` + `ConeGeometry`) y pines proyectados HTML con líneas líder.
2. **Gráficos Interactivos Canvas 2D (`#chart` y `.reading-plot canvas`)**:
   - Escalado HiDPI (`Math.min(2, devicePixelRatio)`), `ResizeObserver` para nitidez perfecta en cualquier tamaño.
   - Puntero interactivo (`pointermove`, `pointerdown`, `keydown` con flechas) sincronizado con lecturas en tiempo real (`<output>`) y con el plano de corte 3D.
   - Panel de sección transversal 2D (`#section-canvas`) sincronizado con la estación seleccionada del eje.
3. **Tableros de Lectura (`.reading-board`)**:
   - Diagramas SVG técnicos de cadena de transmisión (`.brake-chain-svg`), tablas de verificación aprobada/rechazada (`.brake-checks`), barras comparativas con línea de referencia (`.brake-bars.with-ref`) y gráficos de rangos (`.brake-ranges`).

---

## 6. Planificación de Contenido — Caja Reductora (26 Diapositivas Equitativas)

Distribución: **1 Portada (`#inicio`) + 6 Disertantes × 4 diapositivas (24) + 1 Cierre (`#cierre`) = 26 diapositivas**.
Referencias técnicas: `INFORMES MD/` (`ENGRANAJE PIÑON.md`, `ENGRANAJE CORONA.md`, `EJE PIÑON.md`, `EJE CORONA.md`) y los 10 modelos 3D STL de `PIEZAS/`.

### Portada (1 diapositiva)
1. **`#inicio`** — *Caja reductora de engranajes rectos* · Visor 3D STL completo ensamblado (10 piezas reales) con animación de engrane (`i = 6,389`), vistas `Conjunto` / `Carcasa abierta` / `Tren interno`.

### Disertante 1 — Cinemática, Geometría y Cargas del Par de Engranajes (4 diapositivas)
2. **`#cadena-cinematica`** — *Cadena cinemática y requerimientos* · Diagrama SVG de la cadena de potencia (Motor 40 hp / 1475 rpm → Correas i=2,4, η=0,94 → Reductor 37,6 hp / 614,58 rpm → Salida 96,20 rpm / 30 hp útil) + tarjetas de etapas.
3. **`#relacion-dientes`** — *Relación de transmisión y número de dientes* · Simulación interactiva Canvas 2D del par de engrane (`Z₁ = 18`, `Z₂ = 115`, `α = 20°`, criterio par/impar, error `-0,83 %`) con slider de `Z₁` para evaluar interferencia y desviación de velocidad en tiempo real.
4. **`#geometria-modulo`** — *Módulo, paso y dimensiones primitivas* · Visor 3D STL de Piñón (`dp₁=90 mm`) + Corona (`dp₂=575 mm`) con pines de cota (`a=332,5 mm`, `b=60 mm`, `m=5 mm`) + vista `Perfil del diente` (Canvas 2D con `a=5 mm`, `b=6,25 mm`, `ht=11,25 mm`, `tR=13,5 mm`).
5. **`#dinamica-cargas`** — *Velocidades, torques y fuerzas de engrane* · Visor 3D STL con vectores de fuerza 3D seleccionables (`Ft=9,681 kN`, `Fr=3,524 kN`, `Mt₁=435,6 N·m`, `Mt₂=2.783,4 N·m`, `v_t=2,896 m/s`) y tarjeta `load-card`.

### Disertante 2 — Cálculo ANSI/AGMA del Piñón (`Z₁ = 18`) (4 diapositivas)
6. **`#agma-factores-pinon`** — *Factores de corrección AGMA del piñón* · Tablero interactivo con barras animadas (`Ko=1,25`, `Kv=1,259`, `Km=1,222`, `Ks=1`, `Kb=1`) y **slider interactivo de calidad `Qv` (3 a 12)** recalculando `B`, `A` y `Kv` en tiempo real.
7. **`#flexion-pinon`** — *Esfuerzo a flexión en el piñón* · Visor 3D STL de `Engranaje recto11.stl` con mapa de esfuerzos en raíz (shader Turbo) y verificación `σf = 1.918,0 kgf/cm²` frente a `σf,perm = 2.899,8 kgf/cm²` (`Ky=0,309`, `J=0,33`).
8. **`#picado-pinon`** — *Resistencia al picado en el piñón* · Tablero comparativo con línea de referencia (`σc = 9.701,7 kgf/cm²` vs `σc,perm = 9.746,8 kgf/cm²`, `Zi=0,139`, `Zn=0,853`) y selector interactivo `Qv=7` (al límite) vs `Qv=8` (margen ampliado).
9. **`#material-pinon`** — *Material AISI 4340 Grado 2 y verificación Inventor* · Tablero de rangos y chequeos (`St=55.000 psi`, `Sc=195.000 psi`, `σy=1.590 MPa`, `ns=1,671`, `E=200 GPa`, `μ=0,3`, validación Autodesk Inventor 2027).

### Disertante 3 — Cálculo ANSI/AGMA de la Corona (`Z₂ = 115`) (4 diapositivas)
10. **`#agma-factores-corona`** — *Factores AGMA y ciclos de vida de la corona* · Comparativa animada Piñón vs Corona (`Ky=0,451`, `J=0,43`, `Ks=1,12`, `Km=1,279`, `Cf=1,2`, `Yn=1,018`, `Zn=1,00` para `10⁷` ciclos).
11. **`#flexion-corona`** — *Esfuerzo a flexión en la corona* · Visor 3D STL de `Engranaje recto21.stl` con mapa de esfuerzos (shader Turbo) y verificación `σf = 1.724,8 kgf/cm²` vs `σf,perm = 2.018,1 kgf/cm²` (`Corona SAFE`).
12. **`#picado-corona`** — *Resistencia al picado en la corona* · Tablero con barra y línea de referencia (`σc = 4.551,3 kgf/cm² = 446,3 MPa` vs `σc,perm = 6.987,5 kgf/cm² = 685,2 MPa`, `Sc = 119.260 psi` en AISI 4340 Grado 1 `HB 280`).
13. **`#seguridad-corona`** — *Coeficientes de seguridad y validación final* · Panel de métodos de seguridad (`ns₁ = 1,535`, `ns_sinSF = 1,842`, `ns₂ = 3,071`), verificación Inventor (`σH,lím = 820,89 MPa`, `σF,lím = 98,48 MPa`) y nota técnica sobre `Kf`.

### Disertante 4 — Diseño y Verificación del Árbol de Entrada (Eje Piñón) (4 diapositivas)
14. **`#cargas-eje-pinon`** — *Árbol de entrada: cargas y diagramas V–M–T* · Visor 3D STL de `Eje piñon.stl` + diagrama interactivo Canvas (`V`, `M`, `T`) con plano de corte 3D sincronizado (`RA=3.559,6 N`, `RB=6.130,4 N`, `Mf,máx=153,14 N·m`, `Mt=347,60 N·m`).
15. **`#fatiga-eje-pinon`** — *Límite de fatiga Marin y criterio ASME Elíptica* · Tablero interactivo Canvas con factores Marin (`AISI 4340 QT 315°C`, `σR=1.720 MPa`, `ka=0,626`, `kb=0,836→0,816`, `kc=0,59`, `ke=0,814`, `σs=1.767→1.725 kgf/cm²`) y `d₁ = 33,08 mm → 40 mm`.
16. **`#rigidez-eje-pinon`** — *Gobierno por torsión, flecha y velocidad crítica* · **Simulación Canvas en tiempo real con slider de diámetro (`30–65 mm`)**: muestra falla torsional en `40 mm` (`0,017 > 0,009 rad/m`), salto a `d_torsión = 47 mm → 50 mm`, flecha `0,00012 mm ≪ 0,029 mm` y `ω_crít = 86.948 rpm`.
17. **`#hombro-eje-pinon`** — *Rodamiento SKF 6210, hombro, chaveta y retén* · Visor 3D STL de `Eje piñon.stl` con **panel lateral de sección transversal interactivo (`with-cut`)**: `d₁=57`, `d₂=50`, `d₃=45 mm`, `r=1 mm`, `kff=2,283`, `kft=1,949`, `n=8,863`, chaveta `14×9×70 mm` (`38,72 MPa`) y retén `DIN 3760 48×72×8`.

### Disertante 5 — Diseño y Verificación del Árbol de Salida (Eje Corona) (4 diapositivas)
18. **`#cargas-eje-corona`** — *Árbol de salida: cargas biaxiales y momentos* · Visor 3D STL de `Eje de salida.stl` + diagrama interactivo Canvas (`Plano Y-Z`, `Plano X-Y`, `Resultante`, `Torsor`) con corte 3D sincronizado (`Fy=10.881 N`, `Fx=3.524 N`, `Ma=285,94 N·m`, `Mt=2.783,35 N·m`).
19. **`#fatiga-eje-corona`** — *Fatiga Marin e iteración ASME del árbol de salida* · Tablero de convergencia iterativa en `AISI 4140 QT 315°C` (`Sut=1.550 MPa`, `Sy=1.430 MPa`, `Se=314,9 → 305,4 → 302,9 MPa`, `d₁=46,31 → 45,81 → D_com=50 mm`, `n_seg=2,329`).
20. **`#torsion-eje-corona`** — *Rigidez torsional, acople Gummi y velocidad crítica* · **Simulación Canvas en tiempo real con slider de diámetro (`45–100 mm`)**: evidencia el salto crítico de `50 mm` a `d_min=79,39 → 80 mm` (`θ=0,500 °/m`), acople Gummi tipo A (`Ø85 mm`, `26 kg`), flecha `0,00128 mm ≪ 0,030 mm` y `ω_crít=2.770,6 rad/s`.
21. **`#hombro-eje-corona`** — *SKF 6216, hombro y verificación de dos chavetas* · Visor 3D STL de `Eje de salida.stl` + `Chaveta de engranaje.stl` con **panel lateral de sección (`with-cut`)**: `d₁=95`, `d₂=80`, `d_chav=75 mm`, `n=12,782` (hombro) / `21,405` (engranaje), chavetas DIN 6885-1A salida (`20×12×68`, `181,9 MPa`) y corona (`25×14×50`, `167,4 MPa`).

### Disertante 6 — Carcasa, Tapas, Ensamble y Verificación Global (4 diapositivas)
22. **`#carcasa-geometria`** — *Carcasa partida y distancia entre centros* · Visor 3D STL de `Carcasa.stl` (base + semicarcasa superior semitransparente) con pines de cota: distancia entre ejes `a = 332,5 mm`, alojamientos `Ø90` (6210) y `Ø140` (6216), cavidad `72 mm`.
23. **`#tapas-sellado`** — *Tapas porta-retén, tapas de salida y sellado* · Visor 3D STL de las 4 tapas reales (`Tapa porta reten pasante/ciega` `Ø118` + `Tapa pasante/ciega salida` `Ø172`) con **slider de explosión axial (0–100 %)**.
24. **`#montaje-ensamble`** — *Secuencia de montaje y camino de cargas* · Visor 3D STL completo con selector interactivo de 4 pasos (`.route-buttons`: 1. Árbol piñón → 2. Engrane y corona → 3. Rodamientos y carcasa → 4. Tapas y retenes).
25. **`#verificacion-global`** — *Mapa de solicitaciones y síntesis de márgenes* · Visor 3D con shader Turbo interactivo (clic sobre cualquier pieza del reductor para consultar su solicitación y margen de seguridad) + tabla consolidada de verificación.

### Cierre (1 diapositiva)
26. **`#cierre`** — *Resultados y cierre del diseño integral* · Visor 3D STL completo animado (controles `Giro engranado` / `Explosión` / `Carcasa abierta`) con las 4 métricas finales de síntesis.
