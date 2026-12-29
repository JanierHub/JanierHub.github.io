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

/* ---- pantalla ---- */
const cant = (p) => { const n = carro[p.id] || 0; return p.agotado ? '<button class="mas" disabled>Agotado</button>' : !n ? `<button class="mas" data-mas="${E(p.id)}" ${A().abierta === false ? 'disabled' : ''} aria-label="Agregar ${E(p.nombre)}">Agregar</button>` : `<div class="cant"><button data-menos="${E(p.id)}" aria-label="Quitar uno de ${E(p.nombre)}">−</button><output>${n}</output><button data-mas="${E(p.id)}" aria-label="Agregar otro ${E(p.nombre)}" ${n >= p.maximo ? 'disabled' : ''}>+</button></div>`; };
const precio = (p) => `<div class="precio">${p.precio_antes > p.precio ? `<s>${pesos(p.precio_antes)}</s>` : ''}${pesos(p.precio)} <small>/ ${E(p.unidad)}</small></div>`;
const sello = (p) => p.agotado ? '<span class="sello">Agotado</span>' : p.quedan ? `<span class="sello">Quedan ${p.quedan}</span>` : p.precio_antes > p.precio ? '<span class="sello">En oferta</span>' : '';
function pintar() {
  const cats = [...new Set(T.productos.map((p) => p.categoria))]; if (filtro && !cats.includes(filtro)) filtro = '';
  $('filtros').innerHTML = cats.length > 1 ? ['', ...cats].map((c) => `<button data-filtro="${E(c)}" aria-pressed="${c === filtro}">${E(c || 'Todo')}</button>`).join('') : '';
  const l = T.productos.filter((p) => !filtro || p.categoria === filtro);
  $('rejilla').innerHTML = l.length ? l.map((p) => `<article class="pro ${p.destacado && !filtro ? 'ancho' : ''} ${p.agotado ? 'agotado' : ''}" style="--c:${color(p.color)}" data-p="${E(p.id)}">${sello(p)}<button class="ver" data-ver="${E(p.id)}" aria-label="Ver ${E(p.nombre)}"><div class="foto"><img src="${E(foto(p.imagen))}" alt="" loading="lazy" width="600" height="600"></div></button><div class="info"><h3>${E(p.nombre)}</h3><p>${E(p.descripcion)}</p>${precio(p)}<div class="acc">${cant(p)}</div></div></article>`).join('') : '<p class="vacio">Pronto habrá productos aquí.</p>';
  total();
}
function total() {
  const l = lineas(), n = l.reduce((s, x) => s + x.n, 0); $('nCarro').hidden = !n; $('nCarro').textContent = n; $('flot').hidden = !n; $('fN').textContent = `Ver carrito (${n})`; $('fT').textContent = pesos(subtotal());
}
function refrescar(id) { const c = document.querySelector(`[data-p="${CSS.escape(id)}"] .acc`), p = P(id); const enfoque = document.activeElement?.dataset; if (c && p) { c.innerHTML = cant(p); if (enfoque && (enfoque.mas === id || enfoque.menos === id)) c.querySelector('[data-mas]')?.focus({ preventScroll: true }); } total(); }
function mover(id, d) { const p = P(id); if (!p) return; const n = Math.max(0, Math.min(p.maximo, (carro[id] || 0) + d)); if (n) carro[id] = n; else delete carro[id]; pon('coco-carro', carro); refrescar(id); if (d > 0) sonar(n); }
function general() {
  const a = A(); document.title = `${a.nombre}: haz tu pedido`; for (const i of ['marca', 'pieN']) $(i).textContent = a.nombre; $('frase').textContent = a.frase || '';
  $('pasoPago').textContent = a.acepta_nequi && a.acepta_efectivo ? 'Por Nequi o en efectivo al recibir.' : a.acepta_nequi ? 'Por Nequi, al hacer el pedido.' : 'En efectivo, al recibir.';
  $('pieD').innerHTML = [a.horario && E(a.horario), a.zona && 'Entregas en ' + E(a.zona), a.whatsapp && `<span class="contacto"><a class="btn borde" href="tel:+57${E(a.whatsapp)}">Llamar</a><a class="btn borde" href="https://wa.me/57${E(a.whatsapp)}" rel="noopener">WhatsApp</a></span>`].filter(Boolean).join('<br>'); $('bMusica').hidden = a.musica === false; if (a.musica === false && quiere) ponMusica(false);
  $('avisos').innerHTML = (a.abierta === false ? `<div class="aviso a-alerta">Ahora estamos cerrados. ${a.horario ? 'Atendemos: ' + E(a.horario) + '.' : 'Puedes mirar los productos y volver más tarde.'}</div>` : '') + T.avisos.map((v) => `<div class="aviso a-${E(v.tipo)}">${E(v.texto)}</div>`).join('');
}
async function cargar(primera) {
  try { T = await pide('tienda'); } catch (e) { if (primera) { $('rejilla').innerHTML = `<div class="vacio"><p>${E(e.message)}</p><button class="btn sol" id="otra">Reintentar</button></div>`; $('otra').onclick = () => cargar(true); } return; }
  if (A().mantenimiento) { if (!location.hash.startsWith('#pedido=')) { $('pagina').hidden = true; $('barra').hidden = true; $('flot').hidden = true; if (!$('cierre')) document.body.insertAdjacentHTML('afterbegin', `<div class="cierre" id="cierre"><img src="img/coco_entero.webp" alt=""><h1>Ya volvemos</h1><p>${E(A().mensaje_mantenimiento)}</p></div>`); } general(); return; }
  if ($('cierre')) { $('cierre').remove(); $('pagina').hidden = false; $('barra').hidden = false; }
  for (const id in carro) { const p = P(id); if (!p || p.agotado) delete carro[id]; else if (carro[id] > p.maximo) carro[id] = p.maximo; } pon('coco-carro', carro); general(); pintar();
}

