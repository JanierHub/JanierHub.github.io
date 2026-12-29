# Por preparar, comanda, mensajes de WhatsApp y pedido en curso en la portada. Correr después de up.sh, con la base recién creada.
import os
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
B='http://localhost:8123'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),''); K='ab'*24
def ok(c,m): print('OK ' if c else 'MAL',m); assert c,m
def espera(q,js):
    # wait_for_function no sirve: la política de seguridad de la página no deja evaluar texto
    for _ in range(60):
        if q.evaluate(js): return
        q.wait_for_timeout(100)
    raise AssertionError('no pasó: '+js)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); er=[]
    def pg(w,h,m=True):
        q=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,locale='es-CO',timezone_id='America/Bogota',service_workers='block').new_page(); q.on('pageerror',lambda e:er.append(str(e))); q.on('console',lambda m:er.append(m.text) if m.type=='error' else None); q.add_init_script("window.print=()=>{window.imp=(window.imp||0)+1}"); return q
    def pide(q,cants,metodo,nombre,notas=''):
        q.goto(B+'/coco/'); q.wait_for_selector('.pro')
        for i,n in cants.items(): q.click(f'.pro >> nth={i} >> .mas'); q.fill(f'.pro >> nth={i} >> .num',str(n)); q.keyboard.press('Enter'); q.wait_for_timeout(350)
        q.click('#bFlot'); q.click('#aDatos'); q.fill('[name=nombre]',nombre); q.fill('[name=celular]','3001234567'); q.fill('[name=direccion]','Calle 1 # 2-3'); q.fill('[name=barrio]','Centro'); q.fill('[name=notas]',notas); q.check(f'[value={metodo}]'); q.check('[name=acepta]'); q.click('#enviar'); q.wait_for_selector('#bRecibo')
    s=pg(390,844); pide(s,{0:3,1:10},'nequi','Ana Prueba'); s2=pg(390,844); pide(s2,{0:5,3:2},'efectivo','Restaurante <b>Prueba</b>','Bien rallado, en dos bolsas'); s3=pg(390,844); pide(s3,{1:6},'efectivo','Luis Prueba')
    def portada(q,f,w=390):
        q.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('curso').scrollIntoView({block:'center'})"); q.wait_for_timeout(500); q.screenshot(path=O+f)
    s.click('.cerrar'); s.wait_for_selector('.cur'); ok('Recibimos' in s.inner_text('.cur') and 'Pagar ahora' in s.inner_text('.cur') and s.is_hidden('#repite'),'pedido en curso con pago pendiente'); portada(s,'c1.png'); s.click('.cur .btn'); s.wait_for_selector('.nequi'); s.click('.cerrar')
    a=pg(390,844); a.goto(B+'/coco-panel/#activar='+K); a.fill('[name=correo]','admin@ejemplo.com'); a.fill('[name=clave]','prueba-local-1234'); a.fill('[name=otra]','prueba-local-1234'); a.click('text=Guardar y entrar'); a.wait_for_selector('.hoy')
    a.click('nav [data-ir=pedidos]'); a.wait_for_selector('.ped'); hs=[unquote(x.get_attribute('href')) for x in a.locator('a:text-is("WhatsApp")').all()]; ok(any('Falta el pago de $44.000' in h and '#pedido=' in h for h in hs) and any('en efectivo al recibir' in h for h in hs),'mensajes de WhatsApp'); ok('Calle 1 # 2-3, Centro' in unquote(a.locator('a:text-is("Mapa")').first.get_attribute('href')),'mapa')
    st=a.context.storage_state()
    for ua,ini in(('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36','geo:0,0?q=Calle 1 # 2-3, Centro'),('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1','https://maps.apple.com/?q=Calle 1 # 2-3, Centro'),('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36','https://www.google.com/maps/search/?api=1&query=Calle 1 # 2-3, Centro')):
        q=b.new_context(user_agent=ua,storage_state=st,service_workers='block').new_page(); q.goto(B+'/coco-panel/'); q.wait_for_selector('.hoy'); q.click('nav [data-ir=pedidos]'); q.wait_for_selector('.ped'); h=q.locator('a:text-is("Mapa")').first.get_attribute('href'); ok(unquote(h)==ini and '%23' in h,'mapa '+ini[:22]); q.context.close()
    a.wait_for_timeout(300); a.screenshot(path=O+'p0.png'); a.click('text=Por preparar'); a.wait_for_selector('[data-junto]'); f=lambda i:a.locator('[data-junto]').nth(i)
    ok([f(i).locator('.ca').inner_text() for i in range(3)]==['2','16','8'],'totales de los tres pedidos'); a.wait_for_timeout(3000); a.screenshot(path=O+'p1.png',full_page=True)
    f(2).click(); ok(f(2).get_attribute('aria-pressed')=='true' and a.locator('[data-lin][aria-pressed=true]').count()==2,'marcar todo el producto'); a.click('[data-lin][aria-pressed=false] >> nth=0'); ok('Completo' in a.inner_text('.lista'),'pedido completo'); ok(f(1).locator('.ca').inner_text()=='6' and 'de 16' in f(1).inner_text(),'faltan 6 de 16')
    a.screenshot(path=O+'p2.png',full_page=True); a.reload(); a.wait_for_selector('.hoy'); a.click('nav [data-ir=pedidos]'); a.click('text=Por preparar'); a.wait_for_selector('[data-junto]'); ok(f(1).locator('.ca').inner_text()=='6','las marcas se conservan')
    a.click('#bImpTodo'); ok(a.evaluate('imp')==1 and a.locator('#impreso section').count()==4,'imprimir todo'); ok('<b>Prueba' in a.evaluate("document.querySelector('#impreso').textContent"),'nombre escapado'); a.pdf(path=O+'comanda.pdf',width='80mm',height='200mm'); a.pdf(path=O+'comanda-carta.pdf',format='Letter')
    a.click('text=Aceptar y preparar >> nth=0'); a.wait_for_selector('text=Enviar'); a.click('text="Enviar" >> nth=0'); espera(a,"document.querySelectorAll('.lista .ped').length==2"); ok(f(1).locator('.ca').inner_text()=='6','el enviado sale de la lista')
    s.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); s.wait_for_selector('text=va en camino'); portada(s,'c2.png')
    a.click('text=Volver a Pedidos'); a.wait_for_selector('#lp .ped'); ok(any('va en camino' in unquote(x.get_attribute('href')) for x in a.locator('a:text-is("WhatsApp")').all()),'mensaje en camino')
    def estado(n,e): a.fill('#busca',n); espera(a,"document.querySelectorAll('#lp .ped').length==1"); a.click('[data-masp]'); a.wait_for_selector('#selEst'); a.select_option('#selEst',e); espera(a,"!document.getElementById('hoja').open")
    estado('Ana','entregado'); estado('Luis','cancelado')
    for q in(s,s3): q.evaluate("document.getElementById('hoja').close();document.dispatchEvent(new Event('visibilitychange'))")
    s.wait_for_selector('#curso',state='hidden'); s.wait_for_selector('.rep'); ok(True,'entregado: vuelve a ofrecer pedir lo mismo'); s3.wait_for_selector('text=fue cancelado'); portada(s3,'c3.png'); s3.click('.cur .btn'); s3.wait_for_selector('.err'); s3.wait_for_timeout(300); s3.click('.cerrar'); s3.wait_for_selector('#curso',state='hidden'); ok(True,'cancelado: se quita después de verlo')
    s2.click('.cerrar'); s2.wait_for_selector('.cur')
    for w in(320,1366):
        s2.set_viewport_size({'width':w,'height':820}); portada(s2,f'c4-{w}.png'); ok(s2.evaluate('document.documentElement.scrollWidth-innerWidth')<=0,f'tienda {w}')
        a.click('nav [data-ir=pedidos]'); a.set_viewport_size({'width':w,'height':820}); a.click('text=Por preparar'); a.wait_for_selector('[data-junto]'); a.wait_for_timeout(300); a.screenshot(path=O+f'p3-{w}.png',full_page=True); ok(a.evaluate('document.documentElement.scrollWidth-innerWidth')<=0,f'panel {w}')
    ok(not er,'sin errores '+str(er)); b.close()
