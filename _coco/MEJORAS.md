# App de coco: cuaderno de trabajo

Tienda: `/coco/` · Panel: `/coco-panel/` · Servidor: función `coco` de Supabase (proyecto nexus, esquema `coco`, separado de Nexus).
Esta carpeta no se publica en la web, pero el repositorio es público: aquí no van claves, correos ni datos de clientes.

## Reglas
- Solo tocar `coco/`, `coco-panel/` y `_coco/`. En Supabase, solo el esquema `coco` y la función `coco`; nunca lo de Nexus.
- No borrar pedidos, productos ni ajustes. No cambiar precios, textos ni datos que Janier editó en el panel.
- Nada de servicios de pago ni cuentas nuevas. No inventar reseñas, cifras, horarios ni promesas de entrega.
- Pasar `pruebas/api.mjs` y `pruebas/e2e.py` y mirar las pantallas a 390 y 1366 px antes de publicar.
- Si cambian archivos de la tienda, subir la versión de `coco/sw.js`.

## Probar
1. En una carpeta de trabajo, copiar `servidor/` como `server/` y `pruebas/` como `test/`, y ahí correr `npm init -y` y `npm i deno @electric-sql/pglite @electric-sql/pglite-socket`.
2. Desde la raíz del repositorio: `python3 -m http.server 8123`.
3. `bash test/up.sh` crea la base simulada y el servidor desde cero. Repetirlo antes de cada prueba, porque cada una gasta el código de activación.
4. `node test/api.mjs` · `python3 test/e2e.py` seguido de `ab` repetido 24 veces · `python3 test/mejoras.py` · `python3 test/musica.py` · `python3 test/preparar.py` · `python3 test/mostrador.py`.

No usar la base real.

## Hecho
- 28 dic 2026: primera versión completa. Tienda con portada e imágenes 3D propias, música original, carrito, pago por Nequi con comprobante o efectivo y seguimiento. Panel con pedidos, inventario, precios, avisos, mantenimiento, ajustes, notificaciones y descarga para Excel.
- 29 dic 2026: Janier aprobó encender el servidor y publicar. La tienda y el panel están en `main`; se trabaja y publica desde ahí. Pidió: cliente sin iniciar sesión, pensada para celular y panel en enlace aparte.
- 29 dic 2026: la música empieza sola (o con el primer toque si el navegador la bloquea) y se recuerda si el cliente la quita. Botón para instalar la app. Botones de llamar y WhatsApp cuando el panel tiene celular de atención.
- 29 dic 2026 (sesión de la mañana, solo tienda y panel, sin tocar el servidor):
  - Pedir lo mismo con un toque: tarjeta en la portada, en Mis pedidos y dentro de cada pedido. Usa los precios de hoy y avisa si algo no está disponible. El detalle queda en el celular del cliente (`coco-pedidos`: `n`, `t`, `i`, `f`).
  - La cantidad se puede escribir, para pedidos grandes sin tocar "+" muchas veces.
  - Recibo del pedido como imagen para compartir o descargar.
  - Panel: ventas por mes con cobrado y por cobrar, medio de pago, día por día, por producto y descarga para Excel. Se calcula en el navegador con `panel/pedidos` (tope de 2000 pedidos).
