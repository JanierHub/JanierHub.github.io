# Modo mostrador y cartel con código QR. Correr después de up.sh, con la base recién creada. Usa opencv para leer el código.
import os,cv2
from playwright.sync_api import sync_playwright
B='http://localhost:8123'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),''); K='ab'*24
def ok(c,m): print('OK ' if c else 'MAL',m); assert c,m
def espera(q,js,n=170):
    for _ in range(n):
        if q.evaluate(js): return
        q.wait_for_timeout(100)
    raise AssertionError('no pasó: '+js)
FALSOS="""window.print=()=>{window.imp=(window.imp||0)+1};window.tonos=0;const oo=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){window.tonos++;return oo.call(this)};
window.luces=0;Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.luces++;return{released:false,async release(){this.released=true;window.luces--}}}}});"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--autoplay-policy=user-gesture-required']); er=[]
    def pg(w,h,st=None):
        q=b.new_context(viewport={'width':w,'height':h},is_mobile=w<900,has_touch=w<900,locale='es-CO',timezone_id='America/Bogota',service_workers='block',accept_downloads=True,storage_state=st).new_page(); q.on('pageerror',lambda e:er.append(str(e))); return q
    def pide(cants,metodo,nombre,notas=''):
        q=pg(390,844); q.goto(B+'/coco/'); q.wait_for_selector('.pro')
        for i,n in cants.items(): q.click(f'.pro >> nth={i} >> .mas'); q.fill(f'.pro >> nth={i} >> .num',str(n)); q.keyboard.press('Enter'); q.wait_for_timeout(350)
        q.click('#bFlot'); q.click('#aDatos'); q.fill('[name=nombre]',nombre); q.fill('[name=celular]','3001234567'); q.fill('[name=direccion]','Calle 1 # 2-3'); q.fill('[name=barrio]','Centro'); q.fill('[name=notas]',notas); q.check(f'[value={metodo}]'); q.check('[name=acepta]'); q.click('#enviar'); q.wait_for_selector('#bRecibo'); q.context.close()
    a=pg(390,844); a.add_init_script(FALSOS); a.goto(B+'/coco/panel/#activar='+K); a.fill('[name=correo]','admin@ejemplo.com'); a.fill('[name=clave]','prueba-local-1234'); a.fill('[name=otra]','prueba-local-1234'); a.click('text=Guardar y entrar'); a.wait_for_selector('.hoy'); a.wait_for_timeout(300); a.screenshot(path=O+'m0.png',full_page=True)
    ok(a.is_hidden('#bMos'),'apagado al entrar'); a.click('#bMosSi'); a.wait_for_selector('.mos-v'); ok(a.evaluate('tonos')==6 and a.evaluate('luces')==1,'suena una vez y deja la pantalla encendida'); a.wait_for_timeout(7000); ok(a.evaluate('tonos')==6 and a.is_hidden('#mosE'),'sin pedidos no suena'); a.screenshot(path=O+'m1.png')
    pide({0:3,1:10},'efectivo','Ana <b>Prueba</b>','En dos bolsas'); a.wait_for_selector('.mos.llama',timeout=15000); a.wait_for_timeout(300); t=a.evaluate('tonos'); a.screenshot(path=O+'m2.png'); a.wait_for_timeout(13000); ok(a.evaluate('tonos')>=t+12,'la alarma se repite'); ok('Ana <b>Prueba</b>' in a.inner_text('.mos'),'nombre escapado')
    a.click('[data-calla]'); a.wait_for_timeout(200); t=a.evaluate('tonos'); a.wait_for_timeout(7000); ok(a.evaluate('tonos')==t and a.locator('.mos .c').count()==1,'callar deja el pedido sin sonido')
    a.click('.mos-p [data-ir=preparar]'); a.wait_for_selector('[data-junto]'); ok(a.is_visible('#bMos') and a.evaluate('luces')==1,'sigue activo en otra pantalla'); pide({2:2},'nequi','Luis Prueba'); a.wait_for_selector('.mos.llama',timeout=15000); ok(a.locator('.mos .c').count()==2,'vuelve solo con el pedido nuevo')
    for w in(320,1366): a.set_viewport_size({'width':w,'height':800}); a.wait_for_timeout(300); a.screenshot(path=O+f'm3-{w}.png'); ok(a.evaluate("document.querySelector('.mos').scrollWidth-innerWidth")<=0,f'sin desborde {w}')
    a.set_viewport_size({'width':390,'height':844}); a.click('.mos [data-est] >> nth=0'); espera(a,"document.querySelectorAll('.mos .c').length==1"); a.click('.mos [data-est]'); a.wait_for_selector('.mos-v'); a.wait_for_timeout(300); t=a.evaluate('tonos'); a.wait_for_timeout(7000); ok(a.evaluate('tonos')==t,'al aceptar todo queda en silencio')
    a.reload(); a.wait_for_selector('.mos-v'); a.wait_for_selector('#mosE:not([hidden])'); ok('sonido está apagado' in a.inner_text('#mosE'),'al recargar avisa que falta el sonido'); a.click('.mos-v h1'); espera(a,"document.getElementById('mosE').hidden"); ok(True,'un toque lo activa')
    a.context.set_offline(True); espera(a,"/Sin conexión/.test(document.getElementById('mosE').textContent)",480); a.screenshot(path=O+'m4.png'); a.context.set_offline(False); espera(a,"document.getElementById('mosE').hidden"); ok(True,'avisa sin internet y se recupera')
    a.click('#bMosNo'); a.wait_for_selector('.hoy'); ok(a.is_hidden('#bMos') and a.evaluate('luces')==0,'salir suelta la pantalla'); a.reload(); a.wait_for_selector('.hoy'); ok(True,'y no vuelve al recargar')
    a.click('#bCartel'); a.wait_for_selector('#bCarC'); a.wait_for_timeout(500); a.screenshot(path=O+'q1.png'); a.click('#bCarI'); espera(a,'window.imp==1'); a.pdf(path=O+'cartel.pdf',format='Letter',print_background=True)
    a.evaluate("()=>{navigator.canShare=()=>false}")
    with a.expect_download() as d: a.click('#bCarC')
    d.value.save_as(O+'cartel-qr.jpg'); im=cv2.imread(O+'cartel-qr.jpg'); lee=[cv2.QRCodeDetector().detectAndDecode(cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA))[0] for k in(1,.5,.3)]; print(lee); ok(lee.count('https://janierhub.github.io/coco/')>=2,'el código abre la tienda')
    d=pg(1366,820,a.context.storage_state()); d.goto(B+'/coco/panel/'); d.wait_for_selector('.hoy'); d.wait_for_timeout(400); d.screenshot(path=O+'m5.png',full_page=True)
    ok(not er,'sin errores '+str(er)); b.close()
