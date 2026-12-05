# Dicho vs. Hecho (`dichovshecho.markyy.dev`) — Dirección de Arte, Guía de Estilo Broadsheet y Programa Gráfico

> **Regla editorial sobre datos:** Toda cifra o serie que aparezca en maquetas y planos de este documento es ficticia y lleva la marca explícita `MAQUETA · datos ficticios`. Los gráficos definitivos se renderizarán en el cliente/servidor mediante **SVG inline escrito a mano** conectado a la actualización automática cada 3 horas.

---

## Entregable 1 · Plan de trabajo y guía de estilo de una página

### 1.1 Plan de trabajo por fases

1. **Fase 1 — Sistema editorial y tipográfico:** Consolidar tokens CSS de papel, tinta, filetes Oxford y escala tipográfica (`Playfair Display`, `Source Serif 4`, `IBM Plex Sans Condensed`) con soporte nativo para **Edición Día** y **Edición Noche** y contraste WCAG AA.
2. **Fase 2 — Identidad gráfica e ilustración xilográfica:** Integrar cabecera (`masthead.png`), monograma (`favicon-dh.png`), portada alegórica (`hero-portada.png`), los 7 grabados de sección (`topic-*.png`), los 5 sellos de tampón (`stamp-*.png`), la textura de papel (`texture-newsprint.png`), la hoja de ornamentos (`ornaments-dividers.png`) y la tarjeta social (`og-card.png`).
3. **Fase 3 — Programa de visualización SVG sin librerías:** Construir componentes SVG puros, con cifras tabulares (`tabular-nums`), tramas geométricas (`<pattern>`) y una única anotación editorial por gráfico, alimentados por el JSON que se regenera cada 3 horas.
4. **Fase 4 — Plantillas de página en retícula broadsheet:** Implementar Portada, Página de Gobierno, Página de Tema y Artículo de Promesa con doble codificación de estado y aparato crítico de fuentes (`BOE`, declaraciones oficiales, medios citados y notas al pie).
5. **Fase 5 — Verificación accesible y despliegue:** Comprobar lectura sin color (escala de grises y lectores de pantalla), modo noche para grabados mediante mezcla CSS, y generación dinámica de titulares sobre `og-card.png`.

---

### 1.2 Guía de estilo (referencia en una página)

#### A. Escala tipográfica (fuentes gratuitas de Google Fonts)

| Rol editorial | Token CSS | Familia | Tamaño / Interlínea | Estilo y uso |
|---|---|---|---|---|
| **Cabecera (Masthead)** | `--type-masthead` | `Playfair Display` (800) | `clamp(2.5rem, 5vw, 4.25rem)` / `1.0` | Solo título del diario (`Dicho vs. Hecho`), `letter-spacing: -0.02em` |
| **Titular de portada (H1)** | `--type-h1` | `Playfair Display` (700) | `clamp(2rem, 3.6vw, 3.1rem)` / `1.08` | Titular principal de portada o ficha de promesa |
| **Título de sección (H2)** | `--type-h2` | `Playfair Display` (700) | `clamp(1.45rem, 2.2vw, 1.95rem)` / `1.15` | Apertura de bloques temáticos y cuadros macro |
| **Subtitular / ficha (H3)** | `--type-h3` | `Playfair Display` (600) | `1.2rem` / `1.22` | Título de tarjeta de promesa |
| **Entradilla (Deck)** | `--type-deck` | `Source Serif 4` (400 italic/regular) | `1.1875rem` / `1.45` | Sumario bajo el titular principal |
| **Cuerpo editorial** | `--type-body` | `Source Serif 4` (400) | `1.0625rem` / `1.65` | Texto corrido de análisis y "Lo que se hizo" |
| **Cita literal** | `--type-quote` | `Source Serif 4` (400 italic) | `1.05rem` / `1.55` | Columna "Lo que se dijo" con comillas latinas `«...»` |
| **Etiquetas y metadatos** | `--type-label` | `IBM Plex Sans Condensed` (600) | `0.75rem` / `1.2` | `text-transform: uppercase; letter-spacing: 0.08em` (secciones, fechas, fuentes) |
| **Cifras y ejes SVG** | `--type-num` | `IBM Plex Sans Condensed` (500–700) | `0.8125rem` / `1.2` | `font-variant-numeric: tabular-nums` en todas las tablas y gráficos |
| **Notas al pie** | `--type-footnote` | `Source Serif 4` (400) | `0.8125rem` / `1.45` | Aparato crítico inferior y pie de gráficos |

#### B. Retícula broadsheet

