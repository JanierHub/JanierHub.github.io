# Cuándo llega: se elige en el producto o paquete, el cliente lo ve y se puede cambiar en un pedido. Correr después de up.sh.
import os,datetime as D
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
B='http://localhost:8123'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),''); co=lambda n:(D.datetime.now(D.timezone.utc)-D.timedelta(hours=5)+D.timedelta(days=n)).date()
SEM='lunes martes miércoles jueves viernes sábado domingo'.split()
def ok(c,m): print('OK ' if c else 'MAL',m); assert c,m
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); er=[]
    def pg(w=390):
        # Zona horaria distinta a propósito: la fecha debe ser la de Colombia
        q=b.new_context(viewport={'width':w,'height':844},is_mobile=w<800,has_touch=w<800,locale='es-CO',timezone_id='Asia/Tokyo',service_workers='block').new_page(); q.on('pageerror',lambda e:er.append(str(e))); q.on('console',lambda m:er.append(m.text) if m.type=='error' and '409' not in m.text else None); return q
    a=pg(); a.goto(B+'/coco/panel/#activar='+'ab'*24); a.fill('[name=correo]','admin@ejemplo.com'); a.fill('[name=clave]','prueba-local-1234'); a.fill('[name=otra]','prueba-local-1234'); a.click('text=Guardar y entrar'); a.wait_for_selector('.hoy')
    a.click('nav [data-ir=inventario]'); a.click('#bPaq'); a.fill('.cp >> nth=1','20'); a.fill('#fPaq [name=precio]','36000'); ok(a.input_value('#fPaq [name=entrega_dias]')=='1','paquete: al día siguiente'); a.locator('#fPaq [name=entrega_dias]').scroll_into_view_if_needed(); a.wait_for_timeout(300); a.screenshot(path=O+'e1.png'); a.click('text=Publicar paquete'); a.wait_for_selector('.pr >> text=Llega al día siguiente')
    a.click('.pr >> nth=0 >> text=Editar'); a.select_option('#fProd [name=entrega_dias]','3'); a.click('#fProd button.v'); a.wait_for_selector('.pr >> text=Llega tres días después')
    s=pg(); s.goto(B+'/coco/'); s.wait_for_selector('.pro'); ok(s.locator('.pro .cuando').count()==2,'solo en los que tienen fecha'); q=s.locator('.pro',has_text='Paquete: 20 Cocadas'); ok('Llega mañana' in q.inner_text(),'tarjeta'); q.scroll_into_view_if_needed(); s.wait_for_timeout(900); s.screenshot(path=O+'e2.png')
    q.locator('.ver').click(); m=SEM[co(1).weekday()]; ok('Si lo pides hoy, llega mañana, '+m in s.inner_text('#hoja'),'detalle'); s.wait_for_timeout(300); s.screenshot(path=O+'e3.png'); s.click('#hoja .mas'); s.click('.cerrar'); s.click('#bFlot'); ok('Llega mañana, '+m in s.inner_text('#cCuenta'),'carrito'); s.wait_for_timeout(300); s.screenshot(path=O+'e4.png')
    s.click('#aDatos'); s.fill('[name=nombre]','Ana Prueba'); s.fill('[name=celular]','3001234567'); s.fill('[name=direccion]','Calle 1 # 2-3'); s.check('[value=efectivo]'); s.check('[name=acepta]'); s.click('#enviar'); s.wait_for_selector('#bRecibo'); ok('Llega mañana, '+m in s.inner_text('#hoja .cuando'),'en su pedido'); s.wait_for_timeout(400); s.screenshot(path=O+'e5.png')
    s.evaluate("()=>{navigator.canShare=()=>false}")
    with s.expect_download() as d: s.click('#bRecibo')
    d.value.save_as(O+'e-recibo.png')
    a.click('nav [data-ir=pedidos]'); a.wait_for_selector('.ped .ent'); ok('mañana' in a.inner_text('.ped .ent'),'pedido en el panel'); ok('Llega mañana.' in unquote(a.locator('a:text-is("WhatsApp")').get_attribute('href')),'mensaje de WhatsApp'); a.click('text=Por preparar'); a.wait_for_selector('.lista .ent'); a.click('text=Volver a Pedidos'); a.click('[data-masp]'); a.wait_for_timeout(300); a.screenshot(path=O+'e6.png'); ok(a.input_value('#fEnt select')=='1' and a.locator('#hoja [type=date]').count()==0,'en el panel se elige por días'); a.select_option('#fEnt select','2'); a.click('text=Guardar entrega'); a.wait_for_selector('.ent >> text=en 2 días'); a.wait_for_timeout(400); a.screenshot(path=O+'e7.png')
    s.wait_for_selector('#hoja .cuando >> text=Llega el '+SEM[co(2).weekday()],timeout=20000); ok(True,'el cliente ve la fecha nueva sin recargar'); s.click('.cerrar'); s.wait_for_selector('.cur .cuando')
    a.click('[data-masp]'); a.select_option('#fEnt select','0'); a.click('text=Guardar entrega'); a.wait_for_selector('.ent >> text=hoy'); s.click('.cur .btn'); s.wait_for_selector('[data-cancela]'); ok('10 horas' not in s.inner_text('#hoja'),'no se anuncia el límite'); s.click('[data-cancela]'); s.wait_for_timeout(300); s.click('[data-sicancela]'); s.wait_for_selector('#eCancela:not(:empty)'); ok('faltan menos de 10 horas' in s.inner_text('#eCancela'),'cerca de la entrega sale el error'); s.wait_for_timeout(500); s.screenshot(path=O+'e9.png'); s.click('[data-conserva]')
    a.click('[data-masp]'); a.select_option('#fEnt select','3'); a.click('text=Guardar entrega'); a.wait_for_selector('.ent >> text=en 3 días'); s.click('[data-cancela]'); s.click('[data-sicancela]'); s.wait_for_selector('text=Este pedido fue cancelado'); ok(s.locator('[data-cancela]').count()==0,'con tiempo sí se cancela'); s.wait_for_timeout(300); s.screenshot(path=O+'e10.png'); s.click('.cerrar')
    a.click('nav [data-ir=ajustes]'); a.wait_for_selector('#fAj'); a.locator('[name=cancela_horas]').scroll_into_view_if_needed(); ok(a.input_value('[name=cancela_horas]')=='10','10 horas de fábrica'); a.screenshot(path=O+'e11.png'); a.click('text=Guardar cambios'); a.wait_for_selector('#brindis.si >> text=Cambios guardados')
    for w in(320,1366):
        for q,u in((s,'/coco/'),(a,'/coco/panel/')): q.set_viewport_size({'width':w,'height':820})
        s.reload(); s.wait_for_selector('.pro'); s.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('productos').scrollIntoView()"); s.wait_for_timeout(900); s.screenshot(path=O+f'e8-{w}.png'); ok(all(q.evaluate('document.documentElement.scrollWidth<=innerWidth') for q in(s,a)),f'sin desborde {w}')
    ok(not er,'sin errores '+str(er)); b.close()
