const LOCAL = location.hostname === 'localhost';
const API = LOCAL ? 'http://localhost:8000/coco/' : 'https://dzhefssteruvbhfvcptn.supabase.co/functions/v1/coco/';
const $ = (i) => document.getElementById(i), E = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pesos = (n) => '$' + Math.round(n).toLocaleString('es-CO');
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin memoria */ } };
async function pide(ruta, d = {}) {
  let r; try { r = await fetch(API + ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); } catch { throw new Error('No hay conexión. Revisa tu internet e intenta de nuevo.'); }
  const b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(b.error || 'Algo falló. Intenta de nuevo.'); return b;
}
const foto = (i) => i?.startsWith('id:') ? API + 'img/' + i.slice(3) : /^img\/[\w.-]+$/.test(i ?? '') ? i : 'img/coco_entero.webp';
const color = (c) => /^#[0-9a-f]{6}$/i.test(c) ? c : '#19b7a8';
let T = { ajustes: {}, productos: [], avisos: [] }, carro = lee('coco-carro', {}), filtro = '', datos = lee('coco-datos', {}), reloj;
const A = () => T.ajustes, P = (id) => T.productos.find((p) => p.id === id);
const lineas = () => Object.entries(carro).map(([id, n]) => ({ p: P(id), n })).filter((x) => x.p && !x.p.agotado && x.n > 0);
const subtotal = () => lineas().reduce((s, x) => s + x.p.precio * x.n, 0);
const domicilio = (s) => A().gratis_desde > 0 && s >= A().gratis_desde ? 0 : (A().domicilio || 0);
function brindis(m) { const b = $('brindis'); b.textContent = m; b.classList.add('si'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('si'), 2600); }