- **Escritorio (`> 1024px`):** 12 columnas fluidas, ancho máximo `1280px`, medianil (`gap`) de `24px`, márgenes exteriores `24px–40px`. Las columnas adyacentes de lectura se separan con un **filete vertical fino (`1px solid var(--rule-hairline)`)** colocado en el centro del medianil.
- **Tableta (`681px–1024px`):** 8 columnas (`gap: 20px`); la columna derecha macroeconómica pasa debajo de la historia principal en dos subcolumnas.
- **Móvil (`<= 680px`):** 4 columnas / flujo vertical único (`gap: 16px`), con tablas y gráficos de 9 indicadores apilados en lista legible sin scroll horizontal forzado.
- **Superficie plana sin sombras ni degradados:** Cero `box-shadow`, cero `border-radius` pronunciado (`0px–2px` como máximo en etiquetas técnicas) y cero relieves 3D. El papel lleva superpuesta la textura `assets/texture-newsprint.png` en mosaico muy sutil (`opacity: 0.35`).

#### C. Paleta cromática: Edición Día y Edición Noche

| Token | Edición Día | Edición Noche | Uso |
|---|---|---|---|
| `--paper` | `#F4F0E6` | `#161513` | Fondo principal de papel prensa / papel nocturno |
| `--paper-elevated` | `#FAF7F0` | `#1F1D1A` | Cajas de gráficos, fichas comparativas y notas |
| `--ink` | `#1A1A1A` | `#ECE7DC` | Tinta principal, titulares, ejes y filetes Oxford |
| `--ink-muted` | `#59544B` | `#ACA699` | Entradillas, fechas, etiquetas secundarias, notas al pie |
| `--rule-hairline` | `#D4CEC0` | `#36332C` | Filetes divisorios verticales y horizontales internos |
| `--rule-strong` | `#1A1A1A` | `#D8D1C3` | Filetes Oxford, cabecera y bordes de cuadros |

#### D. Colores de estado (únicos acentos, uso sobrio y doble codificación obligatoria)

Nunca se usa el color solo para comunicar el estado: **cada estado combina color + símbolo geométrico + etiqueta textual** (y trama `<pattern>` en gráficos SVG). Para garantizar contraste WCAG AA (>= 4.5:1) en texto pequeño, se define un tono de tinta accesible por edición junto al color oficial del sello:

| Estado | Color oficial (sello/relleno) | Texto accesible Día (sobre `#F4F0E6`) | Texto accesible Noche (sobre `#161513`) | Símbolo | Trama SVG |
|---|---|---|---|---|---|
| **Cumplida** | `#0CA30C` | `#087808` | `#46D646` | `✓` | Sólido + retícula fina |
| **Parcial** | `#FAB219` | `#8F6100` | `#FBC54B` | `◐` | Rayado diagonal 45° |
| **En curso** | `#EC835A` | `#A64620` | `#F49C7B` | `◷` | Punteado denso |
| **Incumplida** | `#D03B3B` | `#A52222` | `#EC6A6A` | `✕` | Rayado cruzado |
| **Pendiente** | `#7A7770` | `#57544E` | `#ABA69D` | `○` | Contorno hueco / rayado tenue |

**Receta técnica para Edición Noche en imágenes raster:**
- Grabados en tinta negra sobre `#F4F0E6` (`masthead.png`, `hero-portada.png`, `topic-*.png`, `ornaments-dividers.png`): en Día usan `mix-blend-mode: multiply;` para fundirse con la textura del papel; en Noche usan `filter: invert(0.91) sepia(0.08) contrast(1.06); mix-blend-mode: lighten;` de modo que el fondo `#F4F0E6` pasa a negro transparente y la tinta negra se convierte en crema cálido `#ECE7DC`.
- Sellos de estado en color (`stamp-*.png`): en Día usan `mix-blend-mode: multiply;`; en Noche se alojan sobre una pequeña pastilla de papel cálido (`#F4F0E6` con borde `#57524A` de `1px`) para mantener fiel el tono oficial del tampón sin perder contraste.

#### E. Filetes, divisores y ornamentos

- **Filete Oxford doble:** `border-top: 3px solid var(--ink); padding-top: 3px; border-bottom: 1px solid var(--ink);` — reserva su uso para cabecera, apertura de portada y grandes cambios de sección.
- **Filete fino (`hairline`):** `1px solid var(--rule-hairline)` para separar columnas, tarjetas y filas de indicadores.
- **Ornamentos (`assets/ornaments-dividers.png`):** Asterismo (`⁂`) y hoja aldina para cerrar análisis largos de promesa; filete ahusado para separar bloques de hemeroteca.

#### F. Etiquetas, fuentes de evidencia y notas al pie

