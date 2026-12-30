# Armar un paquete en el panel y pedirlo en la tienda. Correr después de up.sh.
import os
from playwright.sync_api import sync_playwright
B='http://localhost:8123'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')
def ok(c,m): print('OK ' if c else 'MAL',m); assert c,m
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); er=[]
    def pg(w=390):
        q=b.new_context(viewport={'width':w,'height':844},is_mobile=w<800,has_touch=w<800,locale='es-CO',service_workers='block').new_page(); q.on('pageerror',lambda e:er.append(str(e))); q.on('console',lambda m:er.append(m.text) if m.type=='error' else None); return q
    a=pg(); a.goto(B+'/coco/panel/#activar='+'ab'*24); a.fill('[name=correo]','admin@ejemplo.com'); a.fill('[name=clave]','prueba-local-1234'); a.fill('[name=otra]','prueba-local-1234'); a.click('text=Guardar y entrar'); a.wait_for_selector('.hoy')
    def arma(c,precio,ex=''):
        a.click('nav [data-ir=inventario]'); a.click('#bPaq')
        for i,n in c.items(): a.fill(f'.cp >> nth={i}',str(n))
        a.fill('#fPaq [name=precio]',precio); a.fill('#fPaq [name=existencias]',ex)
    arma({1:1},'20.000'); a.click('text=Publicar paquete'); ok('al menos 2' in a.inner_text('#fPaq .err'),'pide dos o más'); a.fill('.cp >> nth=1','5'); ok('más caro' in a.inner_text('#paqC'),'avisa si sale más caro')
    a.fill('#fPaq [name=precio]','8.500'); ok('ahorra $1.500' in a.inner_text('#paqC') and a.input_value('#fPaq [name=nombre]')=='Paquete: 5 Cocadas','cuenta y nombre'); a.wait_for_timeout(300); a.screenshot(path=O+'q1.png'); a.click('text=Publicar paquete'); a.wait_for_selector('.pr >> text=Paquete: 5 Cocadas')
    arma({0:2,1:4,3:2},'28000','3'); a.click('text=Publicar paquete'); a.wait_for_selector('.pr >> text=Paquete: 2 Coco rallado'); a.set_viewport_size({'width':320,'height':700}); a.click('#bPaq'); ok(a.locator('.cp').count()==5,'los paquetes no se meten en otros'); ok(a.evaluate('document.documentElement.scrollWidth<=innerWidth&&hoja.scrollWidth<=hoja.clientWidth'),'sin desborde')
    for w in(390,1366):
        s=pg(w); s.goto(B+'/coco/'); s.wait_for_selector('.pro'); s.click('text="Paquetes"'); ok(s.locator('.pro').count()==2,'se ven en la tienda'); s.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('productos').scrollIntoView()"); s.wait_for_timeout(900); s.screenshot(path=O+f'q2-{w}.png')
    ok('$8.500' in s.inner_text('.pro >> nth=0') and '$10.000' in s.inner_text('.pro >> nth=0'),'precio y por separado'); s.click('.pro .mas >> nth=0'); s.click('#bFlot'); s.click('#aDatos'); s.fill('[name=nombre]','Ana Prueba'); s.fill('[name=celular]','3001234567'); s.fill('[name=direccion]','Calle 1 # 2-3'); s.check('[value=efectivo]'); s.check('[name=acepta]'); s.click('#enviar'); s.wait_for_selector('#bRecibo'); ok('8.500' in s.inner_text('.cuenta .t'),'se puede pedir')
    ok(not er,'sin errores '+str(er)); b.close()