/* ---- cuándo llega: siempre con la fecha de Colombia ---- */
const diaCo = (n = 0) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }), fechaL = (f) => new Date(f + 'T12:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
const llega = (f) => f === diaCo() ? 'Llega hoy' : f === diaCo(1) ? 'Llega mañana' : f > diaCo() ? `Llega el ${fechaL(f)}` : `Entrega: ${fechaL(f)}`, llegaL = (f) => f === diaCo() || f === diaCo(1) ? `${llega(f)}, ${fechaL(f)}` : llega(f);
const tieneDias = (p) => Number.isInteger(p.entrega_dias), CAMION = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h12v10H2zM14 10h4l4 3v3h-8"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/></svg>', cuando = (t) => `<p class="cuando">${CAMION}<span>${E(t)}</span></p>`;
const llegaCarro = () => { const l = lineas().filter((x) => tieneDias(x.p)); return l.length ? cuando(llegaL(diaCo(Math.max(...l.map((x) => x.p.entrega_dias))))) : ''; };
/* ---- pantalla ---- */
const cant = (p) => { const n = carro[p.id] || 0; return p.agotado ? '<button class="mas" disabled>Agotado</button>' : !n ? `<button class="mas" data-mas="${E(p.id)}" ${A().abierta === false ? 'disabled' : ''} aria-label="Agregar ${E(p.nombre)}">Agregar</button>` : `<div class="cant"><button data-menos="${E(p.id)}" aria-label="Quitar uno de ${E(p.nombre)}">−</button><input class="num" inputmode="numeric" maxlength="3" autocomplete="off" enterkeyhint="done" data-num="${E(p.id)}" value="${n}" aria-label="Cantidad de ${E(p.nombre)}"><button data-mas="${E(p.id)}" aria-label="Agregar otro ${E(p.nombre)}" ${n >= p.maximo ? 'disabled' : ''}>+</button></div>`; };
const precio = (p) => `<div class="precio">${p.precio_antes > p.precio ? `<s>${pesos(p.precio_antes)}</s>` : ''}${pesos(p.precio)} <small>/ ${E(p.unidad)}</small></div>`;
const sello = (p) => p.agotado ? '<span class="sello">Agotado</span>' : p.quedan ? `<span class="sello">Quedan ${p.quedan}</span>` : p.precio_antes > p.precio ? '<span class="sello">En oferta</span>' : '';
function pintar() {
  pintaRepetir();
  const cats = [...new Set(T.productos.map((p) => p.categoria))]; if (filtro && !cats.includes(filtro)) filtro = '';
  $('filtros').innerHTML = cats.length > 1 ? ['', ...cats].map((c) => `<button data-filtro="${E(c)}" aria-pressed="${c === filtro}">${E(c || 'Todo')}</button>`).join('') : '';
  const l = T.productos.filter((p) => !filtro || p.categoria === filtro);
  $('rejilla').innerHTML = l.length ? l.map((p) => `<article class="pro ${p.destacado && !filtro ? 'ancho' : ''} ${p.agotado ? 'agotado' : ''}" style="--c:${color(p.color)}" data-p="${E(p.id)}">${sello(p)}<button class="ver" data-ver="${E(p.id)}" aria-label="Ver ${E(p.nombre)}"><div class="foto"><img src="${E(foto(p.imagen))}" alt="" loading="lazy" width="600" height="600"></div></button><div class="info"><h3>${E(p.nombre)}</h3><p>${E(p.descripcion)}</p>${tieneDias(p) ? cuando(llega(diaCo(p.entrega_dias))) : ''}${precio(p)}<div class="acc">${cant(p)}</div></div></article>`).join('') : '<p class="vacio">Pronto habrá productos aquí.</p>';
  total();
}
function total() {
  const l = lineas(), n = l.reduce((s, x) => s + x.n, 0); $('nCarro').hidden = !n; $('nCarro').textContent = n; $('flot').hidden = !n; $('fN').textContent = `Ver carrito (${n})`; $('fT').textContent = pesos(subtotal());
}
function refrescar(id) { const c = document.querySelector(`[data-p="${CSS.escape(id)}"] .acc`), p = P(id); const enfoque = document.activeElement?.dataset; if (c && p) { c.innerHTML = cant(p); if (enfoque && (enfoque.mas === id || enfoque.menos === id)) c.querySelector('[data-mas]')?.focus({ preventScroll: true }); } total(); }
function fija(id, n) { const p = P(id); n = Math.max(0, Math.min(p.maximo, n)); if (n) carro[id] = n; else delete carro[id]; pon('coco-carro', carro); return n; }
function mover(id, d) { if (!P(id)) return; const n = fija(id, (carro[id] || 0) + d); refrescar(id); if (d > 0) sonar(n); }
/* Escribir la cantidad: mientras se escribe solo cambian los totales; al salir se acomoda el número. */
function escribe(x, fin) {
  const id = x.dataset.num, p = P(id); if (!p) return; x.value = x.value.replace(/\D/g, ''); const v = fin && !x.value ? carro[id] || 0 : +x.value;
  if (v || fin) { const n = fija(id, v); if (v > p.maximo) { x.value = n; brindis(`De ${p.nombre} puedes pedir hasta ${n}`); } const m = x.parentNode.querySelector('[data-mas]'); if (m) m.disabled = n >= p.maximo; }
  if (!fin) { total(); pintaCuenta(); return; }
  // Se espera un momento para no quitar de debajo del dedo el botón que se está tocando
  setTimeout(() => { refrescar(id); if (!H.open) return; const det = document.querySelector('[data-det]'); if (det) det.innerHTML = cant(P(det.dataset.det)); else if ($('cCuenta')) { if (!carro[id]) verCarro(); else pintaCuenta(); } }, 250);
}
/* ---- pedir lo mismo ---- */
const resumen = (l) => l.map((x) => `${x.n} × ${x.p.nombre}`).join(', ');
const deNuevo = (i) => (Array.isArray(i) ? i : []).map((x) => ({ p: P(x.id), n: x.n })).filter((x) => x.p && !x.p.agotado && x.n > 0).map((x) => ({ p: x.p, n: Math.min(x.n, x.p.maximo) }));
function repetir(i) {
  const l = deNuevo(i); if (!l.length) return brindis('Esos productos no están disponibles hoy'); for (const x of l) carro[x.p.id] = x.n; pon('coco-carro', carro); pintar();
  if (location.hash.startsWith('#pedido=')) history.replaceState(null, '', location.pathname); clearInterval(reloj); verCarro();
  if (l.length < i.length) brindis('Algunos productos no están disponibles hoy'); else if (l.some((x) => x.n < i.find((y) => y.id === x.p.id).n)) brindis('Ajustamos cantidades a lo que hay disponible');
}
function pintaRepetir() {
  const m = lee('coco-pedidos', []).find((x) => x.i), l = m ? deNuevo(m.i) : [], c = $('repite'); c.hidden = !l.length || A().abierta === false || enCurso().length > 0; if (c.hidden) return;
  c.innerHTML = `<div class="rep"><div class="rep-f">${l.slice(0, 3).map((x) => `<img src="${E(foto(x.p.imagen))}" alt="" width="64" height="64">`).join('')}</div><div class="rep-t"><h2>¿Lo mismo de la última vez?</h2><p>${E(resumen(l))}</p></div><button class="btn sol" data-repite="${E(m.t)}">Pedir lo mismo<span>${pesos(l.reduce((s, x) => s + x.p.precio * x.n, 0))}</span></button></div>`;
}
/* ---- pedido en curso: se ve en la portada sin buscarlo ---- */
const vivos = {}, FIN = ['entregado', 'cancelado'];
const recientes = () => lee('coco-pedidos', []).filter((x) => !FIN.includes(x.e) && Date.now() - (x.f || 0) < 4 * 864e5).slice(0, 3);
const enCurso = () => recientes().filter((x) => vivos[x.t]).slice(0, 2);
// Un pedido cancelado se queda en la portada hasta que el cliente lo abre, para que se entere.
function anota(t, p, visto) { vivos[t] = p; if (p.estado === 'entregado' || (visto && p.estado === 'cancelado')) { const m = lee('coco-pedidos', []), v = m.find((x) => x.t === t); if (v && v.e !== p.estado) { v.e = p.estado; pon('coco-pedidos', m); } } pintaCurso(); }
async function mirarCurso() { for (const x of recientes()) try { anota(x.t, await pide('seguir', { token: x.t })); } catch { /* se intenta en la próxima vuelta */ } }
function pintaCurso() {
  const l = enCurso(), c = $('curso'), h = l.map(({ t }) => {
    const p = vivos[t], i = PASOS.findIndex((x) => x[0] === p.estado), debe = i >= 0 && p.metodo === 'nequi' && ['pendiente', 'rechazado'].includes(p.pago);
    return `<article class="cur"><p class="cur-n">Pedido #${E(p.numero)}</p><h2>${{ nuevo: 'Recibimos tu pedido', preparando: 'Estamos preparando tu pedido', camino: 'Tu pedido va en camino', cancelado: 'Tu pedido fue cancelado' }[p.estado]}</h2>${i < 0 ? '' : `<div class="cur-b" role="img" aria-label="Paso ${i + 1} de 4: ${PASOS[i][1]}">${PASOS.map((x, k) => `<span class="${k <= i ? 'ya' : ''}">${x[1]}</span>`).join('')}</div>`}${p.entrega && i >= 0 ? cuando(llegaL(p.entrega)) : ''}${debe ? `<p class="cur-d">${p.pago === 'rechazado' ? 'No encontramos tu pago' : 'Falta tu pago por Nequi'}: <b>${pesos(p.total)}</b></p>` : ''}<button class="btn ${debe ? 'sol' : 'borde'}" data-pedido="${E(t)}">${debe ? 'Pagar ahora' : 'Ver pedido'}</button></article>`;
  }).join(''); c.hidden = !h; if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; } pintaRepetir();
}
function guardaPedido(n, t, i, f) { const m = lee('coco-pedidos', []), v = m.find((x) => x.t === t); if (v) { if (v.i) return; v.i = i; v.f = f; } else m.unshift({ n, t, i, f }); pon('coco-pedidos', m.slice(0, 20)); $('bMis').hidden = false; pintaRepetir(); }
function general() {
  const a = A(); document.title = `${a.nombre}: haz tu pedido`; for (const i of ['marca', 'pieN']) $(i).textContent = a.nombre; $('frase').textContent = a.frase || '';
  $('pasoPago').textContent = a.acepta_nequi && a.acepta_efectivo ? 'Por Nequi o en efectivo al recibir.' : a.acepta_nequi ? 'Por Nequi, al hacer el pedido.' : 'En efectivo, al recibir.';
  $('pieD').innerHTML = [a.horario && E(a.horario), a.zona && 'Entregas en ' + E(a.zona), a.whatsapp && `<span class="contacto"><a class="btn borde" href="tel:+57${E(a.whatsapp)}">Llamar</a><a class="btn borde" href="https://wa.me/57${E(a.whatsapp)}" rel="noopener">WhatsApp</a></span>`].filter(Boolean).join('<br>'); $('bMusica').hidden = a.musica === false; if (a.musica === false && quiere) ponMusica(false);
  $('avisos').innerHTML = (a.abierta === false ? `<div class="aviso a-alerta">Ahora estamos cerrados. ${a.abre ? E(a.abre) + ' Mientras tanto puedes mirar los productos.' : a.horario ? 'Atendemos: ' + E(a.horario) + '.' : 'Puedes mirar los productos y volver más tarde.'}</div>` : '') + T.avisos.map((v) => `<div class="aviso a-${E(v.tipo)}">${E(v.texto)}</div>`).join('');
}
async function cargar(primera) {
  try { T = await pide('tienda'); } catch (e) { if (primera) { $('rejilla').innerHTML = `<div class="vacio"><p>${E(e.message)}</p><button class="btn sol" id="otra">Reintentar</button></div>`; $('otra').onclick = () => cargar(true); } return; }
  if (A().mantenimiento) { if (!location.hash.startsWith('#pedido=')) { $('pagina').hidden = true; $('barra').hidden = true; $('flot').hidden = true; if (!$('cierre')) document.body.insertAdjacentHTML('afterbegin', `<div class="cierre" id="cierre"><img src="img/coco_entero.webp" alt=""><h1>Ya volvemos</h1><p>${E(A().mensaje_mantenimiento)}</p></div>`); } general(); return; }
  if ($('cierre')) { $('cierre').remove(); $('pagina').hidden = false; $('barra').hidden = false; }
  mirarCurso(); if (document.activeElement?.classList.contains('num')) return;
  for (const id in carro) { const p = P(id); if (!p || p.agotado) delete carro[id]; else if (carro[id] > p.maximo) carro[id] = p.maximo; } pon('coco-carro', carro); general(); pintar();
}