- **Píldoras tipográficas de fuente:** Siempre en `IBM Plex Sans Condensed` (`0.7rem`, mayúsculas, `border: 1px solid var(--rule-strong)`, fondo transparente):
  - `[BOE · Ley 12/2023]` (referencia normativa oficial con enlace directo).
  - `[Declaración oficial]` (consejo de ministros, comparecencia o nota de La Moncloa).
  - `[Medio citado · El Diario / EFE / ...]` (medio con fecha exacta de publicación).
- **Marcador de nota al pie:** Superíndice clicable `[1]` en `IBM Plex Sans Condensed` que enlaza al colofón inferior de fuentes archivadas.
- **Sello horario de frescura:** Todo bloque dinámico lleva el subtítulo fijo `Actualizado cada 3 horas · Última comprobación: [fecha y hora CET]`.

---

## Entregable 8 · Programa de visualización de datos (14 gráficos e infografías)

**Criterio general sobre gráficos circulares (pie charts):** En este programa se incluyen **0 gráficos circulares**. Las proporciones de 5 categorías de estado se perciben con mucha mayor precisión en **matrices waffle de 100 unidades** (fáciles de contar como «cuadrados de cada cien» en prensa impresa) y en **barras apiladas al 100% con tramas** (que permiten comparar áreas temáticas y legislaturas alineadas a un mismo eje).

