# Llamadas y presentaciones en la oficina

## Cómo participar

En **Equipo → Sala** pulsá **Unirme a la llamada**. Cada persona entra con cámara y micrófono apagados y decide qué activar. Usá los botones o las teclas C y M con el mapa enfocado. Una prueba de dispositivos anterior a la llamada no se comparte. El control **Otras voces** regula el audio recibido. **Salir de llamada** apaga los dos dispositivos y conserva la sala.

El servidor autoriza la conversación entre dos participantes de la llamada en el mismo ambiente. En el estudio tienen que estar a 480 unidades o menos y sin un poste o tabique entre ambos. Al salir de ese alcance los clientes cierran la conexión. Al acercarse de nuevo, el servidor genera una clave de conexión nueva. El chat y el dibujo siguen disponibles en todo el ambiente.

En **Pizarrón → Presentar pantalla** elegí **Reservar turno** y después **Elegir pantalla**. El segundo clic abre el selector del navegador sin esperar una respuesta de red. Hay un turno por sala y la reserva vence en 60 segundos si no comienza la presentación. Podés incluir audio cuando la fuente lo permita. Si la cancelás o cerrás el panel, otra persona puede presentar. Volver a dibujar conserva la captura del emisor.

Quien mira puede usar **Ver pantalla** y **Ampliar** sin dar acceso a su micrófono, cámara ni pantalla. Cerrar la vista o pasar a Dibujar deja de recibir la presentación. La presentación llega a cualquier espectador de la sala que la solicite, independientemente de la distancia. Perder la conexión libera el turno y las pistas. Al reconectar, cada participante debe volver a unirse a la llamada.

## Servidor y red

- Vite y Docker usan `/office/live`. La compilación en Vercel usa `/api/live`. El archivo `api/live.mjs` exporta el servidor HTTP compilado por el workspace de la API. Un GET comprueba salud. Una conexión WebSocket del mismo origen usa las mismas reglas de sala que la demo local.
- Las salas están en la memoria de una instancia. [Vercel documenta el ciclo de conexión y las limitaciones entre instancias](https://vercel.com/docs/functions/websockets). Si dos conexiones llegan a procesos distintos, pueden no compartir la sala. La duración de una función puede ser inferior a las cuatro horas de la sesión. Los reintentos automáticos recuperan la presencia solo mientras exista la sala y siga vigente su reserva de 30 segundos.
- El servidor solo reenvía la señalización WebRTC entre las dos conexiones autorizadas. Los candidatos ICE y las descripciones SDP se descartan después de enviarlos. No se guardan en el tablero ni en el historial. El servidor de salas no recibe las pistas.
- El navegador usa una conexión directa por pareja para la conversación y otra para cada espectador de la pantalla. Una presentación no habilita el envío de cámara o micrófono. Los participantes conectados pueden conocer las direcciones IP de sus pares. Compartí la invitación solo con gente de confianza.
- En Vercel se usa por defecto el [servicio STUN de Cloudflare](https://developers.cloudflare.com/realtime/turn/) para descubrir la dirección pública. En la demo local se usan las interfaces locales. El proceso de la API admite `OFFICE_STUN_URL`. Para redes donde no se pueda establecer una conexión directa admite `OFFICE_TURN_URL` y `OFFICE_TURN_SECRET` de un servidor compatible con credenciales temporales TURN REST. La clave compartida queda en el servidor. No se incluyen credenciales en el repositorio.
- Si falla el enlace WebRTC, salí y volvé a unirte o probá otra red. El chat y el dibujo pueden seguir funcionando. La cámara solicita 640 × 360 a 15 cuadros por segundo. El consumo de subida crece con el número de receptores.

## Qué comprueban las pruebas

`tests/integration/rooms.test.ts` verifica el alcance, los tabiques, la autorización de señalización, la reserva, el vencimiento y la desconexión. `tests/e2e/calls.spec.ts` conecta dos navegadores con audio y video sintéticos. Comprueba actividad de voz recibida, color de los cuadros decodificados en ambos sentidos, pantalla simultánea, cancelación y salida.

Estas pruebas no certifican diez cámaras a la vez, permisos de hardware físico, redes con NAT restrictivo, distribución entre instancias ni estabilidad durante dos horas. Para evaluar esos casos siguen vigentes los recorridos V2-V05, V2-V06, V2-V10 y V2-V12 del [plan de validación](../06_RENDIMIENTO_Y_PLAN_VALIDACION.md).
