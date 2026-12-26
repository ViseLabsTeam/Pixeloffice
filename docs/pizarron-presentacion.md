# Pizarrón y presentación de pantalla

El editor funciona en modo individual o compartido. A solas ves una vista previa. En una sala podés presentar a quienes elijan ver tu pantalla.

## Dibujar en equipo

1. Creá una sala y compartí su enlace. Cada persona debe entrar a esa misma sala y abrir el pizarrón de la oficina o elegir **Equipo → Sala → Abrir pizarrón compartido**.
2. Hasta diez personas pueden dibujar, trazar figuras y borrar al mismo tiempo. Cada una elige su herramienta y su color. El panel indica quién más está dibujando y muestra los trazos en curso, incluso si llegás después de que empezaron.
3. Al soltar el puntero, el servidor confirma el trazo completo en el mismo orden para todos. Las vistas previas canceladas o interrumpidas por una desconexión desaparecen. El PNG y el estado del mueble reflejan los trazos confirmados.

El servidor conserva hasta 160 trazos de hasta 120 puntos cada uno. En la sala solo se puede deshacer el último trazo si es propio y rehacerlo mientras nadie dibuje encima. Limpiar pide confirmación, afecta a todos y vacía el historial. El dibujo individual queda separado y vuelve al abandonar la sala.

## Dibujar

1. Hacer clic o tocar directamente el pizarrón visible, incluso desde la mesa de reuniones. Al acercarse también se puede pulsar **E**, usar **Abrir el pizarrón** o dar un toque corto en el escenario. Arrastrar sigue moviendo al personaje.
2. Elegir **Lápiz**, **Goma**, **Línea**, **Rectángulo** o **Elipse**. Dibujar con mouse, lápiz táctil o dedo.
3. Elegir color de la paleta o del selector personalizado, grosor de 1–48 píxeles del documento y relleno para figuras.
4. **Deshacer / Rehacer** recorren hasta ocho operaciones. **Limpiar** vacía el lienzo y también es reversible con Deshacer.
5. **Guardar PNG** descarga una imagen de 960×540 con fondo blanco.
6. **Escape** o **Cerrar pizarrón** cierran el panel sin perder los trazos. **R** devuelve al avatar a la entrada y conserva el dibujo. Salir al inicio o recargar descarta el documento.

Atajos dentro del editor: **B** lápiz, **E** goma, **L** línea, **R** rectángulo, **O** elipse, **Ctrl/Cmd+Z** deshacer, **Ctrl/Cmd+Shift+Z** o **Ctrl/Cmd+Y** rehacer. No actúan mientras se edita un campo. El avatar permanece detenido mientras el panel está abierto.

El sprite del mapa es limpio si no quedan píxeles con alfa y sucio si hay trazos. Abrir el panel por sí solo no dibuja ni borra. El dibujo nunca se estampa sobre el PNG del mapa. Los colliders y el orden de renderizado conservan sus valores.

### Distribución del editor — 2026-10-10

El panel ocupa casi toda la pantalla. Herramientas, colores, acciones, pestañas, presentación y cierre se organizan en una columna izquierda con desplazamiento independiente. La derecha queda para el lienzo o la vista de presentación, aprovechando toda la altura. Un `ResizeObserver` ajusta el tamaño visual del lienzo al espacio disponible conservando su proporción; el bitmap de 960×540, los trazos y el historial no se redimensionan. Las pestañas verticales admiten flechas arriba/abajo, Inicio y Fin.

## Presentar pantalla

1. Abrir **Presentar pantalla** dentro del pizarrón, o **Configuración → Pantalla → Abrir presentación**.
2. En una sala, pulsar **Reservar turno** y luego **Elegir pantalla**. A solas, pulsar **Presentar pantalla**. La casilla **Incluir audio** permite solicitar el audio de la fuente.
3. Elegir fuente y permisos en el selector del navegador. El soporte de audio depende del navegador y de la fuente elegida.
4. La vista previa conserva proporción, no se refleja y no reproduce audio localmente. La cámara y el micrófono mantienen sus estados.
5. Detener con el botón del panel, con el control del navegador o cerrando el pizarrón. Todas las pistas capturadas se liberan, incluso si una solicitud cancelada se resuelve más tarde.

Se puede cambiar a la pestaña Dibujar sin detener una presentación activa; el botón **Detener presentación** permanece visible en el encabezado. Cerrar el panel sí finaliza la captura. No se reanuda automáticamente al volver.

Si no hay soporte de captura, el panel lo indica y permite seguir dibujando. Permiso denegado, selección cancelada o fuente no disponible dejan posibilidad de reintento. La captura requiere un contexto compatible como HTTPS o localhost. No se afirma compatibilidad con dispositivos físicos no probados.

## Implementación

| Archivo | Responsabilidad |
| --- | --- |
| `apps/web/src/ui/drawing-surface.ts` | Bitmap de 960×540, punteros, herramientas, goma real, figuras, historial, detección de trazos y exportación PNG. |
| `apps/web/src/ui/board-panel.ts` | Diálogo, pestañas, herramientas, atajos, foco y vista previa de presentación. |
| `apps/web/src/ui/board.css` | Distribución del editor, lienzo adaptable, herramientas y presentación. |
| `apps/web/src/media/screen-share.ts` | Captura de pantalla, permiso, cancelación, fin externo y liberación de pistas. |
| `apps/web/src/app/main.ts` | Acción E, estado limpio/sucio, bloqueo por paneles y fin de sesión. |
| `apps/web/index.html` | Controles, etiquetas y mensajes de ambas vistas. |

El bitmap mantiene tamaño fijo; las coordenadas CSS de cada puntero se transforman a píxeles del documento con el rectángulo visible del canvas. Cambiar la resolución de pantalla sólo cambia su tamaño visual. `HISTORY_LIMIT` limita a ocho snapshots entre deshacer y rehacer: unos 16 MiB, además del bitmap y una copia del trazo activo. No se guarda el dibujo en almacenamiento persistente.

El servidor concede un turno por sala. Lo libera al cancelar, cortar la conexión o cerrar la presentación. Si no se confirma la captura en un minuto, la reserva vence. La pantalla y su audio viajan por una conexión WebRTC independiente por espectador. [Detalles de las llamadas](llamadas.md).

## Antecedentes del editor original

`npm run build` completó TypeScript, validación de las 112 imágenes y compilación de API/web. Se actualizaron las comprobaciones existentes del pizarrón para que abrirlo no altere su estado y para usar el lienzo al dibujar/borrar. No se ejecutaron pruebas automatizadas, recorridos de navegador ni selección de una pantalla real en esta entrega.