| # | Nombre del gráfico | Qué muestra | Tipo de gráfico | Por qué funciona para un lector de periódico | Anotación única clave | Dónde va |
|---|---|---|---|---|---|---|
| 1 | **Termómetro de legislatura (10×10)** | Distribución porcentual de todas las promesas del Gobierno vigente en los 5 estados. | Matriz waffle 10×10 (100 unidades con color + trama SVG). | Permite leer «28 de cada 100 promesas» contando cuadros sin calcular ángulos; remite al grafismo clásico de prensa. | *«Solo 1 de cada 4 promesas alcanza ejecución íntegra a mitad de legislatura (datos ficticios).»* | Portada (bloque principal bajo el titular) y cabecera de Página de Gobierno. |
| 2 | **Cuadro Macroeconómico: Inicio vs. Hoy** | Evolución neta de los 9 indicadores (PIB, paro, empleo, inflación, SMI, vivienda, deuda, déficit, prima de riesgo) desde la investidura hasta la última actualización. | Gráfico de mancuernas (dumbbell) normalizado por indicador con valores absolutos a los lados. | Sintetiza 18 cifras en un vistazo vertical limpio; muestra dirección y magnitud del cambio sin saturar la columna. | *«La flecha marca el sentido del cambio desde la toma de posesión hasta hoy.»* | Columna derecha de Portada (4 cols). |
| 3 | **Pequeños múltiplos de los 9 indicadores** | Trayectoria temporal completa (trimestral/mensual) de cada uno de los 9 indicadores económicos dentro de un mismo mandato. | Rejilla 3×3 de pequeños múltiplos (líneas finas con punto inicial hueco y punto actual sólido). | Separa escalas incompatibles (euros de SMI vs. puntos de prima de riesgo) y deja ver si hubo quiebro a mitad de mandato. | *«Cada panel usa su propia escala; el círculo hueco indica el arranque de legislatura.»* | Página de Gobierno (banda central de 12 cols). |
| 4 | **Radiografía por área temática** | Proporción de estados dentro de cada una de las 7 áreas (Social, Economía, Medio Ambiente, Infraestructuras, Instituciones, Política Exterior, Legislación). | Barras horizontales apiladas al 100% ordenadas de mayor a menor porcentaje cumplido. | Facilita comparar al instante qué carteras legislan y ejecutan más frente a las atascadas. | *«Ordenadas por cumplimiento completo; la suma de cumplidas y parciales supera la mitad en tres áreas.»* | Portada (bajo el pliegue) y resumen en Páginas de Gobierno. |
| 5 | **Pulso de la legislatura entre gobiernos** | Cambio en la tasa de cumplimiento por área temática al comparar dos ejecutivos consecutivos. | Gráfico de pendientes (slope chart) entre dos columnas temporales. | Muestra quién sube y quién baja con una simple línea inclinada; ahorra tablas largas. | *«Las pendientes más pronunciadas señalan cambios de prioridad presupuestaria entre mandatos.»* | Cabecera analítica de Página de Tema. |
| 6 | **Cronología de verificación y BOE** | Secuencia de promesas que cambiaron de estado recientemente, vinculadas a fechas de publicación en el BOE o hitos oficiales. | Línea temporal horizontal anotada con nodos codificados por símbolo de estado. | Convierte una lista cronológica seca en relato visual de ritmo legislativo. | *«Los saltos a "Cumplida" se concentran tras los paquetes normativos de cierre de trimestre.»* | Parte inferior de Portada y apertura temporal de Tema. |
| 7 | **Hoja de vida de una promesa** | Trayectoria individual de un compromiso desde el discurso electoral hasta hoy, marcando anuncios, anteproyectos, leyes BOE y enmiendas. | Línea temporal vertical con tarjetas de evidencia fechadas y badges de fuente. | Permite al ciudadano auditar en 20 segundos por qué una promesa pasó de «En curso» a «Parcial» o «Incumplida». | *«Cada cambio de estado exige al menos una referencia primaria verificable.»* | Cuerpo principal del Artículo de Promesa (8 cols). |
| 8 | **Flujo de promesas: del programa a la realidad** | Cómo evolucionan las promesas desde su estado inicial (pendiente/en curso) hasta su resultado final al cierre de legislatura. | Diagrama aluvial / Sankey discreto de 3 columnas temporales (Año 1 → Año 2 → Cierre). | Hace visible cuántas promesas quedan bloqueadas en trámite y cuántas se transforman en cumplimiento parcial. | *«El mayor trasvase hacia "Parcial" procede de compromisos rebajados en trámite parlamentario.»* | Página de Gobierno (sección de balance histórico). |
| 9 | **Mapa de calor de actividad normativa (52 semanas)** | Intensidad de actualizaciones y publicaciones en el BOE vinculadas al seguimiento cada 3 horas. | Calendario en cuadrícula semanal (heatmap monocromo en tinta negra con 4 intensidades). | Revela parones estivales, campañas o semanas de decretos ómnibus sin inventar métricas complejas. | *«Semanas más oscuras coinciden con consejos de ministros previos al cierre del periodo de sesiones.»* | Página de Gobierno (pie de actividad) y archivo general. |
| 10 | **Velocidad de cumplimiento por legislatura** | Curva acumulada de promesas cumplidas según los meses transcurridos desde la investidura (Mes 0 a Mes 48). | Gráfico de líneas escalonadas superpuestas (legislatura actual en tinta gruesa, anteriores en gris punteado). | Responde a la pregunta justa: «¿va más rápido o más lento que gobiernos anteriores a esta misma altura del mandato?». | *«Comparación alineada por meses desde la investidura, no por año natural.»* | Página de Gobierno y dossier comparativo en Portada de fin de año. |
| 11 | **Brecha en metas cuantitativas** | Progreso real frente a objetivos numéricos concretos (p. ej. vivienda pública prometida, reducción de déficit, SMI objetivo). | Gráfico de bala (bullet chart) horizontal con barra de progreso y marca vertical de meta prometida. | Es la forma más honesta de medir objetivos numéricos exactos sin distorsionar proporciones. | *«La marca vertical señala la cifra literal prometida en investidura; la barra muestra el dato verificado hoy.»* | Páginas de Tema (Economía, Social, Medio Ambiente) y fichas cuantitativas. |
| 12 | **Variación acumulada de precios, salarios y vivienda** | Contraste directo entre la variación del SMI, la inflación acumulada y el precio medio de la vivienda desde el inicio del mandato. | Barras divergentes indexadas (base 100 = día de investidura) o variación porcentual acumulada. | Responde a la inquietud cotidiana del lector sobre poder adquisitivo real en una sola mirada. | *«Crecimiento nominal frente a coste de la vida desde el mismo mes de referencia.»* | Página de Gobierno (módulo económico ampliado) y Tema Economía/Social. |
| 13 | **Peso de las fuentes de verificación** | Proporción de evidencias aportadas por BOE/leyes, declaraciones oficiales y prensa citada en cada tema. | Barras apiladas horizontales por tipo de fuente primaria. | Demuestra transparencia metodológica: cuánto se sostiene en boletín oficial frente a declaraciones políticas. | *«Las promesas "Cumplidas" se apoyan de forma mayoritaria en leyes publicadas en el BOE.»* | Colofón metodológico y sidebar de Páginas de Tema. |
| 14 | **Tabla gráfica de hemeroteca económica** | Comparativa numérica exacta de los 9 indicadores entre todos los gobiernos registrados en la base de datos. | Tabla tipográfica con cifras tabulares y minigráficos de línea (sparklines) integrados por fila. | Une el rigor de archivo del broadsheet financiero con la lectura rápida de tendencia por fila. | *«Cifras alineadas a la derecha con fuentes oficiales (INE, Banco de España, Tesoro).»* | Página de Gobierno (pestaña histórica) y anexo económico. |

---

## Entregable 9 · Descripción y bocetos de las 4 páginas en retícula broadsheet

Los cuatro planos arquitectónicos se encuentran en `assets/layouts/` (con todas sus cajas de datos ficticios etiquetadas `MAQUETA · datos ficticios`):

