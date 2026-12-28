# Pixel Office

Demo de portafolio de **Vice Labs** con Canvas 2D y TypeScript. Incluye un estudio, oficinas personalizadas, acceso sin cuenta y sesiones temporales de hasta diez participantes. [Especificaciones originales 00–08 v2](00_LEEME.md).

Podés explorar la oficina de pixel art a solas o crear una [sala temporal para diez personas](capturas/equipo.png). Elegí a Bruno, Vera, Milo o Iris. Cada personaje tiene cuatro direcciones y pasos animados. La sala incluye un café con sillón, cuatro puestos de trabajo y una mesa de reuniones junto al pizarrón interactivo. El tren cruza los ventanales de derecha a izquierda.

[Ver la oficina](capturas/estudio.png) · [Comparar los avatares](capturas/avatares.png) · [Ajustar el mapa](docs/ajuste-mapa-oficina.md)

**Personalizar avatar** abre el [editor por piezas](capturas/editor.png) en la entrada o en Perfil. Podés combinar peinados, ojos, bocas, accesorios y prendas con tonos independientes. Poné nombre a tu diseño y elegí **Guardar avatar** o **Guardar copia**. Tu [colección](capturas/coleccion.png), la selección y la mascota se conservan al cerrar el navegador en el mismo perfil y dirección.

En [Mascota](capturas/mascota.png) elegí un gato, un perro o **Sin mascota**. Probá los estilos **Clásico**, **Gala**, **Nieve**, **Flor** y **Corona** y pulsá **Guardar**. Dentro de la oficina, tocá a tu mascota o pulsá **P** para cambiarle el estilo, [acariciarla](capturas/caricia.png), jugar o darle un premio.

## Crear una oficina

Entrá y pulsá **Diseñar** (el lápiz en móvil) o **O**. Elegí uno de los tres espacios guardados en este navegador y poné un nombre. Podés empezar con el espacio vacío o elegir **Plantillas → Desde cero**, **Estudio** o **Sala de café**. Las plantillas son distribuciones editables con muebles básicos y las variantes que tengas equipadas.

1. Elegí entre los ocho básicos gratuitos y tus compras. Podés reutilizar los muebles sin gastar monedas. Cada oficina admite hasta 80 piezas y un pizarrón. Los suelos y paredes se aplican a toda la sala. Volvé a elegir el mismo acabado para quitarlo.
2. Arrastrá una pieza sobre el plano o tocá el inventario y luego su destino. Las flechas permiten ajustar la posición y **Grilla** encaja las piezas cada ocho píxeles. Si dos piezas se superponen, elegí la que querés mover en la lista debajo del plano.
3. Podés duplicar, quitar, deshacer o rehacer. Dejá despejada la entrada marcada con la flecha y pulsá **Guardar y usar**. La mesa de reunión, los escritorios y el pizarrón conservan sus funciones en la nueva ubicación.
4. **Usar estudio original** recupera la oficina predeterminada con las compras equipadas y conserva tus diseños. Si usás un diseño, **Colocar** en la tienda abre el editor con la compra elegida.

Cuando creás una sala de equipo con un diseño activo, tus invitados ven una copia de esa distribución. Las compras siguen en tu inventario. Los cambios que guardes dentro de la sala se aplican cuando salgas y a futuras salas. Si te unís con una invitación, al salir recuperás tu propia oficina.

## Personalizar la oficina

Entrá a la oficina y abrí **Tienda** o pulsá **B**. Ganás una moneda por cada cinco minutos con la oficina visible (12 por hora), a solas o en equipo. El tiempo se acumula entre visitas. El inicio y las pestañas ocultas no suman tiempo. Abrir varias ventanas no multiplica la recompensa.

Elegí un artículo para ver cómo queda, pulsá **Comprar** y después **Usar** o **Reproducir**. **Mis compras** filtra la categoría actual por artículos desbloqueados. Podés volver a usarlos sin pagar otra vez.

