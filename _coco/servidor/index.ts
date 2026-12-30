// Servidor de la tienda de coco. Todo pasa por aquí: el navegador nunca habla directo con la base de datos.
import postgres from "npm:postgres@3.4.5";
import webpush from "npm:web-push@3.6.7";
const sql = postgres(Deno.env.get("COCO_DB") ?? Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: Number(Deno.env.get("COCO_MAX") ?? 3), idle_timeout: 20, onnotice: () => {} });
const SITIO = "https://janierhub.github.io", TIENDA = SITIO + "/coco/", PANEL = SITIO + "/coco-panel/";
const ORIGENES = [SITIO, "http://localhost:8123"];
class Falla extends Error { constructor(m: string, public s = 400) { super(m); } }
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((x) => parseInt(x, 16)));
const azar = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function derivar(clave: string, sal: string, it: number) {
  const k = await crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(sal), iterations: it }, k, 256));
}
const crearClave = async (c: string) => { const s = azar(16); return `310000$${s}$${await derivar(c, s, 310000)}`; };
async function revisarClave(c: string, g: string | null) {
  const [it, s, h] = (g ?? "310000$00$00").split("$"); const x = await derivar(c, s, +it);
  let d = x.length ^ h.length; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ (h.charCodeAt(i) || 0);
  return d === 0;
}
const txt = (v: unknown, max: number, min = 0, campo = "") => { const s = String(v ?? "").trim().slice(0, max); if (s.length < min) throw new Falla(`Completa: ${campo}.`); return s; };
const ent = (v: unknown, max = 100000000) => { const n = Math.round(Number(v)); if (!Number.isFinite(n) || n < 0 || n > max) throw new Falla("Revisa los números."); return n; };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const uuid = (v: unknown) => { const s = String(v ?? ""); if (!UUID.test(s)) throw new Falla("Dato no válido."); return s; };
async function limite(clave: string, max: number, min: number, m = "Demasiados intentos. Espera unos minutos.") {
  const k = await sha(clave);
  const [{ n }] = await sql`select count(*)::int n from coco.limites where clave=${k} and creado > now() - make_interval(mins => ${min})`;
  if (n >= max) throw new Falla(m, 429);
  await sql`insert into coco.limites(clave) values(${k})`;
}
async function guardarImagen(d: unknown, publica: boolean) {
  const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(d ?? "")); if (!m) throw new Falla("La imagen debe ser JPG, PNG o WebP.");
  if (m[2].length > 1_400_000) throw new Falla("La imagen es muy pesada.");
  const b = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  const ok = (b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50) || (b[0] === 0x52 && b[8] === 0x57); if (!ok) throw new Falla("La imagen no es válida.");
  const [r] = await sql`insert into coco.imagenes(tipo,publica,datos) values(${m[1]},${publica},${b}) returning id`; return r.id as string;
}
async function vapid() {
  let r = await sql`select nombre,valor from coco.secretos where nombre in ('vapid_pub','vapid_priv')`;
  if (r.length < 2) {
    const k = webpush.generateVAPIDKeys();
    await sql.begin(async (t) => { await t`select pg_advisory_xact_lock(7781)`; const [{ n }] = await t`select count(*)::int n from coco.secretos where nombre='vapid_pub'`;
      if (!n) await t`insert into coco.secretos values('vapid_pub',${k.publicKey}),('vapid_priv',${k.privateKey})`; });
    r = await sql`select nombre,valor from coco.secretos where nombre in ('vapid_pub','vapid_priv')`;
  }
  const g = (n: string) => r.find((x) => x.nombre === n)!.valor as string; return { pub: g("vapid_pub"), priv: g("vapid_priv") };
}
// Envía al celular (push) y, si hay clave de Resend, al correo del administrador. Sin datos del cliente en el mensaje.
async function avisar(titulo: string, detalle: string) {
  const res = { push: 0, correo: false };
  try {
    const subs = await sql`select * from coco.push`;
    if (subs.length) { const v = await vapid();
      await Promise.all(subs.map(async (s) => { try {
        const d = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: s.claves }, JSON.stringify({ titulo, detalle, url: PANEL }), { vapidDetails: { subject: "https://janierhub.github.io/coco/", publicKey: v.pub, privateKey: v.priv }, TTL: 86400, urgency: "high" });
        const r = await fetch(d.endpoint, { method: "POST", headers: d.headers as Record<string, string>, body: d.body });
        if (r.status === 404 || r.status === 410) await sql`delete from coco.push where endpoint=${s.endpoint}`; else if (r.ok) res.push++; else console.error("push", r.status);
      } catch (e) { console.error("push", e); } })); }
  } catch (e) { console.error(e); }
  const k = Deno.env.get("RESEND_API_KEY");
  if (k) try { const [a] = await sql`select correo from coco.admin`;
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${k}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Tienda de coco <onboarding@resend.dev>", to: [a.correo], subject: titulo, text: `${detalle}\n\nÁbrelo en tu panel: ${PANEL}` }) });
    res.correo = r.ok; if (!r.ok) console.error("correo", r.status); } catch (e) { console.error(e); }
  return res;
}
const enFondo = (p: Promise<unknown>) => { const E = (globalThis as any).EdgeRuntime; if (E?.waitUntil) E.waitUntil(p); else p.catch(() => {}); };
const VISIBLES = ["nombre", "frase", "abierta", "mantenimiento", "mensaje_mantenimiento", "acepta_nequi", "nequi", "nequi_titular", "acepta_efectivo", "domicilio", "gratis_desde", "minimo", "whatsapp", "horario", "zona", "musica"];
const ajustes = async () => (await sql`select datos from coco.ajustes where id=1`)[0].datos as Record<string, any>;
// Horario semanal de Ajustes: { activo, dias: 7 veces ["08:00","17:00"] o null }, empezando en domingo. Hora de Colombia (sin cambio de hora).
const DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const hora12 = (h: string) => { const [a, b] = h.split(":").map(Number); return `${a % 12 || 12}:${String(b).padStart(2, "0")} ${a < 12 ? "a. m." : "p. m."}`; };
function horario(a: Record<string, any>) {
  if (!a.horas?.activo) return { abierto: true, abre: "", texto: "" }; const c = new Date(Date.now() - 5 * 36e5), hoy = c.getUTCDay(), hm = c.toISOString().slice(11, 16), D = a.horas.dias as ([string, string] | null)[];
  const abierto = !!D[hoy] && hm >= D[hoy]![0] && hm < D[hoy]![1]; let abre = "";
  if (!abierto) for (let i = 0; i < 8; i++) { const n = (hoy + i) % 7, x = D[n]; if (x && (i > 0 || hm < x[0])) { abre = `Abrimos ${i === 0 ? "hoy" : i === 1 ? "mañana" : "el " + DIA[n]} a las ${hora12(x[0])}`; break; } }
  const g: { de: number; a: number; h: string }[] = []; for (const n of [1, 2, 3, 4, 5, 6, 0]) { const x = D[n]; if (!x) continue; const h = `${hora12(x[0])} a ${hora12(x[1])}`, u = g.at(-1); if (u && u.h === h && (u.a + 1) % 7 === n) u.a = n; else g.push({ de: n, a: n, h }); }
  const t = g.map((x) => `${DIA[x.de]}${x.de === x.a ? "" : ((x.de + 1) % 7 === x.a ? " y " : " a ") + DIA[x.a]}, ${x.h}`).join("; "); return { abierto, abre, texto: t.charAt(0).toUpperCase() + t.slice(1) };
}
const revisaHoras = (v: any) => { const D = v?.dias; if (!Array.isArray(D) || D.length !== 7) throw new Falla("Revisa el horario."); const H = /^([01]\d|2[0-3]):[0-5]\d$/;
  const dias = D.map((x: any, i: number) => { if (!x) return null; if (!H.test(x[0]) || !H.test(x[1])) throw new Falla(`Completa las horas del ${DIA[i]}.`); if (x[0] >= x[1]) throw new Falla(`El ${DIA[i]} debe cerrar después de abrir.`); return [x[0], x[1]]; });
  if (v.activo && !dias.some(Boolean)) throw new Falla("Marca al menos un día abierto, o apaga el horario."); return { activo: !!v.activo, dias }; };