1. **Portada (`assets/layouts/layout-portada.png`):**
   - **Banda superior:** Barra de utilidad (fecha, aviso de maqueta / ciclo de 3 horas, botón **Edición Día / Edición Noche**), cabecera `masthead.png` con doble filete Oxford y tira de navegación en versalitas para las 7 áreas temáticas.
   - **Cuerpo asimétrico 8 + 4 columnas:**
     - *Columna principal (8 cols):* Apertura con espacio reservado para el titular principal en `Playfair Display` sobre el ángulo superior izquierdo de `hero-portada.png`; debajo, el Gráfico 1 (Matriz Waffle 10×10) y dos o tres fichas destacadas de promesas con sello de tampón, duelo `"Lo que se dijo"` vs. `"Lo que se hizo"`, etiquetas de fuente y notas `[n]`.
     - *Columna lateral derecha (4 cols, separada por filete vertical fino):* Cuadro macroeconómico con gráfico de mancuernas para los 9 indicadores (`Inicio vs. Hoy`) y teletipo cronológico de `"Últimas actualizaciones (cada 3 horas)"`.
   - **Bajo el pliegue (12 cols tras filete Oxford):** Franja de las 7 áreas temáticas con sus 7 grabados xilográficos, barras apiladas al 100%, línea temporal anotada reciente y colofón con leyenda accesible y notas al pie.
2. **Página de Gobierno (`assets/layouts/layout-gobierno.png`):**
   - Cabecera compacta + ficha de legislatura (7 cols: presidente/coalición simulados en formato neutro, fechas, total auditado) junto a Scorecard general (5 cols: waffle + barra apilada).
   - Banda central de 12 cols con la rejilla 3×3 de **pequeños múltiplos** para los 9 indicadores económicos (`PIB`, `Paro`, `Empleo`, `Inflación`, `SMI`, `Vivienda`, `Deuda pública`, `Déficit`, `Prima de riesgo`).
   - Desglose horizontal por las 7 áreas temáticas y archivo filtrable de promesas a dos columnas con filetes verticales.
3. **Página de Tema (`assets/layouts/layout-tema.png`):**
   - Apertura editorial en 3 módulos: grabado del tema (2 cols), título + entradilla (6 cols) y barra de distribución de estado del área (4 cols).
   - Banda comparativa entre gobiernos (gráfico de pendientes) y barra fija de filtros en versalitas (`Estado`, `Gobierno`, `Orden`, `Búsqueda`).
   - Rejilla hemerográfica de 3 columnas (4+4+4) separadas por filetes verticales, cada tarjeta con sello, resumen dual y pie de fuente.
4. **Página de Promesa / Artículo (`assets/layouts/layout-promesa.png`):**
   - Miga de pan en versalitas (`Portada / Legislatura / Tema`) + titular del compromiso (9 cols) frente al sello oficial de tampón (3 cols) y fecha de última revisión.
   - **Módulo central de contraste (6 + 6 cols):** Izquierda `"LO QUE SE DIJO"` (cita literal entre comillas latinas y fuente original) vs. Derecha `"LO QUE SE HIZO"` (balance verificado y norma vigente).
   - **Cronología y pruebas (8 cols) + Dosier técnico lateral (4 cols):** Línea temporal vertical con hitos fechados y píldoras `BOE`, `Declaración` o `Medio citado`, acompañada a la derecha por responsables, plazos y promesas relacionadas, cerrando con el bloque numerado de notas al pie `[1] [2] [3]`.

---

## Anexo A · Registro de prompts de generación de imagen (en inglés)

> **Nota de producción:** 14 activos fueron generados directamente mediante el generador de imágenes IA (`masthead.png`, `favicon-dh.png`, `hero-portada.png`, `texture-newsprint.png`, `ornaments-dividers.png`, `og-card.png`, los 7 `topic-*.png` —con neutralización monocroma del remate metálico en `topic-foreign-policy.png`— y `stamp-pending.png`). Al alcanzarse temporalmente el límite de cuota de generación de imágenes (`HTTP 429 RESOURCE_EXHAUSTED`), los 4 sellos restantes (`stamp-kept.png`, `stamp-partial.png`, `stamp-in-progress.png`, `stamp-broken.png`) se renderizaron de forma determinista con Python + Pillow heredando el doble anillo desgastado exacto de `stamp-pending.png`, y los 4 planos arquitectónicos (`assets/layouts/layout-*.png`) se generaron también con Python + Pillow sobre la textura oficial de papel prensa.

