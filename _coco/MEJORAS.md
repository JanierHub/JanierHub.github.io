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
Con `servidor/` y `pruebas/` en una carpeta de trabajo: `npm i deno @electric-sql/pglite @electric-sql/pglite-socket`, ajustar las rutas de `up.sh` y `db.mjs`, servir el repositorio en el puerto 8123 y correr las pruebas. No usar la base real.

## Hecho
- 28 dic 2026: primera versión completa. Tienda con portada e imágenes 3D propias, música original, carrito, pago por Nequi con comprobante o efectivo y seguimiento. Panel con pedidos, inventario, precios, avisos, mantenimiento, ajustes, notificaciones y descarga para Excel.
- 29 dic 2026: Janier aprobó encender el servidor y publicar. La tienda y el panel están en `main`; se trabaja y publica desde ahí. Pidió: cliente sin iniciar sesión, pensada para celular y panel en enlace aparte.
- 29 dic 2026: la música empieza sola (o con el primer toque si el navegador la bloquea) y se recuerda si el cliente la quita. Botón para instalar la app. Botones de llamar y WhatsApp cuando el panel tiene celular de atención.

## Necesita a Janier
- Cuenta de Google Play Console, si decide publicar en Play Store. La clave de firma nunca va en este repositorio.
- Decidir si quiere llamadas de voz dentro de la app.
- Clave de Resend para los avisos por correo.
- Fotos reales de los productos.

## Ideas, en orden
1. Pedidos frecuentes de restaurantes: repetir el último pedido con un toque.
2. Cupones y ofertas con fecha.
3. Recibo del pedido para imprimir o compartir.
4. Ventas por producto y por mes en el panel, con gastos y ganancia.
5. Franjas de entrega y zonas con distinto costo.
6. Escenas nuevas de portada (atardecer, noche) y variaciones de la música.
7. Accesibilidad y velocidad en celulares sencillos.