En **Muebles** combiná la familia moderna, rústica, medieval, futurista o ciberpunk con el tipo de pieza. Hay 20 opciones por familia. La vista previa muestra dónde va cada artículo junto a tus otras compras. **Quitar** recupera la pieza original. Los juegos de sillas, escritorios, macetas, lámparas de techo y alfombras se aplican en conjunto.

Con **Animados** podés comparar las 25 variantes con movimiento. El cucú rústico sale al empezar cada minuto y el reloj medieval tiene péndulo. Los cinco relojes y el original dan la hora del dispositivo. La cafetera original también suelta vapor, y los monitores del centro se actualizan solos. El vapor y el cucú se repiten más seguido en la tienda para que puedas verlos. Si activás la preferencia de movimiento reducido en el sistema, los muebles quedan quietos y la hora se actualiza cada minuto.

| Artículos | Monedas por artículo | Dónde usarlos |
|---|---:|---|
| Mesa de centro, lámparas de techo, repisa, macetas, cuadro y herramientas | 1 | En el café, la pared de los ventanales y las macetas del estudio. |
| Sillón, lámpara de lava, cafetera, ventilador, sillas, biblioteca, alfombras y heladera | 2 | En el café, junto al dispensador de agua y en las zonas de trabajo. |
| Reloj, acuario, escritorios, mesa de reunión, suelo y paredes | 3 | Sobre la biblioteca, en la barra del café, en los puestos de trabajo y en la sala. |
| Campera retro y túnica del bosque | 2 y 3 | Usalas sobre tu avatar o editá los colores en **Personalizar avatar → Ropa**. |
| Conejo y panda | 3 y 4 | Elegí un estilo y un nombre en **Mascota**. |
| Lluvia de neón | 4 | Ajustá la reproducción en **Configuración → Música**. |
| Skins Luna y Volt | 5 | Elegilas en **Perfil** o en la entrada. Sus accesorios aparecen en el editor. |

El navegador guarda el tiempo, las compras y tus diseños en este perfil y dirección. Si borrás los datos del sitio, perdés el progreso. Las monedas solo sirven dentro de la app. En una sala, el equipo ve tu avatar y su ropa. La decoración del estudio original, la mascota y la música son personales.

El estudio conserva su distribución. Para una etapa posterior queda elegir entre oficinas predeterminadas, incluido el estudio actual, o armar una desde cero con los muebles desbloqueados.

## Trabajar con otras personas

1. Elegí **Crear sala con equipo** y **Copiar invitación**. Para probar en una misma máquina, abrí el enlace en otra pestaña y elegí **Unirme a la sala**. Un enlace de localhost o 127.0.0.1 solo funciona en esa computadora. Para usar varios dispositivos todos necesitan acceso al mismo servidor.
2. Abrí **Equipo** o pulsá **T**. En [Sala](capturas/sala.png) se ven las personas, el chat y el pizarrón compartido. En [Tareas](capturas/tareas.png) podés agregar, tomar, soltar, terminar, reabrir y eliminar tareas terminadas.
3. En cualquiera de las cuatro computadoras usá **E** o el botón que aparece al acercarte. [Tu personaje se sienta frente al monitor y tu mascota se acuesta al lado](capturas/escritorio.png). El equipo ve quién ocupa cada puesto. Al cerrar el panel volvés a caminar desde donde estabas. [Archivos](capturas/archivos.png) abre Docs, Sheets, Slides y Drive en otra pestaña. Se pueden compartir enlaces a documentos y repositorios en la sala. Cada servicio mantiene sus propios permisos.
4. En **Código** escribí `organización/repositorio` para consultar hasta diez issues y PR públicos recientes de GitHub, o pegá directamente el enlace a un issue o PR. **Agregar al tablero** crea una tarea en la sala. Terminarla no modifica GitHub.

Quien tenga el enlace puede entrar y ver el contenido mientras haya plazas. La sala se elimina al salir todos, al vencer las reservas de reconexión, a las cuatro horas o al reiniciar el servidor. La mascota y la música son locales. Snake y Pong siguen pendientes.

### Hablar y presentar

