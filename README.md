# Pixel Office

Demo de portafolio de **Vice Labs** con Canvas 2D y TypeScript. Objetivo final: oficina fija, acceso sin cuenta y sesiones temporales de hasta diez participantes, según las especificaciones [00–08 v2](00_LEEME.md).

La aplicación ofrece un **recorrido individual por una oficina de pixel art**. Elegí a Bruno, Vera, Milo o Iris. Cada personaje tiene cuatro direcciones y pasos animados. La sala incluye un café con sillón, cuatro puestos de trabajo y una mesa de reuniones junto al pizarrón interactivo. El tren cruza los ventanales de derecha a izquierda.

[Ver la oficina](capturas/estudio.png) · [Comparar los avatares](capturas/avatares.png) · [Ajustar el mapa](docs/ajuste-mapa-oficina.md)

**Personalizar avatar** abre el [editor por piezas](capturas/editor.png) en la entrada o en Perfil. Podés combinar peinados, ojos, bocas, accesorios y prendas con tonos independientes. Poné nombre a tu diseño y elegí **Guardar avatar** o **Guardar copia**. Tu [colección](capturas/coleccion.png), la selección y la mascota se conservan al cerrar el navegador en el mismo perfil y dirección.

En [Mascota](capturas/mascota.png) elegí un gato, un perro o **Sin mascota**. Dentro de la oficina, tocá a tu mascota o pulsá **P** para [acariciarla](capturas/caricia.png), jugar o darle un premio.

La presentación de pantalla es local. Sesiones compartidas, chat, transmisión de medios entre personas, sincronización de trazos, accesos a Google Workspace, Snake y Pong siguen pendientes.

Cuentas, equipos persistentes, horarios, OAuth/APIs de Google, editor de mapas y tienda están fuera del alcance. Ver [inventario y faltantes de arte](docs/assets.md).

## Ejecutar

Node 22.14 o superior compatible con el lockfile.

```sh
npm ci
npm run dev
```

Abrir `http://127.0.0.1:5173`, elegir un avatar y un nombre y pulsar **Entrar a la oficina**. WASD/flechas o arrastrar sobre el escenario para moverse; E o un toque corto para abrir el pizarrón cercano o consultar la zona del escritorio. R vuelve al punto de entrada y conserva el dibujo. **Escape o el engranaje** abren la configuración; el movimiento se detiene mientras haya un panel abierto. El escenario llena el área visible y conserva la proporción del arte; la cámara sigue al avatar cuando la relación de pantalla recorta una parte del mapa.

## Menú y configuración

- **Perfil:** selección de avatar, nombre editable de 2 a 24 caracteres y salida al inicio.
- **Audio:** encender/apagar micrófono, ganancia de 0 a 200 % y medidor de nivel. El control de otras voces ajusta un mezclador independiente de 0 a 100 %; no hay voces remotas hasta implementar las llamadas compartidas.
- **Cámara:** permiso independiente del micrófono y vista previa. C/M también alternan estos dispositivos durante el recorrido. Requieren localhost o HTTPS y no transmiten a otras personas en esta etapa.
- **Pantalla:** acceso al panel del pizarrón, selector nativo de pestaña/ventana/pantalla, audio opcional si la fuente lo permite y vista previa local. Cerrar el panel detiene la captura; cámara y micrófono conservan sus estados.
- **Música:** ambiente instrumental generado localmente, archivo de audio del equipo, reproducción, pausa, detención, repetición y volumen independiente. La música se escucha sólo en ese navegador.

Los diseños, la selección y la mascota se guardan en `localStorage` hasta que borres los datos del sitio. El nombre del participante y los niveles de audio se guardan en `sessionStorage` durante la sesión de la pestaña. Cámara, micrófono, presentación y reproducción comienzan apagados al cargar la aplicación. Salir al inicio detiene los medios, limpia el dibujo y vuelve al punto de entrada. [Archivos y funcionamiento del menú](docs/menu-configuracion.md).

## Pizarrón

Acercarse al pizarrón y pulsar **E** o tocar el escenario. Incluye lápiz, goma, línea, rectángulo, elipse, relleno de figuras, paleta, color personalizado y grosor. **Deshacer / Rehacer** conservan las últimas ocho operaciones; **Limpiar** también puede deshacerse. **Guardar PNG** descarga el dibujo con fondo blanco.

El documento se conserva al cerrar el panel y al volver al punto de entrada. Se descarta al salir al menú inicial o recargar la página. El sprite del mapa sólo cambia entre limpio y sucio; el dibujo y la presentación se muestran en el panel. [Funcionamiento y archivos](docs/pizarron-presentacion.md).

API inicial opcional en otra terminal: `npm run dev:api`. Expone `http://127.0.0.1:3001/healthz` y `/maps/demo-v6/manifest`. Sólo contiene el mapa público de prueba; aún no autentica ni sincroniza usuarios.

## Verificar

```sh
npm run build
npm test
npm run test:e2e
```

Los recorridos usan Edge instalado. Si falta: `npx playwright install msedge`. La emulación móvil en Chromium no equivale a validar Safari iOS ni Android real. Consultar [validación](docs/validacion.md).

Para inspeccionar geometría durante desarrollo, abrir `http://127.0.0.1:5173/?debug=colliders`. La vista dibuja colliders en cian, referencias de profundidad en naranja, interacciones en amarillo, ventanas en azul y pies del avatar en verde. Sólo se activa en desarrollo; permite iniciar en una posición válida con `&x=720&y=606` para revisar el primer escritorio o `&x=1692&y=352` para el pizarrón.

## Docker y pruebas de usuario

```sh
docker compose up --build -d
```

Frontend: `http://localhost:8080`. API opcional: `docker compose --profile api up --build -d`. Los puertos se configuran con `.env.example`. Vercel apunta a `apps/web/dist`. El estado observado de la publicación del 4 de octubre está en [00](00_LEEME.md); estos comandos no acreditan que los cambios locales estén desplegados.

## Estructura

```text
apps/web/              Vite, DOM, Canvas, input y ciclo de vida
apps/api/              Fastify; salud y manifest público de I1
packages/contracts/    Dominio, protocolos, JSON Schema, geometría y mapa de prueba
tests/                 Pruebas unitarias, API y navegador
scripts/               Validación, generación de pixel art y servidor legacy
legacy/pre-alpha/      Versión anterior aislada; contiene también arte reciente pendiente de integrar
docs/                  Arquitectura, migración, pendientes y evidencia
```

La pre-alpha conserva código, recursos, A/V experimental, Snake y documentación histórica. Se ejecuta por separado con `npm run dev:legacy` en `http://127.0.0.1:3000`; no se incluye en el build productivo. Sus enlaces de sala PeerJS no son credenciales de la nueva arquitectura.

Ver [análisis y etapas](docs/reestructuracion.md), [arquitectura](docs/arquitectura.md), [assets](apps/web/public/assets/README.md) y [validación](docs/validacion.md).
