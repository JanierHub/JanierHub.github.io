from playwright.sync_api import sync_playwright
P="!document.getElementById('musica').paused"; B='http://localhost:8123/coco/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=document-user-activation-required']); er=[]
    def n():
        c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block'); q=c.new_page(); q.add_init_script("let t=false;for(const k of ['pointerup','keydown'])window.addEventListener(k,()=>t=true,true);const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return t?o.call(this):Promise.reject(new DOMException('x','NotAllowedError'))}"); q.on('pageerror',lambda e:er.append(str(e))); q.goto(B); q.wait_for_selector('.pro'); q.wait_for_timeout(500); return q
    q=n(); print('antes del toque',q.evaluate(P)); q.tap('.pro .mas >> nth=0'); q.wait_for_timeout(500); print('tras primer toque',q.evaluate(P)); q.tap('#bMusica'); q.wait_for_timeout(300); print('boton la quita',q.evaluate(P)); q.reload(); q.wait_for_selector('.pro'); q.tap('.pro .cant >> nth=0'); q.wait_for_timeout(400); print('sigue apagada al volver',q.evaluate(P))
    q=n(); q.tap('#bMusica'); q.wait_for_timeout(500); print('primer toque en el boton suena',q.evaluate(P))
    q.evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('app').scrollIntoView({block:'center'})"); q.wait_for_timeout(500); q.screenshot(path='app.png'); q.tap('#bApp'); q.wait_for_selector('.guia'); print('desborde',q.evaluate('document.documentElement.scrollWidth-innerWidth'),er); b.close()
