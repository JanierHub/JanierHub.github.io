import sys
from playwright.sync_api import sync_playwright
B='http://localhost:8123'; import os; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); errs=[]
    def pg(w,h,m=True):
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,device_scale_factor=1,locale='es-CO',timezone_id='America/Bogota'); q=c.new_page(); q.on('pageerror',lambda e:errs.append(str(e))); q.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); return q
    a=pg(390,844); a.goto(B+'/coco/panel/#activar='+sys.argv[1]); a.fill('[name=correo]','admin@ejemplo.com'); a.fill('[name=clave]','prueba-local-1234'); a.fill('[name=otra]','prueba-local-1234'); a.click('text=Guardar y entrar'); a.wait_for_selector('.hoy')
    s=pg(390,844); s.goto(B+'/coco/'); s.wait_for_selector('.pro'); s.wait_for_timeout(700); s.screenshot(path=O+'s1.png'); s.click('#bMusica'); s.wait_for_timeout(500); print('musica',s.evaluate("!document.getElementById('musica').paused"))
    s.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('productos').scrollIntoView()"); s.wait_for_timeout(900); s.click('.pro >> nth=0 >> .mas'); s.click('.pro >> nth=0 >> [data-mas]'); s.click('.pro >> nth=1 >> .mas'); s.wait_for_timeout(500); s.screenshot(path=O+'s2.png')
    s.click('[data-ver] >> nth=2'); s.wait_for_timeout(500); s.click('#hoja .mas'); s.screenshot(path=O+'s3.png'); s.click('.cerrar'); s.click('#bFlot'); s.wait_for_timeout(400); s.screenshot(path=O+'s4.png'); s.click('#aDatos')
    s.click('#enviar'); print('err:',s.inner_text('#eDatos')); s.fill('[name=nombre]','Ana Prueba'); s.fill('[name=celular]','300 123 4567'); s.fill('[name=direccion]','Calle 1 # 2-3'); s.check('[name=acepta]'); s.wait_for_timeout(200); s.screenshot(path=O+'s5.png'); s.click('#enviar'); s.wait_for_selector('.nequi'); s.wait_for_timeout(400); s.screenshot(path=O+'s6.png')
    s.fill('[name=referencia]','M9988776'); s.set_input_files('[name=captura]',O+'s1.png'); s.click('#bPago'); s.wait_for_selector('.p-por_verificar'); 
    a.wait_for_timeout(13000); print('aviso panel:',a.inner_text('#nC')); a.screenshot(path=O+'a1.png',full_page=True)
    a.click('nav [data-ir=pedidos]'); a.wait_for_selector('.ped'); a.wait_for_timeout(2800); a.screenshot(path=O+'a2.png'); a.click('[data-comp]'); a.wait_for_selector('#hoja img'); a.click('[data-x]'); a.click('text=Sí llegó'); a.wait_for_selector('.p-pagado'); a.click('text=Aceptar y preparar'); a.wait_for_selector('.e-preparando')
    s.wait_for_selector('.p-pagado',timeout=20000); s.screenshot(path=O+'s7.png')
    a.click('nav [data-ir=inventario]'); a.wait_for_selector('.pr'); a.click('text=Nuevo producto'); a.fill('[name=nombre]','Dulce <b>x</b>'); a.fill('[name=precio]','6.500'); a.fill('[name=existencias]','3'); a.set_input_files('[name=foto]',O+'s3.png'); a.wait_for_timeout(300); a.screenshot(path=O+'a4.png'); a.click('#fProd button.v'); a.wait_for_selector('text=Dulce <b>x</b>'); a.wait_for_timeout(2900); a.click('[data-ex="1"]'); a.wait_for_timeout(400); a.screenshot(path=O+'a3.png')
    a.click('nav [data-ir=avisos]'); a.click('[data-aviso=""]'); a.fill('[name=texto]','Este viernes, 3 cocadas por el precio de 2'); a.select_option('[name=tipo]','promo'); a.click('#fAviso button.v'); a.wait_for_selector('article'); a.click('nav [data-ir=ajustes]'); a.wait_for_selector('#fAj'); a.fill('[name=domicilio]','5000'); a.click('text=Guardar cambios'); a.wait_for_timeout(500); a.screenshot(path=O+'a5.png',full_page=True)
    a.click('nav [data-ir=inicio]'); a.wait_for_selector('#rapido'); a.click('#rapido [name=mantenimiento]'); a.wait_for_timeout(500); s2=pg(390,844); s2.goto(B+'/coco/'); s2.wait_for_selector('.cierre'); s2.screenshot(path=O+'s8.png'); a.click('#rapido [name=mantenimiento]'); a.wait_for_timeout(500)
    d=pg(1366,820,False); d.goto(B+'/coco/'); d.wait_for_selector('.pro'); d.wait_for_timeout(800); d.screenshot(path=O+'d1.png'); d.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('avisos').scrollIntoView()"); d.wait_for_timeout(900); d.screenshot(path=O+'d2.png')
    d.goto(B+'/coco/panel/'); d.fill('[name=correo]','admin@ejemplo.com'); d.fill('[name=clave]','prueba-local-1234'); d.click('text=Entrar'); d.wait_for_selector('.hoy'); d.wait_for_timeout(400); d.screenshot(path=O+'d3.png')
    for n,q in (('tienda',s2),('panel',a)): 
        q.set_viewport_size({'width':320,'height':640}); q.reload(); q.wait_for_timeout(1200); print(n,'desborde',q.evaluate("document.documentElement.scrollWidth-innerWidth"))
    print('errores',errs); b.close()