/* ---- hojas ---- */
const H = $('hoja');
function abrir(html, titulo) { $('hojaC').innerHTML = (titulo ? `<div class="hoja-h"><h2 id="hojaT">${E(titulo)}</h2><button class="cerrar" data-cerrar aria-label="Cerrar">×</button></div>` : '') + html; if (!H.open) H.showModal(); H.scrollTop = 0; }
H.addEventListener('close', () => { clearInterval(reloj); if (location.hash.startsWith('#pedido=')) history.replaceState(null, '', location.pathname); if (A().mantenimiento) cargar(); });
H.addEventListener('click', (e) => { if (e.target === H) H.close(); });
function verProducto(id) { const p = P(id); if (!p) return; abrir(`<div class="det" style="background:${color(p.color)}"><img src="${E(foto(p.imagen))}" alt="${E(p.nombre)}"></div><div class="hoja-h"><h2 id="hojaT">${E(p.nombre)}</h2><button class="cerrar" data-cerrar aria-label="Cerrar">×</button></div><p>${E(p.descripcion)}</p>${tieneDias(p) ? cuando('Si lo pides hoy, ' + llegaL(diaCo(p.entrega_dias)).replace('Llega', 'llega')) : ''}${precio(p)}<div data-det="${E(p.id)}">${cant(p)}</div>`); }
const cuenta = () => { const s = subtotal(), d = domicilio(s); return `${llegaCarro()}<div class="cuenta"><div><span>Productos</span><span>${pesos(s)}</span></div>${A().domicilio ? `<div><span>Domicilio</span><span>${d ? pesos(d) : 'Gratis'}</span></div>` : ''}${A().gratis_desde > s && A().domicilio ? `<p class="nota">Te faltan ${pesos(A().gratis_desde - s)} para el domicilio gratis.</p>` : ''}<div class="t"><span>Total</span><span>${pesos(s + d)}</span></div></div>`; };
function verCarro() {
  const l = lineas(); if (!l.length) return abrir('<div class="vacio"><p>Todavía no has agregado nada.</p><button class="btn sol" data-cerrar>Ver productos</button></div>', 'Tu carrito');
  abrir(l.map(({ p }) => `<div class="lin"><img src="${E(foto(p.imagen))}" alt=""><div><b>${E(p.nombre)}</b><span class="nota">${pesos(p.precio)} / ${E(p.unidad)}</span></div>${cant(p)}</div>`).join('') + '<div id="cCuenta"></div><button class="btn verde todo" id="aDatos">Continuar</button>', 'Tu carrito'); pintaCuenta();
}
function pintaCuenta() { const c = $('cCuenta'); if (!c) return; const falta = (A().minimo || 0) - subtotal(); c.innerHTML = cuenta() + (falta > 0 ? `<p class="err">El pedido mínimo es de ${pesos(A().minimo)}. Te faltan ${pesos(falta)}.</p>` : ''); $('aDatos').disabled = falta > 0 || A().abierta === false; }
function verDatos() {
  const c = (n, t, x = '') => `<label>${t}<input name="${n}" value="${E(datos[n])}" ${x}></label>`, a = A();
  const pg = [a.acepta_nequi && ['nequi', 'Nequi', 'Pagas ahora y nos envías el comprobante'], a.acepta_efectivo && ['efectivo', 'Efectivo', 'Pagas al recibir']].filter(Boolean);
  abrir(`<form id="fDatos" novalidate>${c('nombre', 'Nombre', 'required autocomplete="name" maxlength="80"')}${c('celular', 'Celular', 'required inputmode="tel" autocomplete="tel" maxlength="16"')}${c('direccion', 'Dirección', 'required autocomplete="street-address" maxlength="160"')}${c('barrio', 'Barrio <i>(opcional)</i>', 'maxlength="80"')}${c('indicaciones', 'Apto, torre o referencia <i>(opcional)</i>', 'maxlength="200"')}<label>Notas del pedido <i>(opcional)</i><textarea name="notas" maxlength="400"></textarea></label>
  <fieldset><legend>¿Cómo vas a pagar?</legend>${pg.map(([v, t, s], i) => `<label class="op"><input type="radio" name="metodo" value="${v}" ${i ? '' : 'checked'}><span>${t}<small>${s}</small></span></label>`).join('')}</fieldset>
  <label class="trampa" aria-hidden="true">No llenar<input name="sitio_web" tabindex="-1" autocomplete="off"></label>
  <label class="chk"><input type="checkbox" name="acepta"><span>Acepto que usen estos datos para entregar mi pedido. <button type="button" class="enlace" style="padding:0" data-priv>Ver detalles</button></span></label>
  ${cuenta()}<p class="err" id="eDatos" role="alert"></p><button class="btn verde todo" id="enviar">Hacer pedido</button><button type="button" class="btn borde todo" id="aCarro">Volver al carrito</button></form>`, '¿A dónde va?');
}
async function enviar(f) {
  const d = Object.fromEntries(new FormData(f)), err = $('eDatos'), falla = (m, n) => { err.textContent = m; f.elements[n]?.focus(); }; err.textContent = '';
  if (d.nombre.trim().length < 2) return falla('Escribe tu nombre.', 'nombre'); if (!/^(57)?3\d{9}$/.test(d.celular.replace(/\D/g, ''))) return falla('Escribe un celular de 10 dígitos que empiece por 3.', 'celular'); if (d.direccion.trim().length < 5) return falla('Escribe la dirección completa.', 'direccion'); if (!d.acepta) return falla('Marca la casilla para poder entregar tu pedido.', 'acepta');
  const b = $('enviar'); b.disabled = true; b.textContent = 'Enviando…'; datos = { nombre: d.nombre, celular: d.celular, direccion: d.direccion, barrio: d.barrio, indicaciones: d.indicaciones }; pon('coco-datos', datos);
  try { const l = lineas(), r = await pide('pedir', { ...d, acepta: true, items: l.map((x) => ({ id: x.p.id, cantidad: x.n })) }); carro = {}; pon('coco-carro', carro); guardaPedido(r.numero, r.token, l.map((x) => ({ id: x.p.id, n: x.n })), Date.now()); pintar(); acorde(); location.hash = 'pedido=' + r.token; }
  catch (e) { err.textContent = e.message; b.disabled = false; b.textContent = 'Hacer pedido'; cargar(); }
}
const PASOS = [['nuevo', 'Recibido'], ['preparando', 'Preparando'], ['camino', 'En camino'], ['entregado', 'Entregado']], PAGO = { pendiente: 'Pago pendiente', por_verificar: 'Verificando tu pago', pagado: 'Pagado', rechazado: 'No encontramos tu pago' };
let elPedido;
async function verPedido(t, fresco = true) {
  let p; try { p = await pide('seguir', { token: t }); } catch (e) { if (fresco) abrir(`<p>${E(e.message)}</p>`, 'Tu pedido'); return; }
  if (lee('coco-pedidos', []).some((x) => x.t === t)) guardaPedido(p.numero, t, p.items.map((x) => ({ id: x.id, n: x.cantidad })), Date.parse(p.creado)); elPedido = p; anota(t, p, true);
  const i = PASOS.findIndex((x) => x[0] === p.estado), a = A(), firma = JSON.stringify([p.estado, p.pago, p.entrega]); if (!fresco && H.dataset.f === firma) return; H.dataset.f = firma;
  const paga = p.metodo === 'nequi' && ['pendiente', 'rechazado'].includes(p.pago) && p.estado !== 'cancelado';
  abrir(`<p><span class="pildora p-${E(p.pago)}">${p.metodo === 'efectivo' && p.pago === 'pendiente' ? 'Pagas al recibir' : PAGO[p.pago]}</span></p>${p.entrega && !FIN.includes(p.estado) ? cuando(llegaL(p.entrega)) : ''}
  ${paga ? `<div class="nequi"><p>Envía por Nequi</p><p class="m">${pesos(p.total)}</p><p>al número</p><p class="num">${E(a.nequi.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3'))}</p>${a.nequi_titular ? `<p>A nombre de ${E(a.nequi_titular)}</p>` : ''}<button class="btn sol" data-copia="${E(a.nequi)}">Copiar número</button><ol><li>Abre tu app de Nequi y envía el valor exacto.</li><li>Vuelve aquí y pon la referencia o la captura.</li></ol></div>
  <form id="fPago" data-t="${E(t)}"><label>Referencia del pago<input name="referencia" autocomplete="off" maxlength="40"></label><label>Captura del comprobante <i>(opcional)</i><input type="file" name="captura" accept="image/*"></label><p class="err" id="ePago" role="alert"></p><button class="btn verde todo" id="bPago">Ya pagué</button></form>` : ''}
  ${p.estado === 'cancelado' ? `<p class="err">Este pedido fue cancelado.</p>${p.metodo === 'nequi' && ['pagado', 'por_verificar'].includes(p.pago) ? '<p>Si ya pagaste, escríbele a la tienda para la devolución.</p>' : ''}` : `<ol class="linea">${PASOS.map((x, k) => `<li class="${k <= i ? 'ya' : ''}" ${k === i ? 'aria-current="step"' : ''}>${x[1]}</li>`).join('')}</ol>`}
  <div class="cuenta">${p.items.map((x) => `<div><span>${x.cantidad} × ${E(x.nombre)}</span><span>${pesos(x.cantidad * x.precio)}</span></div>`).join('')}${p.domicilio ? `<div><span>Domicilio</span><span>${pesos(p.domicilio)}</span></div>` : ''}<div class="t"><span>Total</span><span>${pesos(p.total)}</span></div></div>
  ${a.whatsapp ? `<a class="btn borde todo" href="tel:+57${E(a.whatsapp)}">Llamar a la tienda</a><a class="btn borde todo" rel="noopener" href="https://wa.me/57${E(a.whatsapp)}?text=${encodeURIComponent('Hola, escribo por mi pedido #' + p.numero)}">Escribir por WhatsApp</a>` : ''}<div class="dosb"><button class="btn borde" id="bRecibo">Compartir recibo</button>${A().abierta === false || A().mantenimiento || !deNuevo(p.items.map((x) => ({ id: x.id, n: x.cantidad }))).length ? '' : '<button class="btn borde" id="bRepite">Pedir lo mismo</button>'}</div>${instalada || ya ? '' : '<div class="insta"><img src="img/icono-192.png" alt=""><div><b>Tenla en tu pantalla de inicio</b><span class="nota">Haz tu próximo pedido con un toque.</span></div><button class="btn borde" data-instala>Instalar app</button></div>'}${['nuevo', 'preparando'].includes(p.estado) ? `<div id="cancela"><button class="enlace" data-cancela="${E(t)}">Cancelar pedido</button></div>` : ''}<p class="nota">Esta pantalla se actualiza sola. Para volver, toca el recibo de arriba.</p>`, `Pedido #${p.numero}`);
  clearInterval(reloj); if (!['entregado', 'cancelado'].includes(p.estado)) reloj = setInterval(() => { const f = $('fPago'); if (document.hidden || (f && (f.referencia.value || f.captura.files.length))) return; verPedido(t, false); }, 15000);
}
function preguntaCancelar(t) { $('cancela').innerHTML = `<p><b>¿Quieres cancelar este pedido?</b></p><p class="err" id="eCancela" role="alert"></p><div class="dosb"><button class="btn borde" data-conserva="${E(t)}">No, conservarlo</button><button class="btn rojo" data-sicancela="${E(t)}">Sí, cancelar</button></div>`; $('cancela').scrollIntoView({ block: 'center' }); }
async function cancelar(t, b) { b.disabled = true; $('eCancela').textContent = ''; try { await pide('cancelar', { token: t }); await verPedido(t); brindis('Pedido cancelado'); cargar(); } catch (e) { b.disabled = false; if ($('eCancela')) $('eCancela').textContent = e.message; } }
async function reducir(f) { const b = await createImageBitmap(f), k = Math.min(1, 1300 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); }
async function pagar(f) {
  const b = $('bPago'); $('ePago').textContent = ''; if (f.referencia.value.trim().length < 4 && !f.captura.files.length) { $('ePago').textContent = 'Pon la referencia o adjunta la captura.'; return; } b.disabled = true; b.textContent = 'Enviando…';
  try { let img = null; if (f.captura.files[0]) try { img = await reducir(f.captura.files[0]); } catch { throw new Error('No pudimos leer esa imagen. Prueba con una captura.'); } await pide('pagar', { token: f.dataset.t, referencia: f.referencia.value, comprobante: img }); acorde(); await verPedido(f.dataset.t); } catch (e) { $('ePago').textContent = e.message; b.disabled = false; b.textContent = 'Ya pagué'; }
}
const dia = (f) => new Date(f).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' });
const verMis = () => abrir(`<div class="mis">${lee('coco-pedidos', []).map((m) => { const l = m.i ? deNuevo(m.i) : []; return `<article><h3>Pedido #${E(m.n)}</h3>${m.f ? `<p class="nota">${E(dia(m.f))}</p>` : ''}${l.length ? `<p>${E(resumen(l))}</p>` : ''}<div class="dosb"><button class="btn borde" data-pedido="${E(m.t)}">Ver pedido</button>${l.length && A().abierta !== false ? `<button class="btn sol" data-repite="${E(m.t)}">Pedir lo mismo</button>` : ''}</div></article>`; }).join('')}</div>`, 'Mis pedidos');
/* ---- recibo: una imagen para guardar o mandar por WhatsApp ---- */
async function recibo(p) {
  await Promise.all(['400 40px Titulo', '400 30px Texto', '800 30px Texto'].map((f) => document.fonts.load(f))).catch(() => {});
  const W = 1080, M = 80, c = document.createElement('canvas'), g = c.getContext('2d'), tx = (t, x, y, f, k, al = 'left') => { g.font = f; g.fillStyle = k; g.textAlign = al; g.fillText(t, x, y); };
  const parte = (t, w) => { const r = ['']; for (const x of t.split(' ')) { const y = r.at(-1) ? r.at(-1) + ' ' + x : x; if (g.measureText(y).width > w && r.at(-1)) r.push(x); else r[r.length - 1] = y; } return r; };
  g.font = '400 38px Texto,sans-serif'; const filas = p.items.map((x) => ({ l: parte(`${x.cantidad} × ${x.nombre}`, 640), v: pesos(x.cantidad * x.precio), s: `${pesos(x.precio)} / ${x.unidad}` }));
  const alto = filas.reduce((s, f) => s + f.l.length * 48 + 66, 0); c.width = W; c.height = 420 + alto + (p.domicilio ? 64 : 0) + 330 + (p.entrega && !FIN.includes(p.estado) ? 50 : 0);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#0b4f5c'; g.fillRect(0, 0, W, 250); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 252); g.bezierCurveTo(180, 170, 380, 190, 560, 226); g.bezierCurveTo(740, 262, 920, 210, W, 200); g.lineTo(W, 252); g.fill();
  const T1 = 'Titulo,sans-serif', T2 = 'Texto,sans-serif'; tx(A().nombre || 'Coco', M, 130, '400 84px ' + T1, '#ffc42e');
  tx('Pedido #' + p.numero, M, 326, '400 58px ' + T1, '#0b4f5c'); tx(dia(p.creado), M, 376, '400 32px ' + T2, '#48666b');
  let y = 450; for (const f of filas) { tx(f.v, W - M, y, '700 38px ' + T2, '#0c2f36', 'right'); for (const l of f.l) { tx(l, M, y, '600 38px ' + T2, '#0c2f36'); y += 48; } tx(f.s, M, y - 4, '400 29px ' + T2, '#48666b'); y += 66; }
  g.fillStyle = '#cfe5e2'; g.fillRect(M, y - 36, W - 2 * M, 3); y += 34;
  if (p.domicilio) { tx('Domicilio', M, y, '400 36px ' + T2, '#0c2f36'); tx(pesos(p.domicilio), W - M, y, '400 36px ' + T2, '#0c2f36', 'right'); y += 64; }
  y += 20; tx('Total', M, y, '800 54px ' + T2, '#0c2f36'); tx(pesos(p.total), W - M, y, '800 54px ' + T2, '#0c2f36', 'right'); y += 70;
  tx(p.estado === 'cancelado' ? 'Pedido cancelado' : `${p.metodo === 'nequi' ? 'Nequi' : 'Efectivo'}: ${p.pago === 'pagado' ? 'pagado' : p.pago === 'por_verificar' ? 'pago en verificación' : p.metodo === 'efectivo' ? 'se paga al recibir' : 'pago pendiente'}`, M, y, '700 36px ' + T2, p.pago === 'pagado' && p.estado !== 'cancelado' ? '#0b7a4b' : '#48666b');
  if (p.entrega && !FIN.includes(p.estado)) { y += 50; tx('Entrega: ' + fechaL(p.entrega), M, y, '700 36px ' + T2, '#0c2f36'); }
  tx('Resumen del pedido. No es factura electrónica.', M, y + 80, '400 28px ' + T2, '#48666b'); return new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('sin imagen')), 'image/png'));
}
async function comparte(b) {
  const p = elPedido; b.disabled = true;
  try {
    const f = new File([await recibo(p)], `recibo-${p.numero}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) await navigator.share({ files: [f], title: `Pedido #${p.numero}` });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); brindis('Recibo descargado'); }
  } catch (e) { if (e.name !== 'AbortError') brindis('No pudimos crear el recibo. Intenta de nuevo.'); } b.disabled = false;
}
const privacidad = () => abrir(`<p>Guardamos tu nombre, celular, dirección y, si pagas por Nequi, tu comprobante. Solo los usamos para preparar, entregar y cobrar tu pedido, y solo los ve quien administra la tienda.</p><p>No los vendemos ni los usamos para publicidad. Para consultarlos, corregirlos o borrarlos, escríbenos al ${E(A().whatsapp || A().nequi || 'número de la tienda')}.</p><button class="btn sol todo" data-cerrar>Entendido</button>`, 'Tus datos');
const porHash = () => { const m = /^#pedido=([0-9a-f]{32})$/.exec(location.hash); if (m) { delete H.dataset.f; verPedido(m[1]); } };

/* ---- sonido ---- */
const M = $('musica'); let ctx, quiere = false; M.volume = .45;
function nota(f, t = 0, v = .12) { try { ctx ??= new AudioContext(); const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + .35); o.connect(g).connect(ctx.destination); o.start(n); o.stop(n + .36); } catch { /* sin audio */ } }
const sonar = (n) => { if (quiere) nota([523, 587, 659, 784, 880][Math.min(n - 1, 4)]); }, acorde = () => { if (quiere) [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .09)); };
const botonMusica = (si) => { quiere = si; $('bMusica').setAttribute('aria-pressed', si); $('bMusica').setAttribute('aria-label', si ? 'Quitar música' : 'Activar música'); };
async function ponMusica(si) { if (!si) { M.pause(); botonMusica(false); return; } try { await M.play(); botonMusica(true); } catch { botonMusica(false); } }
// La música empieza sola. Si el navegador no la deja sonar todavía, empieza con el primer toque.
const alToque = (e) => { if (quiere || !e.target.closest?.('#bMusica')) { if (!quiere) ponMusica(true); quitaToque(); } else quitaToque(); };
const quitaToque = () => { for (const t of ['click', 'keydown']) removeEventListener(t, alToque, true); };
async function musicaInicial() { if (A().musica === false || A().mantenimiento || lee('coco-musica', true) === false) return; await ponMusica(true); if (!quiere) for (const t of ['click', 'keydown']) addEventListener(t, alToque, true); }
document.addEventListener('visibilitychange', () => { if (document.hidden) M.pause(); else { if (quiere) M.play().catch(() => {}); cargar(); } });

