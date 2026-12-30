# Instalar la app: guía, oferta dentro del pedido y mensaje al terminar. Correr después de up.sh.
import os
from playwright.sync_api import sync_playwright
B='http://localhost:8123/coco/'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')
def ok(c,m): print('OK ' if c else 'MAL',m); assert c,m
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); er=[]
    def n(w=390,ua=None):
        q=b.new_context(viewport={'width':w,'height':844},is_mobile=True,has_touch=True,locale='es-CO',service_workers='block',**({'user_agent':ua} if ua else {})).new_page(); q.on('pageerror',lambda e:er.append(str(e))); q.goto(B); q.wait_for_selector('.pro'); return q
    q=n(); q.evaluate("()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window.pidio=1};e.userChoice=Promise.resolve();dispatchEvent(e)}")
    q.click('.pro .mas >> nth=0'); q.click('#bFlot'); q.click('#aDatos'); q.fill('[name=nombre]','Ana Prueba'); q.fill('[name=celular]','3001234567'); q.fill('[name=direccion]','Calle 1 # 2-3'); q.check('[value=efectivo]'); q.check('[name=acepta]'); q.click('#enviar'); q.wait_for_selector('[data-instala]'); q.locator('[data-instala]').scroll_into_view_if_needed(); q.wait_for_timeout(400); q.screenshot(path=O+'i1.png')
    q.click('[data-instala]'); ok(q.evaluate('window.pidio')==1,'abre la instalación del celular'); q.evaluate("dispatchEvent(new Event('appinstalled'))"); q.wait_for_selector('text=Ya quedó instalada'); q.wait_for_timeout(400); q.screenshot(path=O+'i2.png'); ok(q.is_hidden('#app'),'ya no ofrece instalar'); q.click('#hoja .sol'); q.click('.cur .btn'); q.wait_for_selector('#bRecibo'); ok(q.locator('[data-instala]').count()==0,'tampoco en el pedido')
    q=n(320); q.click('#bApp'); ok('Chrome' in q.inner_text('.guia'),'guía de Android'); q.evaluate("dispatchEvent(new Event('appinstalled'))"); q.wait_for_selector('text=Ya quedó instalada'); ok(q.evaluate('document.documentElement.scrollWidth<=innerWidth&&hoja.scrollWidth<=hoja.clientWidth'),'sin desborde')
    q=n(390,'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0'); q.click('#bApp'); ok('Abrir en Safari' in q.inner_text('.guia'),'guía dentro de Instagram')
    ok(not er,'sin errores '+str(er)); b.close()
