# Horario semanal: se arma en Ajustes y la tienda abre y cierra sola. Correr después de up.sh.
import os,datetime as D
from playwright.sync_api import sync_playwright
B='http://localhost:8123'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')
def ok(c,m): print('OK ' if c else 'MAL',m); assert c,m
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); er=[]
    def pg(w=390):
        q=b.new_context(viewport={'width':w,'height':844},is_mobile=w<800,has_touch=w<800,locale='es-CO',service_workers='block').new_page(); q.on('pageerror',lambda e:er.append(str(e))); return q
    a=pg(); a.goto(B+'/coco-panel/#activar='+'ab'*24); a.fill('[name=correo]','admin@ejemplo.com'); a.fill('[name=clave]','prueba-local-1234'); a.fill('[name=otra]','prueba-local-1234'); a.click('text=Guardar y entrar'); a.wait_for_selector('.hoy')
    hoy=((D.datetime.now(D.timezone.utc)-D.timedelta(hours=5)).weekday()+1)%7
    a.click('nav [data-ir=ajustes]'); a.wait_for_selector('#hor'); ok(not a.is_checked('[name=horas_activo]'),'apagado de fábrica'); a.check('[name=horas_activo]'); a.fill('[data-abre="1"]','18:00'); a.click('text=Guardar cambios'); a.wait_for_selector('#fAj .err:not(:empty)'); ok('lunes debe cerrar' in a.inner_text('#fAj .err'),'avisa si las horas están al revés')
    a.fill('[data-abre="1"]','08:00'); a.uncheck(f'[data-dia="{hoy}"]'); a.click('text=Guardar cambios'); a.wait_for_selector('#brindis.si >> text=Cambios guardados'); a.locator('#hor').scroll_into_view_if_needed(); a.wait_for_timeout(300); a.locator('#hor').screenshot(path=O+'h1.png')
    s=pg(); s.goto(B+'/coco/'); s.wait_for_selector('.a-alerta'); ok('Abrimos mañana a las 8:00' in s.inner_text('.a-alerta') and s.is_disabled('.pro .mas >> nth=0'),'cerrada hoy, dice cuándo abre'); s.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('avisos').scrollIntoView({block:'center'})"); s.wait_for_timeout(800); s.screenshot(path=O+'h2.png')
    a.click('nav [data-ir=inicio]'); a.wait_for_selector('#rapido'); ok('Ahora cerrada por horario' in a.inner_text('#rapido'),'Inicio lo explica')
    a.click('nav [data-ir=ajustes]'); a.wait_for_selector('#hor'); ok(not a.is_checked(f'[data-dia="{hoy}"]') and a.is_checked('[name=horas_activo]'),'se conserva'); a.check(f'[data-dia="{hoy}"]'); a.fill(f'[data-abre="{hoy}"]','00:00'); a.fill(f'[data-cierra="{hoy}"]','23:59'); a.click('text=Guardar cambios'); a.wait_for_selector('#brindis.si >> text=Cambios guardados'); s.reload(); s.wait_for_selector('.pro .mas:not(:disabled)'); ok(s.locator('.a-alerta').count()==0,'abierta en su horario')
    for w in(320,1366): a.set_viewport_size({'width':w,'height':820}); a.wait_for_timeout(200); a.screenshot(path=O+f'h3-{w}.png',full_page=True); ok(a.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'sin desborde {w}')
    ok(not er,'sin errores '+str(er)); b.close()