- **`assets/masthead.png`:** `Original classic European broadsheet newspaper masthead header on completely flat solid off-white newsprint paper (#F4F0E6), wide horizontal layout. Centered bold refined high-contrast editorial serif wordmark reading exactly "Dicho vs. Hecho" in solid near-black ink (#1A1A1A), completely original typography (do not imitate New York Times, El Pais, El Mundo, or any real newspaper; no blackletter/gothic font). Framed directly above by a classic Oxford double horizontal hairline rule (thick outer, thin inner) and directly below by a matching double hairline rule enclosing a single crisp small-caps dateline row reading exactly "EDICIÓN ESPAÑA · ACTUALIZADO CADA 3 HORAS". Flat letterpress print look, ultra-subtle paper grain, generous whitespace, no gradients, no 3D, no shadows, no logos, no emblems.`
- **`assets/favicon-dh.png`:** `Square 1:1 editorial newspaper monogram icon for a favicon on completely flat solid off-white newsprint paper (#F4F0E6). Centered classic high-contrast serif letters "DH" in solid near-black ink (#1A1A1A), balanced and bold so it stays legible at 32x32 pixels, enclosed inside a crisp square double-line hairline border (thick outer rule, thin inner rule) with generous inner padding. Original classic broadsheet design, flat letterpress print aesthetic, no gradients, no 3D, no shadows, no extra text or symbols.`
- **`assets/hero-portada.png`:** `Wide horizontal editorial broadsheet hero illustration in classic 19th-century European woodcut and copperplate engraving style, solid near-black ink (#1A1A1A) on completely flat solid off-white newsprint paper (#F4F0E6). Composition designed for a newspaper front page: leave the entire upper-left and top third (about 40% of the canvas) completely empty clean #F4F0E6 newsprint space reserved for an overlaid headline. In the lower-center and right two-thirds, draw a classic symmetrical mechanical balance scale in fine engraved cross-hatching: on the left pan sits a clean engraved editorial speech bubble (representing what was promised, with simple abstract horizontal wavy lines inside, zero text); on the right pan sits a crisp engraved official gazette document sheet with a traditional circular blank wax seal ribbon and abstract printed rule lines (representing enacted law, zero legible text). Flat print look, subtle newsprint grain, no gradients, no 3D rendering, no photorealism, no text, no letters, no numbers, no people or faces, no party logos.`
- **`assets/texture-newsprint.png`:** `Seamless tileable background texture of clean matte off-white archival newsprint paper (#F4F0E6). Ultra-subtle organic recycled paper fibers, delicate fine matte grain, completely even uniform lighting from edge to edge with zero vignette, zero creases, zero stains, zero folds, zero shadows, zero text. Flat 2D high-resolution surface scan designed to tile seamlessly in CSS.`
- **`assets/ornaments-dividers.png`:** `Clean editorial typography specimen sheet of classic broadsheet newspaper ornaments, dividers, and fleurons printed in solid near-black ink (#1A1A1A) on completely flat solid off-white newsprint paper (#F4F0E6). Arranged neatly in 6 well-spaced centered horizontal rows with generous #F4F0E6 margins between them: row 1, a classic Oxford double horizontal rule with a small engraved diamond lozenge in the center; row 2, a single delicate vintage Aldus-leaf fleuron centered on a thin hairline rule; row 3, a classic engraved three-star asterism ornament; row 4, a tapered editorial swelling rule with a tiny symmetrical floral knot in the center; row 5, a small engraved botanical cul-de-lampe chapter endpiece; row 6, a crisp dotted hairline divider with small classic bracket terminals. Flat letterpress print style, crisp black ink lines, zero text, zero numbers, zero labels, no gradients, no 3D.`
- **`assets/og-card.png`:** `Social media sharing card template (1200x630 wide horizontal aspect ratio) styled as a classic broadsheet newspaper front-page cutout on completely flat off-white newsprint paper (#F4F0E6) with subtle paper grain. Framed cleanly by a crisp classic double-rule border in near-black ink (#1A1A1A). Across the top inside the border: an original high-contrast editorial serif masthead reading exactly "Dicho vs. Hecho" with a thin horizontal rule below and small-caps subline "EDICIÓN ESPAÑA · ACTUALIZADO CADA 3 HORAS". Leave the entire central and left body area (more than 60% of the card) completely blank clean #F4F0E6 newsprint space for a dynamic headline to be placed later. In the bottom-right corner, include a small subtle classic woodcut engraving vignette of a balanced scale (no text). Along the bottom inner hairline footer rule, place five tiny flat square colour swatches in order (#0CA30C, #FAB219, #EC835A, #D03B3B, #7A7770). Flat print look, no gradients, no 3D, no photos, no faces, no extra placeholder text in the blank headline area.`
- **Estilo compartido de los 7 temas (`assets/topic-*.png`):**
  - *Prefijo:* `Classic 19th-century European broadsheet editorial woodcut engraving spot illustration, fine crisp cross-hatching and line work, solid near-black ink (#1A1A1A) isolated cleanly on completely flat solid off-white newsprint paper (#F4F0E6). Centered balanced vignette with generous clean #F4F0E6 margin on all sides.`
  - *Sufijo:* `Flat letterpress print look, subtle ink texture, no gradients, no 3D, no photorealism, no borders or frames, no text, no letters, no numbers, no faces of real people, no political symbols or logos.`
  - `topic-social.png`: `Subject: an open hardcover book resting beside a small classic terraced house silhouette and a gently coiled traditional stethoscope, symbolizing public education, housing, and healthcare.`
  - `topic-economy.png`: `Subject: a classic wooden frame abacus and a neat stack of plain blank unbranded coins beside a single tied sheaf of wheat, symbolizing economy, finance, and labour, with zero currency symbols or numbers.`
  - `topic-environment.png`: `Subject: a graceful engraved oak tree and a slim stylized wind turbine rising gently above stylized flowing river waves in a harmonious circular vignette, symbolizing ecology, clean energy, and water.`
  - `topic-infrastructure.png`: `Subject: a classic multi-arch stone and iron railway viaduct bridge with a sleek simplified passenger train crossing over the central arch, symbolizing public transport and civil engineering.`
  - `topic-institutions.png`: `Subject: three classical neoclassical fluted stone columns supporting a simple triangular pediment with a wooden judge gavel resting horizontally on the base steps (generic classical architecture, not any real building), symbolizing democratic institutions and justice.`
  - `topic-foreign-policy.png`: `Subject: an antique engraved terrestrial globe tilted on a classic turned wooden stand with a delicate olive branch resting horizontally at its base, symbolizing diplomacy and international relations.`
  - `topic-legislation.png`: `Subject: a neatly rolled parchment scroll tied with a ribbon and blank circular wax seal beside an antique glass inkwell and a classic fountain pen nib, symbolizing lawmaking and official gazette decrees.`