1. En **Equipo → Sala** elegí **Unirme a la llamada**. Entrás con cámara y micrófono apagados, incluso si los estabas probando a solas. Activá cada uno por separado. También podés usar C y M mientras caminás.
2. Acercate a otra persona que se haya unido. Entre ustedes se habilitan voz y video dentro de 480 unidades del mapa, sin postes ni tabiques de por medio. El panel muestra quién está hablando. Podés seguir caminando al cerrar Equipo.
3. En el pizarrón abrí **Presentar pantalla → Reservar turno** y después **Elegir pantalla**. Hay un minuto para elegir la fuente. Las personas de la sala pueden seleccionar **Ver pantalla** sin unirse a la llamada. **Ampliar** oculta la barra lateral y Escape la recupera.
4. Cerrar tu presentación libera el turno y conserva la cámara. Cerrar como espectador solo detiene tu recepción. Al salir de la sala o perder la conexión se apagan los dispositivos. Para compartir de nuevo tenés que volver a unirte.

Las llamadas y presentaciones usan WebRTC entre navegadores. Compartí la invitación con gente de confianza. La conexión directa puede revelar tu dirección IP a los participantes conectados. Algunas redes requieren un servidor TURN. [Transporte, límites y pruebas](docs/llamadas.md).

Cuentas, equipos persistentes, horarios y OAuth/APIs de Google quedan fuera del alcance. Ver [inventario y faltantes de arte](docs/assets.md).

## Planificar historias en la sala de reuniones

Acercate a la mesa de la derecha y pulsá **E** o tocá **Reunión Scrum**. También podés abrir **Equipo → Scrum** desde cualquier lugar para sumarte a la planificación.

1. En **Nueva historia** escribí el requerimiento del cliente, el rol, qué quiere lograr y para qué. Agregá criterios de aceptación que el equipo pueda comprobar y elegí **Crear historia**.
2. [Estimá el esfuerzo](capturas/scrum.png) eligiendo una carta de 1, 2, 3, 5, 8, 13 o 21 puntos. Podés cambiarla hasta que alguien elija **Revelar votos**. Antes de revelar, cada persona ve su propia carta y el total de votos.
3. Si hay diferencias, conversen en **Sala** y elijan **Otra ronda** o seleccionen el puntaje acordado. **Pasar a Tareas** conserva el pedido, la historia, los criterios y los puntos. Desde **Scrum** podés ver cuántos puntos se completaron.

La sala admite 12 historias en estimación y 40 tareas. Cualquier integrante puede revelar, iniciar otra ronda, confirmar el acuerdo o descartar una propuesta. El tablero individual queda separado del compartido y se conserva al entrar y salir de una sala. Volver al inicio o recargar la página borra el tablero individual.

## Ejecutar

Node 22.14 o superior compatible con el lockfile.

```sh
npm ci
npm run dev
```

Abrí `http://127.0.0.1:5173`, elegí un avatar y un nombre y pulsá **Entrar a la oficina**. Movete con WASD, flechas o arrastrando sobre el escenario. Usá E o un toque corto cerca del pizarrón, una computadora o la mesa de reuniones. R vuelve al punto de entrada y conserva el dibujo. **Escape o el engranaje** abren la configuración. El movimiento se detiene mientras haya un panel abierto. El escenario llena el área visible y conserva la proporción del arte. La cámara sigue al avatar cuando la relación de pantalla recorta una parte del mapa.

## Menú y configuración

- **Perfil:** selección de avatar, nombre editable de 2 a 24 caracteres y salida al inicio.
- **Audio:** micrófono independiente, ganancia de 0 a 200 %, medidor de nivel y volumen de otras voces de 0 a 100 %.
- **Cámara:** permiso y vista previa independientes. La captura requiere localhost o HTTPS. Fuera de una llamada solo vos ves la vista previa.
- **Pantalla:** acceso al panel del pizarrón, selector nativo de pestaña/ventana/pantalla, audio opcional si la fuente lo permite y vista previa local. Cerrar el panel detiene la captura; cámara y micrófono conservan sus estados.
- En **Música**, *Café junto al tren* suena en bucle al entrar a la oficina. Desmarcá **Reproducir al entrar** si preferís silencio. Podés pausar la pista, regular el volumen, elegir el ambiente 8 bit o abrir un archivo local. Solo vos escuchás la música.

