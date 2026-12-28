# Inventario de arte

## Estudio · demo-v6

El [creador](../apps/web/src/ui/designer.ts) y la [oficina personalizada](../apps/web/src/rendering/layout-art.ts) comparten el dibujo de cada pieza. El [contrato del plano](../packages/contracts/src/layout.ts) define las medidas y las bases físicas en píxeles de arte. El cliente y el servidor reconstruyen las colisiones y los puntos de interacción a escala ×4. El mapa original queda intacto. Si se agrega una pieza hay que revisar sus dimensiones, su base física, la profundidad y su representación individual.

El [catálogo](../apps/web/src/engine/catalog.ts) identifica cada pieza por familia y tipo. Los [sillones y mesas de centro](../apps/web/src/rendering/furniture.ts) se dibujan en memoria a 82 × 43 y 56 × 32 píxeles respectivamente. La tienda y la oficina usan las mismas capas de [Studio](../apps/web/src/rendering/studio.ts). Se conservan los anclajes, la profundidad y las colisiones del estudio.

Los [acabados](../apps/web/src/rendering/finishes.ts) usan las áreas de suelo y pared del fondo y los colores del mobiliario de `scripts/art/props.mjs`. Las [decoraciones](../apps/web/src/rendering/decorations.ts) reemplazan regiones de la pared o las macetas. Las [animaciones](../apps/web/src/rendering/motion.ts) comparten el ciclo de dibujo y cada una reutiliza un lienzo pequeño. Las posiciones y cámaras de la [vista previa](../apps/web/src/rendering/shop-preview.ts) están en píxeles del arte del estudio. Si se modifica la geometría de los PNG originales, hay que revisar esas regiones, colores y cámaras.

La pista instrumental [Lluvia de neón](../apps/web/public/assets/music/lluvia-de-neon.mp3) se generó para Pixel Office con Sound. Dura 64 segundos. Se ajustó el volumen al de Café junto al tren, se suavizaron los extremos y se exportó a MP3 estéreo de 48 kHz. Se descarga al iniciar la reproducción.

El rediseño del 21 de diciembre de 2026 usa 20 PNG con 64 regiones en `apps/web/public/assets/studio/`. Los personajes se generan con el [molde compartido](../apps/web/src/avatar/art.ts) y la oficina desde [scripts/art](../scripts/art). La [guía de ajuste](ajuste-mapa-oficina.md) describe sus medidas y animaciones.

## Entrega anterior · demo-v5

El resto de este inventario describe el material histórico de la pre-alpha.

Revisado el 2026-10-08. Contrato vigente: [08](../08_CONTRATO_ASSETS_Y_MAPAS.md). Los tamaños se leyeron de los archivos locales; no acreditan por sí solos escala de mundo, transparencia, pivots ni aprobación visual.

## Entrega reciente recibida

Base de las rutas: `legacy/pre-alpha/assets/images/`. Estos diecisiete archivos son la entrega reciente señalada por el usuario, aunque estén dentro de la carpeta legacy. Se conservan sus nombres originales durante la recepción.

| Ruta relativa | Dimensiones (px) | Bytes |
|---|---|---:|
| `floors/PISO-export.png` | 344 × 344 | 2685 |
| `furniture/chair/SILLA -X.png` | 133 × 150 | 1232 |
| `furniture/chair/SILLA -Y.png` | 133 × 150 | 1440 |
| `furniture/chair/SILLA X.png` | 133 × 150 | 1248 |
| `furniture/chair/SILLA Y.png` | 133 × 150 | 1230 |
| `furniture/table/escritorio -x.png` | 584 × 698 | 5490 |
| `furniture/table/escritorio -y.png` | 992 × 740 | 7018 |
| `furniture/table/escritorio x.png` | 554 × 722 | 5575 |
| `furniture/table/escritorio y.png` | 818 × 662 | 6477 |
| `sample/WhatsApp Image 2026-09-30 at 02.20.03.jpeg` | 1600 × 900 | 218891 |
| `avatar/man/avatar-hombre-X.png` | 45 × 66 | 154 |
| `avatar/man/avatar-hombreX.png` | 45 × 66 | 150 |
| `avatar/man/avatar-hombreY.png` | 45 × 66 | 165 |
| `avatar/man/avatar-hombre-Y.png` | 45 × 66 | 590 |
| `ensambled/total-office.jpeg` | 1600 × 900 | 215554 |
| `ensambled/SIN MUEBLESL.png` | 1920 × 1080 | 52746 |
| `furniture/PLANTASL.png` | 906 × 804 | 10607 |