- **Estilo compartido de los 5 sellos (`assets/stamp-*.png`):**
  - *Base:* `Vintage archival rubber-stamp icon centered on completely flat solid off-white newsprint paper (#F4F0E6). Flat 2D distressed rubber-stamp ink texture with subtle authentic dry-ink speckles, crisp circular double-ring stamp border, generous clean #F4F0E6 margin around the stamp, no gradients, no 3D, no shadows, no photorealism.`
  - `stamp-kept.png`: `Ink colour strictly solid vivid editorial green (#0CA30C). Inside the circular double-ring stamp: a bold crisp checkmark symbol centered above clean uppercase condensed sans-serif stamp lettering reading "CUMPLIDA".`
  - `stamp-partial.png`: `Ink colour strictly solid warm amber-gold (#FAB219). Inside the circular double-ring stamp: a bold crisp half-filled circle symbol centered above clean uppercase condensed sans-serif stamp lettering reading "PARCIAL".`
  - `stamp-in-progress.png`: `Ink colour strictly solid terracotta-orange (#EC835A). Inside the circular double-ring stamp: a bold crisp simple hourglass symbol centered above clean uppercase condensed sans-serif stamp lettering reading "EN CURSO".`
  - `stamp-broken.png`: `Ink colour strictly solid editorial crimson red (#D03B3B). Inside the circular double-ring stamp: a bold crisp X-cross symbol centered above clean uppercase condensed sans-serif stamp lettering reading "INCUMPLIDA".`
  - `stamp-pending.png`: `Ink colour strictly solid neutral archival grey (#7A7770). Inside the circular double-ring stamp: a bold crisp minimal hollow clock/circle-dash symbol centered above clean uppercase condensed sans-serif stamp lettering reading "PENDIENTE".`
