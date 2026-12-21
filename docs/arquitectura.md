# Arquitectura actual — base espacial para la demo v2

Actualizado el 2026-12-21. Describe implementación existente; los módulos futuros se rigen por [03](../03_TECNOLOGIAS_Y_ARQUITECTURA.md). I1 sigue pendiente de validación en dispositivo real.

`apps/web/src/app` posee el ciclo de vida. Crea input, mundo local, caché, renderer y controles de medios; desmonta listeners, ResizeObserver, rAF, temporizador del tren, imágenes y pistas de captura al salir. Detiene el dibujo en segundo plano y programa el próximo cuadro del tren sin redibujar durante las pausas de 15 segundos. El límite visual es 30 FPS, con simulación basada en tiempo y subpasos de hasta dos unidades.

`engine/input` traduce teclado y arrastres sobre el canvas a un vector normalizado. El arrastre toma el punto de contacto como centro de un joystick invisible de radio 64 px CSS. Conserva intensidad, aplica zona muerta y libera el control en blur, foco editable, pointercancel y pérdida de captura. La velocidad base es 240 unidades de mapa por segundo. E o un toque corto interactúan; R vuelve a la entrada y C/M alternan cámara/micrófono.

`ui/office-menu` gestiona el ingreso con nombre y un diálogo nativo con pestañas de perfil, audio, cámara, pantalla y música. Escape o el engranaje abren la configuración durante el recorrido. El registro de paneles abiertos de `app/main` mantiene `Input.setEnabled(false)` mientras haya cualquier diálogo activo. El escenario continúa dibujándose. `ui/preferences` conserva nombre y niveles en `sessionStorage`. No restaura permisos ni reproducción.

`ui/wardrobe` comparte la colección entre entrada y perfil. `ui/preferences` valida los diseños, guarda la selección y la mascota en `localStorage` y recupera el diseño anterior de la pestaña si aún existe. El evento `storage` sincroniza los cambios entre pestañas del mismo origen.

`engine/companion` registra los pasos resueltos por el motor y sigue ese camino con una huella de 18 × 7. Al detenerse busca un espacio visible y comprueba el trayecto de ida y vuelta. La mascota queda fuera de los obstáculos del jugador.

`media/local-media` pide cámara y micrófono sólo por acción del usuario, con solicitudes y pistas independientes. Configuración muestra los controles, estado y vista previa; C/M permiten encender, apagar o cancelar una solicitud pendiente durante el recorrido. Las pistas se detienen al apagar, salir al inicio o desmontar la aplicación. Esta etapa no publica medios a otros participantes.

`media/audio-mixer` crea Web Audio bajo demanda: micrófono → ganancia → medidor → MediaStream de salida; voces recibidas → ganancia de voces → altavoces; música → ganancia de música → altavoces. El micrófono nunca se conecta a los altavoces. Incluye un ambiente instrumental sintetizado y reproducción de archivos locales mediante URLs temporales que libera al reemplazarlos o salir de la aplicación. `connectParticipant` es el punto de conexión para el futuro transporte de llamadas; todavía no recibe participantes remotos. Ver [menú y configuración](menu-configuracion.md).

`engine/world` es **una demostración local**, sin autoridad de permisos. Usa una escena fija de 1920×1080 y una caja de pies para resolver movimiento contra colliders definidos aparte del fondo PNG. Guarda localmente el estado limpio/marcado del pizarrón. Las estructuras de puertas y portales siguen disponibles en el contrato para etapas futuras, pero no se usan en esta oficina.

`ui/board-panel` abre el editor por E/interacción cercana y la presentación desde el pizarrón o Configuración → Pantalla. `ui/drawing-surface` conserva un bitmap lógico transparente de 960×540 sobre fondo visual blanco, usa coordenadas de puntero transformadas desde CSS y no redimensiona el documento al cambiar la ventana. Lápiz/goma actúan con composición source-over/destination-out; líneas y figuras se previsualizan restaurando el estado anterior al arrastre. Historial acotado a ocho snapshots, compartido entre deshacer y rehacer, de unos 16 MiB en total más el documento y el trazo activo. La presencia de alfa determina `world.boardDirty` tras cada operación. Cerrar conserva el dibujo; salir al inicio o recargar lo descarta.