async function sesion(req: Request) {
  const t = (req.headers.get("authorization") ?? "").replace(/^Bearer /, ""); if (!/^[0-9a-f]{64}$/.test(t)) throw new Falla("Inicia sesión.", 401);
  const h = await sha(t); const r = await sql`select 1 from coco.sesiones where token=${h} and vence>now()`; if (!r.length) throw new Falla("Tu sesión venció. Entra de nuevo.", 401); return h;
}
async function nuevaSesion() { const t = azar(); await sql`delete from coco.sesiones where vence<now()`; await sql`delete from coco.limites where creado<now()-interval '1 day'`;
  await sql`insert into coco.sesiones(token,vence) values(${await sha(t)},now()+interval '30 days')`; return { token: t }; }

const publicas: Record<string, (d: any, ip: string, req: Request) => Promise<unknown>> = {
  async tienda() {
    const a = await ajustes(); const s: Record<string, any> = {}; for (const k of VISIBLES) s[k] = a[k]; if (!a.acepta_nequi) s.nequi = ""; const h = horario(a); if (h.texto) s.horario = h.texto; if (!h.abierto && s.abierta !== false) { s.abierta = false; s.abre = h.abre; }
    if (a.mantenimiento) return { ajustes: s, productos: [], avisos: [] };
    const productos = await sql`select id,nombre,descripcion,precio,precio_antes,unidad,categoria,imagen,color,destacado,entrega_dias,existencias=0 as agotado,case when existencias<=alerta_en then existencias end as quedan,existencias as maximo from coco.productos where visible order by orden,nombre`;
    const avisos = await sql`select id,texto,tipo from coco.avisos where activo and (hasta is null or hasta>now()) order by creado desc limit 5`;
    return { ajustes: s, productos: productos.map((p) => ({ ...p, maximo: p.maximo === null ? 500 : Math.min(p.maximo, 500), agotado: !!p.agotado })), avisos };
  },
  async pedir(d, ip) {
    if (d.sitio_web) return { numero: 0, token: "0", total: 0 };
    const h = horario(await ajustes()); if (!h.abierto) throw new Falla(`Ahora estamos cerrados. ${h.abre}`, 409);
    await limite("pedir:" + ip, 8, 60, "Has hecho varios pedidos seguidos. Espera un rato o escríbenos."); await limite("pedir:todos", 150, 60, "Hay muchos pedidos en este momento. Intenta en unos minutos.");
    const celular = String(d.celular ?? "").replace(/\D/g, "").replace(/^57(?=3\d{9}$)/, ""); if (!/^3\d{9}$/.test(celular)) throw new Falla("Escribe un celular colombiano de 10 dígitos.");
    if (d.acepta !== true) throw new Falla("Debes aceptar el uso de tus datos para la entrega.");
    if (!Array.isArray(d.items) || !d.items.length || d.items.length > 60) throw new Falla("El carrito está vacío.");
    const o: any = { nombre: txt(d.nombre, 80, 2, "nombre"), celular, direccion: txt(d.direccion, 160, 5, "dirección"), barrio: txt(d.barrio, 80), indicaciones: txt(d.indicaciones, 200), notas: txt(d.notas, 400), metodo: d.metodo === "nequi" ? "nequi" : "efectivo", referencia: "", token: azar(16),
      items: d.items.map((x: any) => ({ id: uuid(x.id), cantidad: ent(x.cantidad, 500) })) };
    const [{ r }] = await sql`select coco.crear_pedido(${sql.json(o)}) r`; const nuevas = await sql`select titulo,detalle from coco.notificaciones where tipo='inventario' and creado>now()-interval '5 seconds'`;
    enFondo(Promise.all([avisar(`Pedido nuevo #${r.numero}`, `Total $${Number(r.total).toLocaleString("es-CO")}. Toca para verlo.`), ...nuevas.map((n) => avisar(n.titulo, n.detalle))]));
    return { numero: r.numero, token: r.token, total: r.total };
  },
  async seguir(d) {
    const [p] = await sql`select numero,nombre,items,subtotal,domicilio,total,estado,metodo,pago,referencia,comprobante is not null as con_comprobante,entrega::text,creado from coco.pedidos where token=${txt(d.token, 64)} and creado>now()-interval '60 days'`; if (!p) throw new Falla("No encontramos ese pedido.", 404); return { ...p, nombre: p.nombre.split(" ")[0] };
  },
  async pagar(d, ip) {
    await limite("pagar:" + ip, 12, 60);
    const [p] = await sql`select id,numero,estado,pago,metodo from coco.pedidos where token=${txt(d.token, 64)}`; if (!p) throw new Falla("No encontramos ese pedido.", 404);
    if (p.metodo !== "nequi" || p.pago === "pagado" || p.estado === "cancelado") throw new Falla("Este pedido no necesita comprobante.");
    const ref = txt(d.referencia, 40).replace(/[^\w-]/g, ""); if (ref.length < 4 && !d.comprobante) throw new Falla("Pon la referencia del pago o adjunta la captura.");
    const img = d.comprobante ? await guardarImagen(d.comprobante, false) : null;
    await sql`update coco.pedidos set referencia=${ref},comprobante=coalesce(${img}::uuid,comprobante),pago='por_verificar',actualizado=now() where id=${p.id}`;
    await sql`insert into coco.notificaciones(tipo,titulo,detalle,pedido) values('pago',${"Pago por verificar #" + p.numero},${"El cliente dice que pagó por Nequi. Compruébalo en tu app de Nequi antes de aprobar."},${p.id})`;
    enFondo(avisar(`Pago por verificar #${p.numero}`, "Revisa tu Nequi y confírmalo en el panel.")); return { ok: true };
  },
  // El cliente cancela su pedido. Cerca de la entrega ya no se puede: las horas se cuentan desde la hora de entregas de Ajustes.
  async cancelar(d, ip) {
    await limite("cancelar:" + ip, 10, 60); const a = await ajustes(), horas = a.cancela_horas ?? 10, hora = a.entrega_hora ?? 8;
    const p = await sql.begin(async (t) => {
      const [p] = await t`select id,numero,estado,metodo,pago,total,entrega is null as sin_fecha,now()>(entrega+make_interval(hours=>${hora}::int)) at time zone 'America/Bogota'-make_interval(hours=>${horas}::int) as tarde from coco.pedidos where token=${txt(d.token, 64)} for update`; if (!p) throw new Falla("No encontramos ese pedido.", 404);
      if (p.estado === "cancelado") return null; if (p.estado === "entregado") throw new Falla("Este pedido ya fue entregado.", 409); if (p.estado === "camino") throw new Falla("Tu pedido ya va en camino y no se puede cancelar.", 409);
      if (p.sin_fecha && p.estado !== "nuevo") throw new Falla("Tu pedido ya se está preparando y no se puede cancelar.", 409); if (p.tarde) throw new Falla(`Ya no se puede cancelar: faltan menos de ${horas} horas para la entrega.`, 409);
      await t`select coco.cambiar_estado(${p.id},'cancelado')`; const pago = p.metodo === "nequi" && ["pagado", "por_verificar"].includes(p.pago);
      await t`insert into coco.notificaciones(tipo,titulo,detalle,pedido) values('pedido',${"Pedido cancelado #" + p.numero},${"Lo canceló el cliente." + (pago ? ` Dice que pagó $${Number(p.total).toLocaleString("es-CO")} por Nequi: revisa si debes devolverlo.` : "")},${p.id})`; return { numero: p.numero, pago };
    });
    if (p) enFondo(avisar(`Pedido cancelado #${p.numero}`, p.pago ? "Lo canceló el cliente. Revisa si debes devolver el pago." : "Lo canceló el cliente.")); return { ok: true };
  },
  async entrar(d, ip) {
    await limite("entrar:" + ip, 8, 15); await limite("entrar:todos", 60, 15);
    const [a] = await sql`select * from coco.admin`; const ok = await revisarClave(String(d.clave ?? "").slice(0, 200), a.clave);
    if (!ok || !a.clave || String(d.correo ?? "").trim().toLowerCase() !== a.correo) throw new Falla("Correo o contraseña incorrectos.", 401); return nuevaSesion();
  },
  async activar(d, ip) {
    await limite("activar:" + ip, 10, 15); const c = String(d.clave ?? ""); if (c.length < 10 || c.length > 200) throw new Falla("La contraseña debe tener al menos 10 caracteres.");
    const g = await crearClave(c); const r = await sql`update coco.admin set clave=${g},activacion=null,activacion_vence=null where activacion=${await sha(txt(d.codigo, 128, 20, "código"))} and activacion_vence>now() and correo=${String(d.correo ?? "").trim().toLowerCase()} returning id`;
    if (!r.length) throw new Falla("El correo no coincide, o este enlace ya se usó o venció.", 403); await sql`delete from coco.sesiones`; return nuevaSesion();
  },
};
const CAMPOS_AJ: Record<string, (v: any) => any> = { nombre: (v) => txt(v, 40, 1, "nombre"), frase: (v) => txt(v, 120), abierta: Boolean, mantenimiento: Boolean, horas: revisaHoras, mensaje_mantenimiento: (v) => txt(v, 200), acepta_nequi: Boolean, nequi: (v) => { const s = String(v ?? "").replace(/\D/g, ""); if (!/^3\d{9}$/.test(s)) throw new Falla("El Nequi debe ser un celular de 10 dígitos."); return s; }, nequi_titular: (v) => txt(v, 60), acepta_efectivo: Boolean, domicilio: (v) => ent(v), gratis_desde: (v) => ent(v), minimo: (v) => ent(v), whatsapp: (v) => { const s = String(v ?? "").replace(/\D/g, ""); if (s && !/^3\d{9}$/.test(s)) throw new Falla("El WhatsApp debe tener 10 dígitos."); return s; }, entrega_hora: (v) => ent(v, 23), cancela_horas: (v) => ent(v, 240), horario: (v) => txt(v, 120), zona: (v) => txt(v, 120), musica: Boolean };
const privadas: Record<string, (d: any, h: string, req: Request) => Promise<unknown>> = {
  async resumen() {
    const [n] = await sql`select (select count(*)::int from coco.notificaciones where not leida) sin_leer,(select count(*)::int from coco.pedidos where estado='nuevo') nuevos,(select count(*)::int from coco.pedidos where pago='por_verificar' and estado<>'cancelado') por_verificar,(select coalesce(max(id),0)::int from coco.notificaciones) ultima`;
    const B = sql`(now() at time zone 'America/Bogota')::date`;
    const [v] = await sql`select coalesce(sum(total) filter(where (creado at time zone 'America/Bogota')::date=${B}),0)::int hoy,count(*) filter(where (creado at time zone 'America/Bogota')::date=${B})::int pedidos_hoy,coalesce(sum(total) filter(where creado>now()-interval '7 days'),0)::int semana,coalesce(sum(total) filter(where date_trunc('month',creado at time zone 'America/Bogota')=date_trunc('month',now() at time zone 'America/Bogota')),0)::int mes from coco.pedidos where estado<>'cancelado'`;
    const dias = await sql`select to_char(g,'YYYY-MM-DD') dia,coalesce(sum(p.total),0)::int total from generate_series(${B}-6,${B},interval '1 day') g left join coco.pedidos p on (p.creado at time zone 'America/Bogota')::date=g::date and p.estado<>'cancelado' group by g order by g`;
    const top = await sql`select x->>'nombre' nombre,sum((x->>'cantidad')::int)::int cantidad from coco.pedidos,jsonb_array_elements(items) x where estado<>'cancelado' and creado>now()-interval '30 days' group by 1 order by 2 desc limit 5`;
    const bajos = await sql`select id,nombre,existencias,unidad from coco.productos where existencias<=alerta_en order by existencias limit 10`;
    return { ...n, ventas: v, dias, top, bajos, ajustes: await ajustes(), abre: horario(await ajustes()).abre, push: (await vapid()).pub, correo: (await sql`select correo from coco.admin`)[0].correo, correo_activo: !!Deno.env.get("RESEND_API_KEY") };
  },
  pedidos: async (d) => { const q = txt(d.buscar, 60), e = txt(d.estado, 20); return sql`select id,numero,token,nombre,celular,direccion,barrio,indicaciones,notas,items,subtotal,domicilio,total,estado,metodo,pago,referencia,comprobante,nota_admin,entrega::text,creado from coco.pedidos where (${e}='' or (${e}='activos' and estado in('nuevo','preparando','camino')) or estado=${e}) and (${q}='' or nombre ilike ${"%" + q + "%"} or celular like ${"%" + q + "%"} or numero::text=${q}) order by creado desc limit ${d.todos ? 2000 : 150}`; },
  async estado(d) { const e = txt(d.estado, 20); if (!["nuevo", "preparando", "camino", "entregado", "cancelado"].includes(e)) throw new Falla("Estado no válido."); await sql`select coco.cambiar_estado(${uuid(d.id)},${e})`; return { ok: true }; },
  async pago(d) { const p = txt(d.pago, 20); if (!["pendiente", "pagado", "rechazado"].includes(p)) throw new Falla("Pago no válido."); await sql`update coco.pedidos set pago=${p},actualizado=now() where id=${uuid(d.id)}`; return { ok: true }; },
  async entrega(d) { const f = txt(d.fecha, 10); if (f && (!/^20\d\d-\d\d-\d\d$/.test(f) || isNaN(Date.parse(f)) || new Date(f).toISOString().slice(0, 10) !== f)) throw new Falla("La fecha no es válida."); await sql`update coco.pedidos set entrega=${f || null}::date,actualizado=now() where id=${uuid(d.id)}`; return { ok: true }; },
  async nota(d) { await sql`update coco.pedidos set nota_admin=${txt(d.nota, 400)} where id=${uuid(d.id)}`; return { ok: true }; },
  async comprobante(d) { const [i] = await sql`select tipo,encode(datos,'base64') b from coco.imagenes where id=${uuid(d.id)}`; if (!i) throw new Falla("No está la imagen.", 404); return { url: `data:${i.tipo};base64,${i.b.replace(/\n/g, "")}` }; },
  productos: async () => sql`select * from coco.productos order by orden,nombre`,
  async guardar_producto(d) {
    const c = { nombre: txt(d.nombre, 80, 1, "nombre"), descripcion: txt(d.descripcion, 300), precio: ent(d.precio), precio_antes: d.precio_antes ? ent(d.precio_antes) : null, unidad: txt(d.unidad, 30) || "unidad", categoria: txt(d.categoria, 40) || "Coco", color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#19b7a8", alerta_en: ent(d.alerta_en ?? 5, 100000), visible: d.visible !== false, destacado: !!d.destacado, existencias: d.existencias === null || d.existencias === "" || d.existencias === undefined ? null : ent(d.existencias, 1000000), ...("entrega_dias" in d ? { entrega_dias: d.entrega_dias === null || d.entrega_dias === "" ? null : ent(d.entrega_dias, 30) } : {}) };
    const img = d.foto ? { imagen: "id:" + await guardarImagen(d.foto, true) } : {};
    if (d.id) { const id = uuid(d.id); return sql.begin(async (t) => {
        const [v] = await t`select existencias,imagen from coco.productos where id=${id} for update`; if (!v) throw new Falla("Ese producto ya no existe.", 404);
        // Si entró una venta mientras editaba, no se pisa el inventario
        if (d.existencias_antes !== undefined && (v.existencias ?? null) !== (d.existencias_antes ?? null) && c.existencias !== (d.existencias_antes ?? null)) throw new Falla("Las existencias cambiaron por una venta mientras editabas. Ciérralo y vuelve a abrirlo.", 409);
        if (d.existencias_antes !== undefined && c.existencias === (d.existencias_antes ?? null)) c.existencias = v.existencias;
        await t`update coco.productos set ${t({ ...c, ...img } as any)},actualizado=now() where id=${id}`;
        if (c.existencias !== null && c.existencias !== v.existencias) await t`insert into coco.movimientos(producto,cambio,motivo) values(${id},${c.existencias - (v.existencias ?? 0)},'Ajuste manual')`;
        if ((img as any).imagen && v.imagen.startsWith("id:")) await t`delete from coco.imagenes where id=${v.imagen.slice(3)} and publica`; return { id }; }); }
    const [r] = await sql`insert into coco.productos ${sql({ ...c, ...img } as any)} returning id`; await sql`update coco.productos set orden=(select coalesce(max(orden),0)+1 from coco.productos) where id=${r.id}`; return r;
  },
  async existencias(d) { const n = Math.round(Number(d.cambio)); if (!n || Math.abs(n) > 100000) throw new Falla("Cantidad no válida."); const [p] = await sql`select existencias from coco.productos where id=${uuid(d.id)}`; if (!p) throw new Falla("No existe.", 404);
    if (p.existencias === null) { if (n < 0) throw new Falla("Este producto no lleva control de existencias."); await sql`update coco.productos set existencias=0 where id=${d.id}`; } await sql`select coco.mover(${d.id},${n},'Ajuste manual')`; return { ok: true }; },
  async borrar_producto(d) { const [p] = await sql`delete from coco.productos where id=${uuid(d.id)} returning imagen`; if (p?.imagen.startsWith("id:")) await sql`delete from coco.imagenes where id=${p.imagen.slice(3)}`; return { ok: true }; },
  async ordenar(d) { const ids = (d.ids ?? []).slice(0, 500).map(uuid); await sql.begin(async (t) => { for (let i = 0; i < ids.length; i++) await t`update coco.productos set orden=${i + 1} where id=${ids[i]}`; }); return { ok: true }; },
  async subir_precios(d) { const p = Number(d.porcentaje); if (!Number.isFinite(p) || p === 0 || p < -80 || p > 200) throw new Falla("Pon un porcentaje entre -80 y 200."); const r = await sql`update coco.productos set precio=greatest(0,(round(precio*(1+${p}::numeric/100)/100)*100))::int,actualizado=now() returning id`; return { cambiados: r.length }; },
  movimientos: async (d) => sql`select cambio,motivo,creado from coco.movimientos where producto=${uuid(d.id)} order by creado desc limit 40`,
  avisos: async () => sql`select * from coco.avisos order by creado desc limit 100`,
  async guardar_aviso(d) { const t = txt(d.texto, 300, 1, "texto"), k = ["info", "promo", "alerta"].includes(d.tipo) ? d.tipo : "info", a = d.activo !== false, h = d.hasta && !isNaN(Date.parse(d.hasta)) ? new Date(d.hasta) : null; if (d.id) await sql`update coco.avisos set texto=${t},tipo=${k},activo=${a},hasta=${h} where id=${uuid(d.id)}`; else await sql`insert into coco.avisos(texto,tipo,activo,hasta) values(${t},${k},${a},${h})`; return { ok: true }; },
  async borrar_aviso(d) { await sql`delete from coco.avisos where id=${uuid(d.id)}`; return { ok: true }; },
  notificaciones: async () => sql`select n.*,p.numero from coco.notificaciones n left join coco.pedidos p on p.id=n.pedido order by n.id desc limit 100`,
  async leer(d) { if (d.id) await sql`update coco.notificaciones set leida=true where id=${ent(d.id)}`; else await sql`update coco.notificaciones set leida=true where not leida`; return { ok: true }; },
  async guardar_ajustes(d) { const c: any = {}; for (const k in CAMPOS_AJ) if (k in d) c[k] = CAMPOS_AJ[k](d[k]); await sql`update coco.ajustes set datos=datos||${sql.json(c)} where id=1`; return ajustes(); },
  async activar_push(d) { const e = String(d.endpoint ?? ""); let u: URL; try { u = new URL(e); } catch { throw new Falla("Suscripción no válida."); }
    if (u.protocol !== "https:" || !/(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(u.hostname)) throw new Falla("Suscripción no válida.");
    await sql`insert into coco.push(endpoint,claves) values(${e},${sql.json({ p256dh: txt(d.keys?.p256dh, 200, 10, "clave"), auth: txt(d.keys?.auth, 100, 5, "clave") })}) on conflict(endpoint) do update set claves=excluded.claves`; return { ok: true }; },
  probar_aviso: () => avisar("Prueba de tu tienda", "Las notificaciones funcionan."),
  async cambiar_clave(d, h) { await limite("cambiar", 8, 15); const [a] = await sql`select clave from coco.admin`; if (!await revisarClave(String(d.actual ?? "").slice(0, 200), a.clave)) throw new Falla("La contraseña actual no es correcta."); const c = String(d.nueva ?? ""); if (c.length < 10 || c.length > 200) throw new Falla("La nueva debe tener al menos 10 caracteres."); await sql`update coco.admin set clave=${await crearClave(c)}`; await sql`delete from coco.sesiones where token<>${h}`; return { ok: true }; },
  async salir(_d, h) { await sql`delete from coco.sesiones where token=${h}`; return { ok: true }; },
};
Deno.serve(async (req) => {
  const o = req.headers.get("origin") ?? ""; const cab: Record<string, string> = { "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : SITIO, "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Max-Age": "86400", Vary: "Origin", "X-Content-Type-Options": "nosniff" };
  if (req.method === "OPTIONS") return new Response(null, { headers: cab });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cab, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  const ruta = new URL(req.url).pathname.replace(/^.*?\/coco\/?/, "").replace(/\/$/, "");
  try {
    if (req.method === "GET" && ruta.startsWith("img/")) { const [i] = await sql`select tipo,datos from coco.imagenes where id=${uuid(ruta.slice(4))} and publica`; if (!i) throw new Falla("No está.", 404); return new Response(i.datos, { headers: { ...cab, "Content-Type": i.tipo, "Cache-Control": "public,max-age=31536000,immutable" } }); }
    if (req.method !== "POST") throw new Falla("No permitido.", 405);
    if (Number(req.headers.get("content-length") ?? 0) > 2_000_000) throw new Falla("Demasiado grande.", 413);
    const d = await req.json().catch(() => ({})) ?? {}; const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
    if (ruta.startsWith("panel/")) { const n = ruta.slice(6); const h = await sesion(req); if (!Object.hasOwn(privadas, n)) throw new Falla("No existe.", 404); return json(await privadas[n](d, h, req)); }
    if (!Object.hasOwn(publicas, ruta)) throw new Falla("No existe.", 404); return json(await publicas[ruta](d, ip, req));
  } catch (e: any) {
    if (e instanceof Falla) return json({ error: e.message }, e.s); if (e?.code === "P0001") return json({ error: e.message }, 409);
    console.error(e); return json({ error: "Algo falló. Intenta de nuevo." }, 500);
  }
});
// Copia publicada 4