- 29 dic 2026 (sesión de la tarde, solo tienda y panel, sin tocar el servidor):
  - Panel, Pedidos → "Por preparar": suma cada producto de los pedidos nuevos y en preparación, y dice a qué pedido va cada parte. Se toca lo que está listo; las marcas quedan solo en ese celular (`coco-listo`).
  - Comanda para imprimir, por pedido o todos juntos, en hoja normal o rollo de 80 mm. Dice si hay que cobrar en efectivo, si ya está pagado o si falta confirmar Nequi.
  - El mensaje de WhatsApp sale escrito según el estado y el pago, con el enlace de seguimiento. Botón Mapa con la dirección (y la zona de Ajustes, si está puesta).
  - Tienda: tarjeta en la portada con el pedido en curso y botón para pagar si falta Nequi. Mientras hay un pedido en curso no sale "Pedir lo mismo" en la portada. Un cancelado se queda hasta que el cliente lo abre. Se consulta cada 90 segundos y al volver a la app.
  - Mapa por celular y avisos más insistentes (ver Descubierto).
  - Instalar: Android muestra capturas como una tienda de apps, se ofrece también dentro del pedido, y al terminar se explica cómo dejar el ícono en la pantalla de inicio. Desde Facebook, Instagram o TikTok explica cómo abrirla en el navegador. Prueba: `pruebas/instalar.py`.

  - Armar paquete (Inventario): elige cantidades, pone un precio y se publica en la categoría Paquetes, con foto hecha de los productos y lo que cuesta por separado. Es un producto más: no descuenta existencias de los sueltos (eso necesita el servidor). Prueba: `pruebas/paquete.py`.
- 29 dic 2026 (sesión de la noche, solo panel, sin tocar el servidor):
  - Modo mostrador (Inicio): pantalla completa que no se apaga, alarma fuerte cada 6 segundos hasta aceptar o callar cada pedido, y vuelve solo si llega uno mientras se mira Pedidos. Avisa si no hay internet, si el sonido está apagado o si el celular no deja mantener la pantalla encendida. Dura hasta tocar Salir o cerrar la pestaña (`sessionStorage`).
  - Cartel con código QR (Inicio, Tu tienda): imagen tamaño carta con el nombre de la tienda para compartir, descargar o imprimir. `coco-panel/qr.svg` apunta a `https://janierhub.github.io/coco/`; si cambia el enlace, hay que hacerlo de nuevo. Prueba de los dos: `pruebas/mostrador.py`.
- 29 dic 2026, pedido por Janier (tienda, panel y servidor):
  - Cuándo llega: cada producto o paquete tiene `entrega_dias` (vacío = no se muestra). El pedido guarda su fecha `entrega` (el mayor plazo de lo pedido) con un disparador en la base, contando días de Colombia. En el panel se ve y se elige por días ("Al día siguiente", "Dos días después"); al cliente le sale la fecha completa. Cambiar un producto no mueve pedidos ya hechos.
  - El cliente puede cancelar su pedido (`cancelar`). No puede si faltan menos de 10 horas para la entrega; el límite no se anuncia, solo sale al intentarlo (así lo pidió Janier). Las horas y la hora en que empiezan las entregas (8 a. m. de fábrica) están en Ajustes. Sin fecha de entrega, solo se puede mientras esté "Nuevo". Avisa al panel y dice si hay que devolver un pago.
  - Horario por día en Ajustes: la tienda abre y cierra sola y dice cuándo abre. El servidor también rechaza pedidos fuera de hora. Viene apagado.
  - Pruebas: `pruebas/entrega.py` y `pruebas/horario.py`.