También se recibieron `legacy/pre-alpha/assets/gifs/avatar/man/avatar-hombre-X.gif`, `avatar-hombreX.gif`, `avatar-hombreY.gif` y `avatar-hombre-Y.gif`, todos de 45 × 66 píxeles. Sus secuencias tienen respectivamente 3, 3, 2 y 2 cuadros. Los PNG representan reposo y los GIF movimiento. `-X` corresponde a izquierda/A, `X` a derecha/D, `Y` a arriba/W y `-Y` a abajo/S. `legacy/pre-alpha/assets/gifs/train/Tren .gif` mide 450 × 450 píxeles y contiene 88 cuadros de 100 ms (8,8 segundos).

`SIN MUEBLESL.png` define el fondo visible. `escritorio -x.png`, dos instancias de `escritorio -y.png`, `SILLA X.png`, dos instancias de `SILLA Y.png` y `PLANTASL.png` se colocan como objetos separados; las demás piezas permanecen como originales recibidos. `total-office.jpeg` guía su distribución. El avatar conserva la correspondencia de direcciones indicada arriba.

## Paquete todavía incompleto

No se identificaron en esta entrega reciente exports nuevos para:

- Avatar femenino de cuatro vistas y máscaras/capas de ropa para ambos avatares.
- Arcade Snake, estación Pong e iconos de UI.
- Metadatos de escala, pivots, colliders, profundidad, acústica e interacción.
- Referencias de todas las escenas, fuentes editables disponibles y registro de autoría/versión.

Hay otras imágenes antiguas de computadora, sillas y arcade en legacy; su existencia no las convierte en exports finales de esta entrega ni resuelve automáticamente estos faltantes.

## Estado de integración

El mapa actual `packages/contracts/data/demo-map.json` usa `demo-v5` y una escena de 1920×1080. `scripts/generate-demo-assets.mjs` copia el fondo y los cinco PNG originales usados en siete muebles sin alterar sus píxeles, conserva los cuatro PNG del avatar y extrae diez cuadros de sus GIF para el canvas. El avatar se dibuja a escala 2 sobre todo el fondo. Sus pies tienen una caja de 30×12 unidades independiente del sprite. Hay 11 colliders fijos, incluido uno continuo para el pizarrón, y siete objetos opacos con collider y profundidad independientes. `?debug=colliders` muestra su alineación. [Campos de ajuste](ajuste-mapa-oficina.md).

El manifest contiene 112 imágenes: fondo, siete instancias PNG de muebles, dos estados del pizarrón, cuatro PNG de reposo, diez cuadros de movimiento del avatar y 88 cuadros del tren reducidos a 156 × 156 píxeles. Los muebles integrados en la pared permanecen en el fondo. Los PNG oficiales `furniture/board/PIZARRA-clear.png` (2530 bytes) y `PIZARRA-dirty.png` (3200 bytes) miden 260 × 280 píxeles y se reflejan horizontalmente sobre el pizarrón del fondo. El estado sucio se superpone al limpio para conservar las patas transparentes en su export. E dibuja o borra. El tren pasa por las ventanas de derecha a izquierda, con 15 segundos sin tren entre animaciones.

La integración final debe confirmar la geometría, las máscaras y el tamaño del avatar contra el fondo original y un dispositivo físico. Dimensiones de archivo, unidades lógicas y tamaño CSS son conceptos distintos.

La autoría y versión de la entrega se registrarán con Peredo antes de cerrar aceptación de arte. El generador de assets provisionales seguirá separado para evitar sobrescribir los exports finales.