document.addEventListener('click', (e) => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.mas || d.menos) { const id = d.mas || d.menos; mover(id, d.mas ? 1 : -1); const x = b.closest('[data-det]'); if (x) x.innerHTML = cant(P(id)); else if (H.contains(b)) { const c = b.closest('.cant'); if (!carro[id] || !c) verCarro(); else { c.outerHTML = cant(P(id)); pintaCuenta(); (H.querySelector(`[data-${d.mas ? 'mas' : 'menos'}="${CSS.escape(id)}"]:not(:disabled)`) ?? H.querySelector(`[data-menos="${CSS.escape(id)}"]`))?.focus({ preventScroll: true }); } } }
  else if (d.cancela) preguntaCancelar(d.cancela); else if (d.sicancela) cancelar(d.sicancela, b); else if (d.conserva) $('cancela').innerHTML = `<button class="enlace" data-cancela="${E(d.conserva)}">Cancelar pedido</button>`;
  else if ('filtro' in d) { filtro = d.filtro; pintar(); } else if (d.ver) verProducto(d.ver); else if ('cerrar' in d) H.close(); else if (d.pedido) location.hash = 'pedido=' + d.pedido; else if (d.repite) repetir(lee('coco-pedidos', []).find((x) => x.t === d.repite)?.i ?? []); else if (b.id === 'bRepite') repetir(elPedido.items.map((x) => ({ id: x.id, n: x.cantidad }))); else if (b.id === 'bRecibo') comparte(b); else if ('priv' in d || b.id === 'bPriv') { if (H.open) window.open('#datos', '_blank', 'noopener'); else privacidad(); }
  else if (d.copia) navigator.clipboard.writeText(d.copia).then(() => { b.textContent = 'Número copiado'; }, () => brindis(d.copia));
  else if (b.id === 'bCarro' || b.id === 'bFlot' || b.id === 'aCarro') verCarro(); else if (b.id === 'aDatos') { if (lineas().length) verDatos(); else verCarro(); } else if (b.id === 'bMis') verMis(); else if (b.id === 'bMusica') { const si = !quiere; pon('coco-musica', si); ponMusica(si); } else if (b.id === 'bApp' || 'instala' in d) instalar();
});
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'fDatos') enviar(e.target); if (e.target.id === 'fPago') pagar(e.target); });
document.addEventListener('focusin', (e) => { if (e.target.dataset?.num) e.target.select(); });
document.addEventListener('input', (e) => { if (e.target.dataset?.num) escribe(e.target); });
document.addEventListener('change', (e) => { if (e.target.dataset?.num) escribe(e.target, true); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset?.num) e.target.blur(); });
addEventListener('hashchange', porHash);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const alMover = () => { $('barra').classList.toggle('fija', scrollY > 60); if (!quieto && scrollY < 1000) $('fondo').style.transform = `translateY(${scrollY * .1}px)`; }; addEventListener('scroll', alMover, { passive: true }); alMover();
$('bMis').hidden = !lee('coco-pedidos', []).length;
/* ---- instalar ---- */
let aviso, ya = false; const instalada = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; }); addEventListener('appinstalled', () => { ya = true; $('app').hidden = true; document.querySelector('.insta')?.remove(); if (matchMedia('(pointer:coarse)').matches) listaApp(); else brindis('Listo, ya la tienes instalada'); });
// Ninguna página puede obligar al celular a poner el ícono en la pantalla de inicio: si el celular solo lo deja en la lista de apps, aquí se explica cómo sacarlo.
const listaApp = () => abrir(`<div class="insta"><img src="img/icono-192.png" alt=""><div><b>Busca este ícono en tu pantalla de inicio</b><span class="nota">Puede tardar unos segundos en aparecer.</span></div></div><p><b>¿No lo ves ahí?</b></p><ol class="guia"><li>Desliza hacia arriba para ver todas tus apps.</li><li>Mantén el dedo sobre ${E(A().nombre || 'Coco')}.</li><li>Arrástralo a la pantalla de inicio, o toca "Agregar a inicio".</li></ol><button class="btn sol todo" data-cerrar>Entendido</button>`, 'Ya quedó instalada');
async function instalar() {
  if (aviso) { const a = aviso; aviso = null; a.prompt(); await a.userChoice; return; }
  const ios = /iphone|ipad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const dentro = /FBAN|FBAV|Instagram|; wv\)|TikTok|musical_ly/i.test(navigator.userAgent);
  abrir(`<ol class="guia">${(dentro ? ['Estás dentro de otra app y desde aquí no se puede instalar.', `Toca los tres puntos de arriba y elige "Abrir en ${ios ? 'Safari' : 'Chrome'}" o "Abrir en el navegador".`, 'Vuelve a tocar "Instalar app".'] : ios ? ['Abre esta página en Safari.', 'Toca el botón Compartir.', 'Elige "Agregar a inicio" y confirma.'] : ['Abre esta página en Chrome.', 'Toca los tres puntos de arriba.', 'Elige "Agregar a la pantalla principal" o "Instalar app".']).map((x) => `<li>${x}</li>`).join('')}</ol><button class="btn sol todo" data-cerrar>Entendido</button>`, 'Instala la app');
}
$('app').hidden = !!instalada;
await cargar(true); porHash(); musicaInicial(); if (location.hash === '#datos') privacidad();
setInterval(() => { if (!document.hidden && !H.open) cargar(); }, 90000);
if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js').catch(() => {});