## Descubierto
- Un pedido para "el mismo día" casi siempre queda dentro de las 10 horas, así que no se puede cancelar.
- Orden para publicar cambios de servidor: migración, función y por último la tienda. `servidor/schema.sql` es la base completa desde cero, no se corre sobre la real.
- El modo mostrador solo suena con el panel abierto y a la vista. Con el celular bloqueado o en otra app dependen de las notificaciones. El sonido usa el volumen multimedia; en iPhone, el interruptor de silencio lo puede callar. Está probado en Chromium simulado, no en un celular real.
- 29 dic 2026: se publicó `coco/app.js` con un error de sintaxis y la tienda no cargó durante minuto y medio. Causa: publicar en el mismo comando que las pruebas, sin frenar si fallan. Regla: `set -e`, y `git push` solo después de ver las pruebas en verde.
- "Mis pedidos" vive en el navegador de cada celular (`coco-pedidos`) y el servidor solo entrega un pedido a quien tenga su código secreto. En iPhone, la app instalada no comparte esa lista con Safari. Si el cliente cambia de celular o borra datos, pierde la lista, no el pedido.
- Una página no puede obligar a que el ícono quede en la pantalla de inicio. Chrome suele ponerlo ahí y en la lista de apps, pero la última palabra es del celular y del cliente. En iPhone siempre lo agrega el cliente a mano.
- Un pedido en efectivo pasa a pagado al marcarlo entregado; uno de Nequi necesita "Sí llegó". Si no se marca, aparece en "Por cobrar".
- Hay que evitar volver a pintar justo cuando un campo de cantidad pierde el foco: se pierde el toque en el botón siguiente. Por eso `escribe()` espera 250 ms.
- Desde estas sesiones no se puede abrir janierhub.github.io. Para saber si se publicó: `gh api repos/JanierHub/janierhub.github.io/actions/runs`. Eso confirma la publicación, no cómo se ve en vivo.
- La política de seguridad de las páginas no deja usar `wait_for_function` de Playwright: usar `espera()` de `preparar.py`.
- El enlace web de Google Maps falló en el celular de Janier ("no puede abrir este vínculo"). Ahora: `geo:` en Android, Apple Maps en iPhone y Google Maps en computador. En Más hay "Copiar dirección". Falta que él confirme que ya abre.
- 29 dic 2026: ningún celular tenía activadas las notificaciones (tabla `coco.push` vacía). Se activan en cada celular desde Inicio del panel. El aviso ahora vibra más largo y no se quita solo (en Android; el iPhone usa su propio sonido). El tono y el volumen los decide el celular.
- La comanda se probó como PDF, no en una impresora real.

## Mudanza al repositorio JanierHub/coco (pedida por Janier el 29 dic 2026)
La rama `repo-coco` de este repositorio tiene la app lista y probada con la forma nueva: tienda en la raíz, `panel/` y `_proyecto/`. Hasta terminar, la app publicada sigue siendo la de `main`; si se cambia, repetir el cambio en la rama. Pasos, en orden:
1. Subir la rama `repo-coco` a `main` de JanierHub/coco (hoy está creado, privado y vacío).
2. Janier lo hace público y enciende Pages (Settings, Pages, rama main, carpeta raíz).
3. Comprobar que `https://janierhub.github.io/coco/panel/` abre. Solo entonces cambiar `PANEL` en la función `coco`, quitar de aquí `coco/` y `_coco/`, dejar en `coco-panel/` una página que lleve al panel nuevo, y quitar la tienda del README.
4. Poner `_proyecto/perfil.md` de primero en los proyectos destacados del README de JanierHub/JanierHub.

## Necesita a Janier
- Dar acceso a JanierHub/coco y JanierHub/JanierHub desde un chat nuevo y rehacer ahí esta tarea programada.
- Elegir el nombre del negocio (propuesta: Palma y Panela) y ponerlo en Ajustes.
- Llenar y encender el horario; revisar la hora en que empiezan las entregas.
- Probar el modo mostrador en el celular de su papá y decir si suena bastante fuerte.
- Llenar en Ajustes el celular de atención, el horario y la zona de entregas si están vacíos (la zona ayuda a que Mapa encuentre la dirección).
- Cuenta de Google Play Console, si decide publicar en Play Store. La clave de firma nunca va en este repositorio.
- Decidir si quiere llamadas de voz dentro de la app.
- Clave de Resend para los avisos por correo.
- Fotos reales de los productos.

## Ideas, en orden
0. Con el panel abierto ya lo resuelve el modo mostrador. Falta con el celular bloqueado: repetir la notificación si un pedido sigue "Nuevo" unos minutos después (necesita cambiar el servidor y el visto bueno de Janier).
1. Cupones y ofertas con fecha.
2. Gastos y ganancia en Ventas (necesita una tabla nueva en el esquema `coco`).
3. Franjas de entrega y zonas con distinto costo (servidor).
4. Escenas nuevas de portada (atardecer, noche) y variaciones de la música.
5. Accesibilidad y velocidad en celulares sencillos.
