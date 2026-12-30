create schema if not exists coco;
revoke all on schema coco from public;
create table coco.ajustes(id int primary key default 1 check(id=1), datos jsonb not null default '{}');
create table coco.productos(
  id uuid primary key default gen_random_uuid(), nombre text not null check(length(nombre) between 1 and 80), descripcion text not null default '',
  precio int not null check(precio between 0 and 100000000), precio_antes int check(precio_antes is null or precio_antes>0), unidad text not null default 'unidad', categoria text not null default 'Coco',
  imagen text not null default '', color text not null default '#19b7a8', existencias int check(existencias is null or existencias>=0), alerta_en int not null default 5,
  visible boolean not null default true, destacado boolean not null default false, orden int not null default 0, creado timestamptz not null default now(), actualizado timestamptz not null default now());
create table coco.movimientos(id bigserial primary key, producto uuid references coco.productos on delete cascade, cambio int not null, motivo text not null, creado timestamptz not null default now());
create index on coco.movimientos(producto, creado desc);
create table coco.pedidos(
  id uuid primary key default gen_random_uuid(), numero bigint generated always as identity (start with 1001), token text not null unique,
  nombre text not null, celular text not null, direccion text not null, barrio text not null default '', indicaciones text not null default '', notas text not null default '',
  items jsonb not null, subtotal int not null, domicilio int not null default 0, total int not null,
  estado text not null default 'nuevo' check(estado in('nuevo','preparando','camino','entregado','cancelado')),
  metodo text not null check(metodo in('nequi','efectivo')), pago text not null default 'pendiente' check(pago in('pendiente','por_verificar','pagado','rechazado')),
  referencia text not null default '', comprobante uuid, nota_admin text not null default '', creado timestamptz not null default now(), actualizado timestamptz not null default now());
create index on coco.pedidos(creado desc); create index on coco.pedidos(estado);
create table coco.avisos(id uuid primary key default gen_random_uuid(), texto text not null check(length(texto) between 1 and 300), tipo text not null default 'info' check(tipo in('info','promo','alerta')), activo boolean not null default true, hasta timestamptz, creado timestamptz not null default now());
create table coco.notificaciones(id bigserial primary key, tipo text not null, titulo text not null, detalle text not null default '', pedido uuid references coco.pedidos on delete cascade, leida boolean not null default false, creado timestamptz not null default now());
create table coco.imagenes(id uuid primary key default gen_random_uuid(), tipo text not null, publica boolean not null, datos bytea not null, creado timestamptz not null default now());
create table coco.admin(id int primary key default 1 check(id=1), correo text not null, clave text, activacion text, activacion_vence timestamptz);
create table coco.sesiones(token text primary key, vence timestamptz not null, creado timestamptz not null default now());
create table coco.push(endpoint text primary key, claves jsonb not null, creado timestamptz not null default now());
create table coco.secretos(nombre text primary key, valor text not null);
create table coco.limites(clave text not null, creado timestamptz not null default now());
create index on coco.limites(clave, creado);
do $$ declare t text; begin for t in select tablename from pg_tables where schemaname='coco' loop execute format('alter table coco.%I enable row level security',t); end loop; end $$;

create function coco.mover(p uuid, c int, m text) returns void language plpgsql set search_path='' as $$
declare r coco.productos; begin
  update coco.productos set existencias=greatest(0,existencias+c), actualizado=now() where id=p and existencias is not null returning * into r;
  if found then
    insert into coco.movimientos(producto,cambio,motivo) values(p,c,m);
    if c<0 and r.existencias<=r.alerta_en and r.existencias-c>r.alerta_en then
      insert into coco.notificaciones(tipo,titulo,detalle) values('inventario','Se está acabando: '||r.nombre,'Quedan '||r.existencias||' ('||r.unidad||').'); end if;
    if c<0 and r.existencias=0 then insert into coco.notificaciones(tipo,titulo,detalle) values('inventario','Se agotó: '||r.nombre,'Ya no se puede pedir hasta que sumes existencias.'); end if;
  end if; end $$;