`media/screen-share` captura con `getDisplayMedia` exclusivamente desde una acción del usuario. Mantiene sus pistas separadas de cámara y micrófono, descarta solicitudes obsoletas y escucha el fin de la pista de vídeo desde el navegador. `board-panel` reproduce la vista previa sin sonido ni espejo, y sólo mientras se ve la pestaña Pantalla. Cerrar el panel, salir o desmontar detiene todas las pistas de presentación. La propiedad `stream` prepara la integración con un futuro transporte; hoy no hay reserva de servidor ni transmisión entre usuarios. Ver [pizarrón y presentación](pizarron-presentacion.md).

`rendering` dibuja el fondo y recorta el tren dentro de los ventanales. La capa de mobiliario de la pared cubre el tren y queda detrás del personaje. Los objetos independientes se ordenan por profundidad. Las colisiones transforman los rectángulos locales con el mismo pivote y escala que el sprite. La caché carga una imagen por atlas y reutiliza sus regiones. La escala de pantalla se limita a DPR 2 y el presupuesto de imágenes decodificadas es de 64 MiB.

`packages/contracts` valida la forma, referencias y geometría del mapa. El mapa `demo-v6` en `data/demo-map.json` tiene una escena, 15 obstáculos fijos, 21 objetos y cinco zonas interactivas. El esquema de mapa y escena v2 incluye `avatar.models` y los tiempos del tren. El protocolo de comandos conserva su versión. El build verifica firma PNG, hash y dimensiones. Ver [guía de ajuste](ajuste-mapa-oficina.md).

El editor y el generador de PNG comparten el [molde de avatar](../apps/web/src/avatar/art.ts). El navegador compone el atlas personalizado al aplicar el diseño y reutiliza los mismos recortes, pivote y tiempos que en los modelos iniciales. El motor calcula el contacto por eje con la caja de los pies y permite deslizarse en diagonal. Cada fila de sillas laterales tiene su propia profundidad.

`apps/api` usa Fastify con límites de payload y validación de parámetros. Expone únicamente salud y el manifest público. Los contratos de comando propuestos son comprobados en pruebas, pero aún no existe un endpoint WS. No hay persistencia, login simulado, roles locales ni tokens multimedia.

## Límites para los siguientes módulos

| Módulo futuro | Responsabilidad y condición de entrada |
| --- | --- |
| API sessions/presence | Acceso sin cuenta, enlace de sesión, credencial temporal, diez plazas, reconexión y expiración en memoria |
| API realtime/world | Conexión validada por sesión, una presencia por credencial, epoch, límites y autoridad espacial con geometría compartida |
| Web realtime | Predicción/ACK, reconexión y descarte de eventos de otra epoch/mapVersion |
| Web/API media | SFU recomendada: LiveKit bajo demanda, audiencia por ambiente/proximidad, cámara/mic/pantalla independientes y revocación efectiva |
| Web/API chat/whiteboard | Chat y trazos temporales del ambiente, lápiz/goma, limpio/sucio en mapa y presentación en panel |
| Web computers | Panel de enlaces HTTPS externos a Google Workspace configurados en la plantilla |
| Web/API games | Snake con montaje/desmontaje y Pong autoritativo, sin economía inferida |

Estos módulos se incorporarán con implementación y pruebas en I2–I4. No se agregan SDKs sin uso a I1. Cuentas, equipos, horarios, PostgreSQL, OAuth/APIs de Google, catálogo comercial y editor quedan fuera del plan; no hay I5 de esta entrega.

Los tipos de dominio expresan ahora participantes y sesiones temporales, pero no implementan el servicio ni hacen efectivo el límite de diez. El esquema del mapa incluye los dos estados oficiales del pizarrón y su transformación compartida; todavía necesita ampliarse para máscaras de ropa, bloqueos acústicos e interacciones definitivas de 08.

La pre-alpha vive aislada en `legacy/pre-alpha`; el nuevo grafo de imports no incluye PeerJS, BroadcastChannel, Tailwind CDN ni los antiguos handlers.
