import subprocess,sys,time,contextlib
from playwright.sync_api import sync_playwright
VOIX="""(()=>{const v=[{name:'Test FR',lang:'fr-FR',localService:true,voiceURI:'t',default:true}];window.__dit=[];
const S={getVoices:()=>v,addEventListener(){},cancel(){},speak(u){(window.__sys??=[]).push(u.text);setTimeout(()=>u.onend&&u.onend(),5)}};
Object.defineProperty(window,'speechSynthesis',{value:S,configurable:true});window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};const h=setInterval(()=>{try{const V=(0,eval)('Voix');if(V.__h){clearInterval(h);return}V.__h=1;const o=V.dire;V.dire=(t,k)=>{[].concat(t).flat().filter(Boolean).forEach(x=>window.__dit.push(x.replace(/\\u00a0/g,' ')));return o(t,k)}}catch(e){}},10)})()"""
@contextlib.contextmanager
def jeu(taille=(1280,800),port=8124,dossier='/home/claude/agence-minuit',**k):
    s=subprocess.Popen([sys.executable,'/home/claude/outils/serveur.py',dossier,str(port)]);time.sleep(.8)
    try:
        with sync_playwright() as p:
            b=p.chromium.launch();c=b.new_context(viewport={'width':taille[0],'height':taille[1]},has_touch=True,locale='fr-FR',timezone_id='Europe/Paris',accept_downloads=True,**k)
            c.add_init_script(VOIX);pg=c.new_page();pg.erreurs=[]
            pg.on('console',lambda m:pg.erreurs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:pg.erreurs.append('EXC '+str(e)))
            pg.srv=s;pg.goto(f'http://127.0.0.1:{port}/');pg.wait_for_selector('.bureau',timeout=20000);yield pg
            if pg.erreurs:print('ERREURS',pg.erreurs[:8])
            b.close()
    finally:s.terminate()