- **Planos de página (`assets/layouts/layout-*.png`):**
  - `layout-portada.png`: `Clean editorial newspaper page-layout wireframe blueprint of a Front Page ("PORTADA") on a 12-column broadsheet grid in near-black ink (#1A1A1A) on flat off-white newsprint (#F4F0E6): masthead, 7-topic strip, 8-column lead story with hero illustration, waffle chart ("MAQUETA · datos ficticios") and 2 promise cards, 4-column macro dumbbell chart rail ("MAQUETA · datos ficticios"), 7-topic woodcuts strip, 100% stacked bar chart, and colophon.`
  - `layout-gobierno.png`: `Clean editorial newspaper page-layout wireframe blueprint of a Government Profile Page ("PÁGINA DE GOBIERNO") on a 12-column broadsheet grid in near-black ink (#1A1A1A) on flat off-white newsprint (#F4F0E6): compact masthead, term header + scorecard, 3x3 small-multiples grid of 9 economic indicators ("MAQUETA · datos ficticios"), 7-topic breakdown, and 2-column promise ledger.`
  - `layout-tema.png`: `Clean editorial newspaper page-layout wireframe blueprint of a Topic Section Page ("PÁGINA DE TEMA") on a 12-column broadsheet grid in near-black ink (#1A1A1A) on flat off-white newsprint (#F4F0E6): compact masthead, spot illustration box + serif title + status bar, cross-government slope chart ("MAQUETA · datos ficticios"), filter bar, and 3-column promise archive.`
  - `layout-promesa.png`: `Clean editorial newspaper page-layout wireframe blueprint of a Single Promise Article Page ("ARTÍCULO DE PROMESA") on a 12-column broadsheet grid in near-black ink (#1A1A1A) on flat off-white newsprint (#F4F0E6): compact masthead, breadcrumb, headline + status stamp, side-by-side "LO QUE SE DIJO" vs. "LO QUE SE HIZO", vertical evidence timeline ("CRONOLOGÍA Y PRUEBAS"), dossier sidebar, and numbered footnotes.`

---

## Anexo B · Inventario de archivos producidos

| Archivo producido | Ruta sugerida en el proyecto | Descripción |
|---|---|---|
| `guia-diseno.md` | `docs/guia-diseno.md` | Guía de estilo broadsheet, programa de 14 gráficos, descripción de 4 páginas y prompts |
| `mockup-portada.html` | `mockup-portada.html` | Maqueta HTML+CSS autónoma de la portada con 4 gráficos SVG inline y Edición Noche |
| `assets/masthead.png` | `assets/masthead.png` | Cabecera tipográfica "Dicho vs. Hecho" con filetes Oxford y dateline |
| `assets/favicon-dh.png` | `assets/favicon-dh.png` | Monograma cuadrado "DH" para favicon |
| `assets/hero-portada.png` | `assets/hero-portada.png` | Grabado principal de balanza (globo de diálogo vs. boletín oficial sellado) |
| `assets/texture-newsprint.png` | `assets/texture-newsprint.png` | Textura continua sin costuras de papel prensa `#F4F0E6` |
| `assets/ornaments-dividers.png` | `assets/ornaments-dividers.png` | Hoja de 6 ornamentos, divisores y florones tipográficos |
| `assets/og-card.png` | `assets/og-card.png` | Plantilla social Open Graph (`1200×630`) con área libre para titular |
| `assets/topic-social.png` | `assets/topic-social.png` | Grabado temático: Social (educación, vivienda, sanidad) |
| `assets/topic-economy.png` | `assets/topic-economy.png` | Grabado temático: Economía (ábaco, monedas lisas, espigas) |
| `assets/topic-environment.png` | `assets/topic-environment.png` | Grabado temático: Medio Ambiente (roble, aerogenerador, río) |
| `assets/topic-infrastructure.png` | `assets/topic-infrastructure.png` | Grabado temático: Infraestructuras (viaducto ferroviario) |
| `assets/topic-institutions.png` | `assets/topic-institutions.png` | Grabado temático: Instituciones (columnas neoclásicas y mazo) |
| `assets/topic-foreign-policy.png` | `assets/topic-foreign-policy.png` | Grabado temático: Política Exterior (globo terráqueo y rama de olivo) |
| `assets/topic-legislation.png` | `assets/topic-legislation.png` | Grabado temático: Legislación (pergamino sellado, tintero y plumilla) |
| `assets/stamp-kept.png` | `assets/stamp-kept.png` | Sello de tampón: Cumplida (`#0CA30C` + `✓`) |
| `assets/stamp-partial.png` | `assets/stamp-partial.png` | Sello de tampón: Parcial (`#FAB219` + `◐`) |
| `assets/stamp-in-progress.png` | `assets/stamp-in-progress.png` | Sello de tampón: En curso (`#EC835A` + `◷`) |
| `assets/stamp-broken.png` | `assets/stamp-broken.png` | Sello de tampón: Incumplida (`#D03B3B` + `✕`) |
| `assets/stamp-pending.png` | `assets/stamp-pending.png` | Sello de tampón: Pendiente (`#7A7770` + `○`) |
| `assets/layouts/layout-portada.png` | `assets/layouts/layout-portada.png` | Plano broadsheet de la Portada |
| `assets/layouts/layout-gobierno.png` | `assets/layouts/layout-gobierno.png` | Plano broadsheet de la Página de Gobierno |
| `assets/layouts/layout-tema.png` | `assets/layouts/layout-tema.png` | Plano broadsheet de la Página de Tema |
| `assets/layouts/layout-promesa.png` | `assets/layouts/layout-promesa.png` | Plano broadsheet de la Página de Promesa / Artículo |
