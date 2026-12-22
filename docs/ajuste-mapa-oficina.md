# Estudio · ajuste de la oficina

El mapa `demo-v6` usa una cuadrícula de 480 × 270. Cada píxel equivale a 4 unidades del mundo de 1920 × 1080. El origen está arriba a la izquierda. Canvas ajusta la cámara al tamaño de la pantalla sin suavizar el dibujo.

## Archivos editables

| Archivo | Qué permite cambiar |
|---|---|
| [art.ts](../apps/web/src/avatar/art.ts) | Paletas, peinados, rasgos, accesorios, ropa y pasos que comparten la exportación y el editor. |
| [office.mjs](../scripts/art/office.mjs) | Piso, paredes, cielo, aberturas, tren y muebles que están contra la pared. |
| [props.mjs](../scripts/art/props.mjs) | Puestos de trabajo, plantas, sala de reuniones, café y estados del pizarrón. |
| [office-layout.mjs](../scripts/office-layout.mjs) | Posiciones en la cuadrícula, obstáculos fijos, recortes del tren y zonas de interacción. |
| [generate-demo-assets.mjs](../scripts/generate-demo-assets.mjs) | Pivotes, bases sólidas y profundidad de cada mueble, animaciones y exportación del mapa. |

Usá `node scripts/generate-demo-assets.mjs` tras editar. El comando genera los PNG en `apps/web/public/assets/studio` y el manifest en `packages/contracts/data/demo-map.json`. Verificá ambos con `npm run build` y `npm test`.

## Movimiento y profundidad

Los cuatro atlas tienen las filas frente, derecha, espalda e izquierda. Cada fila incluye reposo y dos pasos. El ciclo alterna paso, reposo, paso opuesto y reposo con 125 ms por cuadro. El pivote de los pies está en (12, 34) dentro de cada cuadro de 24 × 36. La colisión del avatar es de 30 × 12 unidades del mundo, independiente del modelo.

Las posiciones de `workstations` ubican la esquina superior izquierda de cada conjunto de escritorio y silla. La interacción se mueve con el conjunto. El punto `seat` marca el centro del borde superior del respaldo. Al sentarse, el avatar conserva su posición transitable para levantarse al cerrar el panel. La mascota elige el lado desde el que se acercó el personaje. La zona `meeting` rodea la mesa de reuniones y da acceso a Scrum. El pizarrón tiene prioridad en la franja donde ambas zonas se tocan.

Los rectángulos locales de los muebles se miden en píxeles de su PNG. El motor los transforma mediante `posición + (coordenada − pivote) × escala`. Las macetas bloquean el paso por la base y permiten pasar detrás de las hojas. La línea de profundidad determina si el mueble se dibuja delante del avatar.

El tren se desplaza durante 8,5 segundos y espera 15 segundos entre recorridos. El recorte omite los marcos de las ventanas. Los objetos del alféizar se dibujan encima del tren. El pizarrón muestra la capa de trazos sobre el panel limpio cuando hay tinta en el editor.

En desarrollo, abrí [la vista de colisiones](http://127.0.0.1:5173/?debug=colliders&x=720&y=606) para ver obstáculos en cian, profundidad en naranja, interacciones en amarillo y pies en verde. Para revisar el pizarrón usá `x=1692&y=352`.