/* ---- hojas ---- */
const H = $('hoja');
function abrir(html, titulo) { $('hojaC').innerHTML = (titulo ? `<div class="hoja-h"><h2 id="hojaT">${E(titulo)}</h2><button class="cerrar" data-cerrar aria-label="Cerrar">×</button></div>` : '') + html; if (!H.open) H.showModal(); H.scrollTop = 0; }
H.addEventListener('close', () => { clearInterval(reloj); if (location.hash.startsWith('#pedido=')) history.replaceState(null, '', location.pathname); if (A().mantenimiento) cargar(); });
H.addEventListener('click', (e) => { if (e.target === H) H.close(); });
function verProducto(id) { const p = P(id); if (!p) return; abrir(`<div class="det" style="background:${color(p.color)}"><img src="${E(foto(p.imagen))}" alt="${E(p.nombre)}"></div><div class="hoja-h"><h2 id="hojaT">${E(p.nombre)}</h2><button class="cerrar" data-cerrar aria-label="Cerrar">×</button></div><p>${E(p.descripcion)}</p>${precio(p)}<div data-det="${E(p.id)}">${cant(p)}</div>`); }
const cuenta = () => { const s = subtotal(), d = domicilio(s); return `<div class="cuenta"><div><span>Productos</span><span>${pesos(s)}</span></div>${A().domicilio ? `<div><span>Domicilio</span><span>${d ? pesos(d) : 'Gratis'}</span></div>` : ''}${A().gratis_desde > s && A().domicilio ? `<p class="nota">Te faltan ${pesos(A().gratis_desde - s)} para el domicilio gratis.</p>` : ''}<div class="t"><span>Total</span><span>${pesos(s + d)}</span></div></div>`; };
function verCarro() {
  const l = lineas(); if (!l.length) return abrir('<div class="vacio"><p>Todavía no has agregado nada.</p><button class="btn sol" data-cerrar>Ver productos</button></div>', 'Tu carrito');
  const falta = (A().minimo || 0) - subtotal();
  abrir(l.map(({ p }) => `<div class="lin"><img src="${E(foto(p.imagen))}" alt=""><div><b>${E(p.nombre)}</b><span class="nota">${pesos(p.precio)} / ${E(p.unidad)}</span></div>${cant(p)}</div>`).join('') + cuenta() + (falta > 0 ? `<p class="err">El pedido mínimo es de ${pesos(A().minimo)}. Te faltan ${pesos(falta)}.</p>` : '') + `<button class="btn verde todo" id="aDatos" ${falta > 0 || A().abierta === false ? 'disabled' : ''}>Continuar</button>`, 'Tu carrito');
}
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
  try { const r = await pide('pedir', { ...d, acepta: true, items: lineas().map((x) => ({ id: x.p.id, cantidad: x.n })) }); carro = {}; pon('coco-carro', carro); const m = lee('coco-pedidos', []); m.unshift({ n: r.numero, t: r.token }); pon('coco-pedidos', m.slice(0, 20)); $('bMis').hidden = false; pintar(); acorde(); location.hash = 'pedido=' + r.token; }
  catch (e) { err.textContent = e.message; b.disabled = false; b.textContent = 'Hacer pedido'; cargar(); }
}
const PASOS = [['nuevo', 'Recibido'], ['preparando', 'Preparando'], ['camino', 'En camino'], ['entregado', 'Entregado']], PAGO = { pendiente: 'Pago pendiente', por_verificar: 'Verificando tu pago', pagado: 'Pagado', rechazado: 'No encontramos tu pago' };
async function verPedido(t, fresco = true) {
  let p; try { p = await pide('seguir', { token: t }); } catch (e) { if (fresco) abrir(`<p>${E(e.message)}</p>`, 'Tu pedido'); return; }
  const i = PASOS.findIndex((x) => x[0] === p.estado), a = A(), firma = JSON.stringify([p.estado, p.pago]); if (!fresco && H.dataset.f === firma) return; H.dataset.f = firma;
  const paga = p.metodo === 'nequi' && ['pendiente', 'rechazado'].includes(p.pago) && p.estado !== 'cancelado';
  abrir(`<p><span class="pildora p-${E(p.pago)}">${p.metodo === 'efectivo' && p.pago === 'pendiente' ? 'Pagas al recibir' : PAGO[p.pago]}</span></p>
  ${paga ? `<div class="nequi"><p>Envía por Nequi</p><p class="m">${pesos(p.total)}</p><p>al número</p><p class="num">${E(a.nequi.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3'))}</p>${a.nequi_titular ? `<p>A nombre de ${E(a.nequi_titular)}</p>` : ''}<button class="btn sol" data-copia="${E(a.nequi)}">Copiar número</button><ol><li>Abre tu app de Nequi y envía el valor exacto.</li><li>Vuelve aquí y pon la referencia o la captura.</li></ol></div>
  <form id="fPago" data-t="${E(t)}"><label>Referencia del pago<input name="referencia" autocomplete="off" maxlength="40"></label><label>Captura del comprobante <i>(opcional)</i><input type="file" name="captura" accept="image/*"></label><p class="err" id="ePago" role="alert"></p><button class="btn verde todo" id="bPago">Ya pagué</button></form>` : ''}
  ${p.estado === 'cancelado' ? '<p class="err">Este pedido fue cancelado.</p>' : `<ol class="linea">${PASOS.map((x, k) => `<li class="${k <= i ? 'ya' : ''}" ${k === i ? 'aria-current="step"' : ''}>${x[1]}</li>`).join('')}</ol>`}
  <div class="cuenta">${p.items.map((x) => `<div><span>${x.cantidad} × ${E(x.nombre)}</span><span>${pesos(x.cantidad * x.precio)}</span></div>`).join('')}${p.domicilio ? `<div><span>Domicilio</span><span>${pesos(p.domicilio)}</span></div>` : ''}<div class="t"><span>Total</span><span>${pesos(p.total)}</span></div></div>
  ${a.whatsapp ? `<a class="btn borde todo" href="tel:+57${E(a.whatsapp)}">Llamar a la tienda</a><a class="btn borde todo" rel="noopener" href="https://wa.me/57${E(a.whatsapp)}?text=${encodeURIComponent('Hola, escribo por mi pedido #' + p.numero)}">Escribir por WhatsApp</a>` : ''}<p class="nota">Esta pantalla se actualiza sola. Para volver, toca el recibo de arriba.</p>`, `Pedido #${p.numero}`);
  clearInterval(reloj); if (!['entregado', 'cancelado'].includes(p.estado)) reloj = setInterval(() => { const f = $('fPago'); if (document.hidden || (f && (f.referencia.value || f.captura.files.length))) return; verPedido(t, false); }, 15000);
}
async function reducir(f) { const b = await createImageBitmap(f), k = Math.min(1, 1300 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); }
async function pagar(f) {
  const b = $('bPago'); $('ePago').textContent = ''; if (f.referencia.value.trim().length < 4 && !f.captura.files.length) { $('ePago').textContent = 'Pon la referencia o adjunta la captura.'; return; } b.disabled = true; b.textContent = 'Enviando…';
  try { let img = null; if (f.captura.files[0]) try { img = await reducir(f.captura.files[0]); } catch { throw new Error('No pudimos leer esa imagen. Prueba con una captura.'); } await pide('pagar', { token: f.dataset.t, referencia: f.referencia.value, comprobante: img }); acorde(); await verPedido(f.dataset.t); } catch (e) { $('ePago').textContent = e.message; b.disabled = false; b.textContent = 'Ya pagué'; }
}
const verMis = () => abrir(lee('coco-pedidos', []).map((m) => `<button class="btn borde todo" data-pedido="${E(m.t)}">Pedido #${E(m.n)}</button>`).join(''), 'Mis pedidos');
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
  if (d.mas || d.menos) { const id = d.mas || d.menos; mover(id, d.mas ? 1 : -1); const x = b.closest('[data-det]'); if (x) x.innerHTML = cant(P(id)); else if (H.contains(b)) verCarro(); }
  else if ('filtro' in d) { filtro = d.filtro; pintar(); } else if (d.ver) verProducto(d.ver); else if ('cerrar' in d) H.close(); else if (d.pedido) location.hash = 'pedido=' + d.pedido; else if ('priv' in d || b.id === 'bPriv') { if (H.open) window.open('#datos', '_blank', 'noopener'); else privacidad(); }
  else if (d.copia) navigator.clipboard.writeText(d.copia).then(() => { b.textContent = 'Número copiado'; }, () => brindis(d.copia));
  else if (b.id === 'bCarro' || b.id === 'bFlot' || b.id === 'aCarro') verCarro(); else if (b.id === 'aDatos') verDatos(); else if (b.id === 'bMis') verMis(); else if (b.id === 'bMusica') { const si = !quiere; pon('coco-musica', si); ponMusica(si); } else if (b.id === 'bApp') instalar();
});
document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'fDatos') enviar(e.target); if (e.target.id === 'fPago') pagar(e.target); });
addEventListener('hashchange', porHash);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const alMover = () => { $('barra').classList.toggle('fija', scrollY > 60); if (!quieto && scrollY < 1000) $('fondo').style.transform = `translateY(${scrollY * .1}px)`; }; addEventListener('scroll', alMover, { passive: true }); alMover();
$('bMis').hidden = !lee('coco-pedidos', []).length;
/* ---- instalar ---- */
let aviso; const instalada = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; }); addEventListener('appinstalled', () => { $('app').hidden = true; brindis('Listo, ya la tienes en tu celular'); });
async function instalar() {
  if (aviso) { const a = aviso; aviso = null; a.prompt(); await a.userChoice; return; }
  const ios = /iphone|ipad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  abrir(`<ol class="guia">${(ios ? ['Abre esta página en Safari.', 'Toca el botón Compartir.', 'Elige "Agregar a inicio" y confirma.'] : ['Abre esta página en Chrome.', 'Toca los tres puntos de arriba.', 'Elige "Agregar a la pantalla principal" o "Instalar app".']).map((x) => `<li>${x}</li>`).join('')}</ol><button class="btn sol todo" data-cerrar>Entendido</button>`, 'Instala la app');
}
$('app').hidden = !!instalada;
await cargar(true); porHash(); musicaInicial(); if (location.hash === '#datos') privacidad();
setInterval(() => { if (!document.hidden && !H.open) cargar(); }, 90000);
if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js').catch(() => {});