create function coco.crear_pedido(d jsonb) returns jsonb language plpgsql set search_path='' as $$
declare a jsonb; it record; p coco.productos; li jsonb:='[]'; st bigint:=0; dom int; o coco.pedidos; mt text:=d->>'metodo'; begin
  select datos into a from coco.ajustes where id=1;
  if coalesce((a->>'mantenimiento')::boolean,false) then raise exception 'La tienda está en mantenimiento.' using errcode='P0001'; end if;
  if not coalesce((a->>'abierta')::boolean,true) then raise exception 'La tienda está cerrada en este momento.' using errcode='P0001'; end if;
  if not coalesce((a->>('acepta_'||mt))::boolean,false) then raise exception 'Ese medio de pago no está disponible.' using errcode='P0001'; end if;
  for it in select (x->>'id')::uuid id, sum((x->>'cantidad')::int)::int n from jsonb_array_elements(d->'items') x group by 1 order by 1 loop
    if it.n<1 or it.n>500 then raise exception 'Revisa las cantidades.' using errcode='P0001'; end if;
    select * into p from coco.productos where id=it.id and visible for update;
    if not found then raise exception 'Un producto ya no está disponible. Actualiza la página.' using errcode='P0001'; end if;
    if p.existencias is not null and p.existencias<it.n then raise exception 'De % solo quedan %.',p.nombre,p.existencias using errcode='P0001'; end if;
    li:=li||jsonb_build_object('id',p.id,'nombre',p.nombre,'unidad',p.unidad,'precio',p.precio,'cantidad',it.n); st:=st+p.precio::bigint*it.n;
  end loop;
  if jsonb_array_length(li)=0 then raise exception 'El carrito está vacío.' using errcode='P0001'; end if;
  if st>100000000 then raise exception 'El pedido es demasiado grande. Escríbenos directamente.' using errcode='P0001'; end if;
  if st<coalesce((a->>'minimo')::int,0) then raise exception 'El pedido mínimo es de $%.',a->>'minimo' using errcode='P0001'; end if;
  dom:=coalesce((a->>'domicilio')::int,0);
  if coalesce((a->>'gratis_desde')::int,0)>0 and st>=(a->>'gratis_desde')::int then dom:=0; end if;
  insert into coco.pedidos(token,nombre,celular,direccion,barrio,indicaciones,notas,items,subtotal,domicilio,total,metodo,pago,referencia,comprobante)
  values(d->>'token',d->>'nombre',d->>'celular',d->>'direccion',coalesce(d->>'barrio',''),coalesce(d->>'indicaciones',''),coalesce(d->>'notas',''),li,st,dom,st+dom,mt,
    case when mt='nequi' and (coalesce(d->>'referencia','')<>'' or d->>'comprobante' is not null) then 'por_verificar' else 'pendiente' end,coalesce(d->>'referencia',''),(d->>'comprobante')::uuid) returning * into o;
  for it in select (x->>'id')::uuid id,(x->>'cantidad')::int n from jsonb_array_elements(li) x loop perform coco.mover(it.id,-it.n,'Pedido #'||o.numero); end loop;
  insert into coco.notificaciones(tipo,titulo,detalle,pedido) values('pedido','Pedido nuevo #'||o.numero,(select string_agg((x->>'cantidad')||' × '||(x->>'nombre'),', ') from jsonb_array_elements(li) x)||'. Paga con '||case mt when 'nequi' then 'Nequi' else 'efectivo' end||'.',o.id);
  return jsonb_build_object('numero',o.numero,'token',o.token,'total',o.total,'id',o.id); end $$;

create function coco.cambiar_estado(i uuid, e text) returns void language plpgsql set search_path='' as $$
declare o coco.pedidos; x jsonb; begin
  select * into o from coco.pedidos where id=i for update; if not found then raise exception 'No existe ese pedido.' using errcode='P0001'; end if;
  if o.estado=e then return; end if;
  if e='cancelado' then for x in select * from jsonb_array_elements(o.items) loop perform coco.mover((x->>'id')::uuid,(x->>'cantidad')::int,'Cancelado #'||o.numero); end loop;
  elsif o.estado='cancelado' then for x in select * from jsonb_array_elements(o.items) loop
    if exists(select 1 from coco.productos where id=(x->>'id')::uuid and existencias<(x->>'cantidad')::int) then raise exception 'No hay existencias para reactivarlo.' using errcode='P0001'; end if;
    perform coco.mover((x->>'id')::uuid,-(x->>'cantidad')::int,'Reactivado #'||o.numero); end loop; end if;
  update coco.pedidos set estado=e, actualizado=now(), pago=case when e='entregado' and metodo='efectivo' then 'pagado' else pago end where id=i; end $$;
revoke all on all functions in schema coco from public;
-- Cuándo llega: días por producto y fecha por pedido (la fecha se calcula sola al crear el pedido)
alter table coco.productos add column entrega_dias smallint check(entrega_dias between 0 and 30);
alter table coco.pedidos add column entrega date;
create function coco.poner_entrega() returns trigger language plpgsql set search_path='' as $$
begin
  if new.entrega is null then
    select (now() at time zone 'America/Bogota')::date + max(p.entrega_dias)::int into new.entrega from jsonb_array_elements(new.items) x join coco.productos p on p.id=(x->>'id')::uuid;
  end if; return new; end $$;
create trigger poner_entrega before insert on coco.pedidos for each row execute function coco.poner_entrega();
revoke all on function coco.poner_entrega() from public;

insert into coco.ajustes(datos) values('{"nombre":"Coco","frase":"Coco rallado, cocadas, coco melado y agua de coco","abierta":true,"mantenimiento":false,"mensaje_mantenimiento":"Estamos haciendo mejoras. Volvemos pronto.","acepta_nequi":true,"nequi":"3028359211","nequi_titular":"","acepta_efectivo":true,"domicilio":0,"gratis_desde":0,"minimo":0,"whatsapp":"","horario":"","zona":"","musica":true}');
insert into coco.admin(correo) values('admin@ejemplo.com');
insert into coco.productos(nombre,descripcion,precio,unidad,categoria,imagen,color,destacado,orden) values
('Coco rallado','Fresco, ideal para restaurantes y cocina',8000,'libra','Para cocinar','img/coco_rallado.webp','#19b7a8',true,1),
('Cocadas','Cocadas caseras',2000,'unidad','Dulces','img/cocadas.webp','#ff7f6b',false,2),
('Coco melado','Coco en melao de panela',3000,'porción','Dulces','img/coco_melado.webp','#ffd9a0',false,3),
('Agua de coco','Natural y bien fría',4000,'vaso','Bebidas','img/agua.webp','#8fdc5a',false,4),
('Coco entero','Coco fresco listo para abrir',5000,'unidad','Para cocinar','img/coco_entero.webp','#ffc42e',false,5);