Los diseños, la selección y la mascota se guardan en `localStorage` hasta que borres los datos del sitio. El nombre del participante y los niveles de audio se guardan en `sessionStorage` durante la sesión de la pestaña. Cámara, micrófono, presentación y reproducción comienzan apagados al cargar la aplicación. Salir al inicio detiene los medios, limpia el dibujo y vuelve al punto de entrada. [Archivos y funcionamiento del menú](docs/menu-configuracion.md).

## Pizarrón

Hacé clic o tocá el pizarrón cuando lo veas en la oficina. También podés acercarte y pulsar **E** o el botón **Abrir el pizarrón**. Incluye lápiz, goma, línea, rectángulo, elipse, relleno de figuras, paleta, color personalizado y grosor. **Deshacer / Rehacer** conservan las últimas ocho operaciones; **Limpiar** también puede deshacerse. **Guardar PNG** descarga el dibujo con fondo blanco.

Para dibujar juntos, entrá con tu equipo a la **misma sala** mediante el enlace de invitación. Abran el pizarrón de la oficina o usen **Equipo → Sala → Abrir pizarrón compartido**. Hasta diez personas pueden dibujar a la vez y ver los trazos de las demás mientras se hacen. Al soltar el puntero se confirma el trazo completo. Podés deshacerlo si es el último del pizarrón. **Limpiar** pide confirmación y afecta a toda la sala.

El dibujo individual se mantiene privado y vuelve al salir de la sala. Salir al inicio o recargar descarta el dibujo individual. [Funcionamiento y archivos](docs/pizarron-presentacion.md).

En desarrollo Vite inicia las salas junto con la web. Para probar la API por separado, `npm run dev:api` expone `http://127.0.0.1:3001/healthz`, `/maps/demo-v6/manifest` y el WebSocket `/office/live`. Cada proceso mantiene sus propias salas.

## Verificar

```sh
npm run build
npm test
npm run test:e2e
```

Los recorridos usan Edge instalado. Si falta: `npx playwright install msedge`. La emulación móvil en Chromium no equivale a validar Safari iOS ni Android real. Consultar [validación](docs/validacion.md).

Para inspeccionar geometría durante desarrollo, abrir `http://127.0.0.1:5173/?debug=colliders`. La vista dibuja colliders en cian, referencias de profundidad en naranja, interacciones en amarillo, ventanas en azul y pies del avatar en verde. Sólo se activa en desarrollo; permite iniciar en una posición válida con `&x=720&y=606` para revisar el primer escritorio o `&x=1692&y=352` para el pizarrón.

## Docker y pruebas de usuario

La demo local usa el monitor OfficeDocker. La web en `http://localhost:8080` dirige las conexiones de sala a la API por Nginx. Los puertos se configuran con `.env.example`. En Vercel, la web se conecta a la función del mismo origen en `/api/live`. En desarrollo y Docker usa `/office/live`.

## Estructura

```text
apps/web/              Vite, DOM, Canvas, input y ciclo de vida
apps/api/              Fastify, mapa público y salas WebSocket en memoria
packages/contracts/    Dominio, protocolos, JSON Schema, geometría y mapa de prueba
tests/                 Pruebas unitarias, API y navegador
scripts/               Validación, generación de pixel art y servidor legacy
legacy/pre-alpha/      Versión anterior aislada; contiene también arte reciente pendiente de integrar
docs/                  Arquitectura, migración, pendientes y evidencia
```

La pre-alpha conserva código, recursos, A/V experimental, Snake y documentación histórica. Se ejecuta por separado con `npm run dev:legacy` en `http://127.0.0.1:3000`; no se incluye en el build productivo. Sus enlaces de sala PeerJS no son credenciales de la nueva arquitectura.

Ver [análisis y etapas](docs/reestructuracion.md), [arquitectura](docs/arquitectura.md), [assets](apps/web/public/assets/README.md) y [validación](docs/validacion.md).
