<p align="center"><img src="img/portada.jpg" alt="Playa con palmeras y cocos" width="100%"></p>

# App de coco

Tienda en línea de coco rallado, cocadas y más, con panel para manejar pedidos desde el celular.

**[Abrir la tienda](https://janierhub.github.io/coco/)** · **[Abrir el panel](https://janierhub.github.io/coco/panel/)**

| Tienda | Pedido |
|:---:|:---:|
| <img src="img/captura-1.jpg" width="260" alt="Portada de la tienda"> | <img src="img/captura-2.jpg" width="260" alt="Productos de la tienda"> |

## Qué hace

- **Cliente:** pide sin crear cuenta, paga por Nequi o en efectivo, ve qué día llega, sigue el pedido y lo puede cancelar.
- **Panel:** pedidos, inventario, paquetes, precios, horario, avisos, ventas por mes, modo mostrador y cartel con código QR.

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| Archivos de la entrada | La tienda: [`index.html`](index.html) (estructura), [`app.css`](app.css) (diseño), [`app.js`](app.js) (funcionamiento), [`img/`](img) y [`audio/`](audio) |
| [`panel/`](panel) | El panel: `panel.css` y `panel.js` |
| [`_proyecto/servidor/`](_proyecto/servidor) | Copia del servidor (función de Supabase) y de la base de datos |
| [`_proyecto/pruebas/`](_proyecto/pruebas) | Pruebas automáticas |
| [`_proyecto/arte/`](_proyecto/arte) | Programas que hicieron las imágenes 3D y la música |
| [`_proyecto/MEJORAS.md`](_proyecto/MEJORAS.md) | Cuaderno: lo hecho, lo pendiente y las reglas |

## Cómo editarla

**Sin tocar código:** nombre, frase, precios, fotos, productos, horario y pagos se cambian en el panel.

**Cambiar el diseño o los textos fijos:**
1. Abre el archivo en GitHub y toca el lápiz.
2. Haz el cambio y toca *Commit changes* en la rama `main`.
3. En unos minutos queda publicado.
4. Si cambiaste algo de la tienda, sube el número de versión en `sw.js` (por ejemplo, de `coco-v8` a `coco-v9`).

Si algo se daña, abre *History* en el archivo, busca la versión anterior y recupérala.

**Servidor:** cambiar `_proyecto/servidor/` aquí no cambia el servidor real. Hay que publicarlo en Supabase, en la función `coco`.

Este repositorio es público: nunca pongas aquí claves, correos ni datos de clientes.
