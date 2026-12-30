# Cantidad escrita, pedir lo mismo, recibo y ventas por mes. Correr después de up.sh, con la base recién creada.
import json,os
from playwright.sync_api import sync_playwright
B='http://localhost:8123'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),''); K='ab'*24
def ok(c,m): print('OK ' if c else 'MAL',m); assert c,m
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); er=[]
    def pg(w,h,m=True):
        q=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,locale='es-CO',timezone_id='America/Bogota',accept_downloads=True,service_workers='block').new_page(); q.on('pageerror',lambda e:er.append(str(e))); q.on('console',lambda m:er.append(m.text) if m.type=='error' else None); return q
    s=pg(390,844); s.goto(B+'/coco/'); s.wait_for_selector('.pro'); s.evaluate("document.documentElement.style.scrollBehavior='auto'"); ok(s.is_hidden('#repite'),'cliente nuevo no ve repetir')
    s.click('.pro >> nth=0 >> .mas'); s.fill('.pro >> nth=0 >> .num','25'); ok('200.000' in s.inner_text('#fT'),'total mientras escribe'); s.click('.pro >> nth=1 >> .mas'); s.wait_for_timeout(400); ok(s.input_value('.pro >> nth=0 >> .num')=='25','queda 25')
    s.fill('.pro >> nth=0 >> .num',''); s.keyboard.press('Enter'); s.wait_for_timeout(400); ok(s.input_value('.pro >> nth=0 >> .num')=='25','vacio recupera')
    s.fill('.pro >> nth=0 >> .num','999'); s.keyboard.press('Enter'); s.wait_for_timeout(400); ok(s.input_value('.pro >> nth=0 >> .num')=='500','tope')
    s.click('#bFlot'); s.fill('#hoja .num >> nth=0','30'); ok('242.000' in s.inner_text('#cCuenta .t'),'total del carrito'); s.click('#hoja [data-mas] >> nth=1'); s.wait_for_timeout(400); ok('244.000' in s.inner_text('#cCuenta .t'),'sumar tras escribir'); s.screenshot(path=O+'n1.png')
    s.fill('#hoja .num >> nth=1','0'); s.keyboard.press('Enter'); s.wait_for_timeout(400); ok(s.locator('#hoja .lin').count()==1,'cero quita'); s.click('.cerrar'); s.click('.pro >> nth=2 >> .mas'); s.click('#bFlot'); s.fill('#hoja .num >> nth=0','12'); s.click('#aDatos')
    s.fill('[name=nombre]','Ana Prueba'); s.fill('[name=celular]','3001234567'); s.fill('[name=direccion]','Calle 1 # 2-3'); s.check('[value=efectivo]'); s.check('[name=acepta]'); s.click('#enviar'); s.wait_for_selector('#bRecibo'); s.wait_for_timeout(400); s.locator('#bRecibo').scroll_into_view_if_needed(); s.screenshot(path=O+'n2.png')
    s.evaluate("()=>{navigator.canShare=()=>false}")
    with s.expect_download() as d: s.click('#bRecibo')
    d.value.save_as(O+'recibo.png'); ok(os.path.getsize(O+'recibo.png')>9000,'recibo')
    s.evaluate("()=>{navigator.canShare=()=>true;navigator.share=async(x)=>{window.comp=x.files[0].name}}"); s.click('#bRecibo'); s.wait_for_timeout(1200); ok(s.evaluate('comp').startswith('recibo-'),'compartir')
    s.click('#bRepite'); s.wait_for_selector('#cCuenta'); ok(sorted(x.input_value() for x in s.locator('#hoja .num').all())==['1','12'],'repetir desde el pedido'); ok('#pedido' not in s.url,'sale del pedido')
    s.evaluate("localStorage.removeItem('coco-carro');const m=JSON.parse(localStorage['coco-pedidos']);m.forEach(x=>x.e='entregado');localStorage['coco-pedidos']=JSON.stringify(m)"); s.reload(); s.wait_for_selector('.rep'); s.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('repite').scrollIntoView({block:'start'})"); s.wait_for_timeout(700); s.screenshot(path=O+'n3.png'); s.click('.rep .btn'); s.wait_for_selector('#cCuenta'); ok(s.locator('#hoja .lin').count()==2,'repetir desde portada'); s.click('.cerrar'); s.evaluate('scrollTo(0,0)'); s.click('#bMis'); s.wait_for_timeout(400); s.screenshot(path=O+'n4.png'); s.click('#hoja [data-repite]'); s.wait_for_selector('#cCuenta')
    st=s.context.storage_state()
    for w,h in((320,640),(1366,820)):
        q=b.new_context(viewport={'width':w,'height':h},storage_state=st,locale='es-CO',service_workers='block').new_page(); q.on('pageerror',lambda e:er.append(str(e))); q.goto(B+'/coco/'); q.wait_for_selector('.rep'); q.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('repite').scrollIntoView()"); q.wait_for_timeout(700); q.screenshot(path=O+f'n5-{w}.png'); q.click('#bFlot'); q.wait_for_timeout(400); q.screenshot(path=O+f'n6-{w}.png'); ok(q.evaluate("document.documentElement.scrollWidth-innerWidth<=0&&hoja.scrollWidth<=hoja.clientWidth"),f'sin desborde {w}')
    a=pg(390,844); a.goto(B+'/coco/panel/#activar='+K); a.fill('[name=correo]','admin@ejemplo.com'); a.fill('[name=clave]','prueba-local-1234'); a.fill('[name=otra]','prueba-local-1234'); a.click('text=Guardar y entrar'); a.wait_for_selector('.hoy')
    a.click('text=Ver ventas por mes'); a.wait_for_selector('.pv'); ok('99.000' in a.inner_text('.hoy .g'),'ventas reales de la prueba'); 
    IT=[('1','Coco rallado','libra',8000),('2','Cocadas','unidad',2000),('3','Agua de coco','vaso',4000)]
    def ped(i,f,est,pago,met,n):
        it=[{'id':x[0],'nombre':x[1],'unidad':x[2],'precio':x[3],'cantidad':(n+k)%7+1} for k,x in enumerate(IT)]; t=sum(x['precio']*x['cantidad'] for x in it); return {'id':str(i),'numero':1000+i,'token':'0','nombre':'x','items':it,'subtotal':t,'domicilio':3000,'total':t+3000,'estado':est,'pago':pago,'metodo':met,'creado':f}
    import datetime as D
    h=D.datetime.now(D.timezone.utc); L=[ped(i,(h-D.timedelta(days=i*1.7)).isoformat(),'cancelado' if i%9==4 else 'entregado','pagado' if i%4 else 'pendiente','nequi' if i%3 else 'efectivo',i) for i in range(50)]
    a.route('**/panel/pedidos',lambda r:r.fulfill(status=200,headers={'access-control-allow-origin':B,'content-type':'application/json'},body=json.dumps(L))); a.click('text=Volver a Inicio'); a.wait_for_selector('#rapido'); a.click('text=Ver ventas por mes'); a.wait_for_selector('.pv'); a.wait_for_timeout(300); a.screenshot(path=O+'v1.png',full_page=True); n=a.locator('[data-mes]').count(); ok(n>=3,f'{n} meses'); a.click('[data-mes] >> nth=1'); a.wait_for_timeout(200)
    z=(h-D.timedelta(hours=5)); pm=(z.replace(day=1)-D.timedelta(days=1)).strftime('%Y-%m'); esp=sum(x['total'] for x in L if x['estado']!='cancelado' and (D.datetime.fromisoformat(x['creado'])-D.timedelta(hours=5)).strftime('%Y-%m')==pm)
    ok(a.inner_text('.hoy .g').replace('.','').strip('$')==str(esp),f'total del mes anterior {esp}')
    with a.expect_download() as d: a.click('#bCsvV')
    d.value.save_as(O+'v.csv'); ok(str(esp) in open(O+'v.csv').read(),'excel')
    for w in(320,1366): a.set_viewport_size({'width':w,'height':820}); a.wait_for_timeout(300); a.screenshot(path=O+f'v2-{w}.png',full_page=True); ok(a.evaluate('document.documentElement.scrollWidth-innerWidth')<=0,f'panel {w}')
    ok(not er,'sin errores '+str(er)); b.close()
