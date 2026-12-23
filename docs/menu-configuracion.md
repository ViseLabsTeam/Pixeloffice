# Menú de entrada y configuración

Implementación local incorporada el 2026-10-09. No implementa todavía sesiones compartidas ni llamadas entre participantes.

## Crear un avatar

Elegí un modelo de partida y pulsá **Personalizar avatar** en el inicio o en **Configuración → Perfil**. Las pestañas agrupan pelo y piel, rasgos de la cara, ropa y accesorios. El botón **+** de cada fila permite elegir un color libre. Los lentes se pueden combinar con aros o auriculares.

Las flechas giran la vista previa y **Caminar** muestra los pasos. **Restablecer** recupera el diseño que abriste. Cerrá con la X o Escape para descartar cambios.

El nombre del diseño identifica al avatar en tu colección y es independiente de tu nombre en la oficina. **Guardar avatar** crea un diseño a partir de un modelo base o actualiza el que abriste. Usá **Guardar copia** para conservar ambas versiones. **Eliminar** pide confirmación y solo aparece para diseños propios.

## Elegir una mascota

En la entrada o en **Configuración → Perfil**, abrí **Mascota** y elegí **Gato**, **Perro** o **Sin mascota**. Probá **Clásico**, **Gala** con moño, **Nieve** con bufanda, **Flor** o **Corona** en la vista previa. Podés ponerle un nombre de hasta 16 caracteres. Pulsá **Guardar** para confirmar o cerrá con **×** para descartar los cambios.

La mascota te sigue y te deja pasar. Durante el recorrido, tocala o pulsá **P** para cambiarle el estilo. **Acariciar**, **Jugar** y **Dar premio** también guardan tu elección. Si tenías una mascota de una versión anterior, conserva su nombre y empieza con el estilo clásico.

Los diseños, el avatar seleccionado y la mascota se guardan en `localStorage` con la clave `pixel-office.collection.v1`. Al volver usá el mismo perfil, protocolo, dominio y puerto. Los datos se pierden al borrar el almacenamiento del sitio o terminar una sesión privada. Si el navegador bloquea el guardado, el menú muestra un aviso.

## Uso

1. Elegir un avatar, escribir un nombre de 2 a 24 caracteres y entrar. La cámara y el micrófono son opcionales.
2. Abrir **Configuración** desde el inicio o con **Escape / engranaje** dentro de la oficina.
3. Elegir **Perfil**, **Audio**, **Cámara**, **Pantalla** o **Música**. Las pestañas admiten flechas, Inicio y Fin; el diálogo mantiene el foco dentro del menú.
4. Cambiar el nombre con **Guardar**. El avatar, los volúmenes y la repetición se aplican al instante. **Listo**, la X o Escape regresan al inicio o al recorrido según desde dónde se abrió.
5. **Salir al inicio** apaga cámara y micrófono, detiene música y presentación, limpia el dibujo y reinicia el recorrido. El nombre, el avatar y los niveles siguen disponibles en esta pestaña.

El avatar no recibe teclas ni arrastres mientras el menú está abierto. Los colliders, posiciones, escalas y orden de los muebles conservan su configuración existente.

## Controles de medios

| Control | Efecto real |
| --- | --- |
| Micrófono, 0–200 % | Ganancia de la señal capturada; 100 % = ganancia 1. El medidor muestra el nivel posterior al ajuste. No reproduce la voz propia por los altavoces. |
| Otras voces, 0–100 % | Ganancia común de las señales entregadas a `AudioMixer.connectParticipant`. La interfaz indica que no hay voces conectadas mientras no exista transporte de llamadas. |
| Cámara | Captura independiente y vista previa local reflejada. Permiso denegado, dispositivo ausente o solicitud cancelada permiten seguir usando la oficina. |
| Pantalla | Abre el panel del pizarrón. La presentación usa el selector del navegador y termina al cerrar ese panel. Puede capturar audio de la fuente si está disponible; no lo reproduce en los altavoces locales. |
| Música, 0–100 % | El volumen inicial es 35 % y se ajusta por separado de las voces. Elegí **Café cozy** para escuchar *Café junto al tren*, **Ambiente 8 bit** para escuchar *Tarde de píxeles* o **Elegir archivo…** para abrir música de tu equipo. |
| Reproducir al entrar | Inicia la pista seleccionada al entrar a solas o con tu equipo. Desmarcá esta opción o bajá el volumen a cero para entrar en silencio. |
| Reproducir / Pausar / Detener | Inicia, conserva la posición o vuelve al inicio de la pista. Al cambiar de pista durante el recorrido, pulsá **Reproducir** para escuchar la nueva. |
| Repetir | Reproducción cíclica de la pista seleccionada. |

La música se escucha solo en tu navegador. Los archivos locales se quedan en tu equipo. Al recargar volvés al inicio con *Café junto al tren* seleccionada y en pausa. El nombre, los volúmenes, la repetición y la opción de reproducir al entrar se guardan en `sessionStorage` con la clave `pixel-office.preferences.v1`. La aplicación también funciona cuando el navegador impide guardar preferencias.

## Archivos para ajustar

| Archivo | Responsabilidad |
| --- | --- |
| `apps/web/index.html` | Textos, formularios, pestañas, rangos, controles y accesibilidad. |
| `apps/web/src/ui/menu.css` | Paleta, medidas, estilo pixel art y adaptación a móvil. |
| `apps/web/src/ui/office-menu.ts` | Ingreso, validación del nombre, navegación, foco, ajustes y bloqueo del input. |
| `apps/web/src/ui/preferences.ts` | Valores iniciales, límites y almacenamiento por pestaña. |
| `apps/web/src/media/local-media.ts` | Permisos, captura, cancelación y liberación de pistas. |
| `apps/web/src/media/audio-mixer.ts` | Ganancias, medidor, música y conexiones para futuras voces recibidas. |
| `apps/web/public/assets/music/cafe-junto-al-tren.mp3` | Instrumental original generado con Sound y editado para repetirse. Se descarga al iniciar la reproducción. |
| `apps/web/src/app/main.ts` | Conexión del menú con mundo, controles y desmontaje. |

Para futuras llamadas, publicar `AudioMixer.microphoneStream` permite respetar la ganancia del micrófono. Entregar cada voz recibida a `connectParticipant(id, stream)` permite respetar el volumen de otras voces; retirar su nodo con `disconnectParticipant(id)`. Las pistas remotas pertenecen al transporte, que debe cerrarlas al desconectar. Esta interfaz no sustituye la señalización, permisos de sesión ni transporte de audio/vídeo pendientes.

El editor y la captura de pantalla se describen en [pizarrón y presentación](pizarron-presentacion.md). Su panel puede abrirse sobre Configuración; el cierre devuelve el foco al menú y conserva el bloqueo del movimiento hasta cerrar ambos.

## Comprobación de esta entrega

`npm run build` completó TypeScript, validación de las 112 imágenes y compilación de API/web. Los recorridos existentes de navegador se adaptaron para entrar por el nuevo menú. No se ejecutaron pruebas de navegador ni pruebas con dispositivos de captura físicos en esta entrega.
