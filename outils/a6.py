from a1 import *
import sys,time
JX=sys.argv[1].split(',');N=int(sys.argv[2]) if len(sys.argv)>2 else 4
with jeu(port=8195) as p:
    p.wait_for_timeout(300)
    for g in JX:
        for i,w in enumerate((['naviguer','boussole','cordage','lâcher','équipage','mât','tempête','profond']*3)[:N]):
            p.evaluate("([g,w])=>{window.__f=0;void Arcade.jouer(g,{mot:w,article:'',motId:'x'},{niveau:5}).then(r=>{window.__f=r;document.querySelector('#app').innerHTML=''})}",[g,w]);p.wait_for_timeout(500)
            t0=time.time()
            try: arcade(p,'-6')
            except AssertionError:
                p.screenshot(path=V+'bloque.png');print('BLOQUÉ',g,w,p.evaluate("(()=>{const T=Arcade.test;return JSON.stringify({l:T.api.m.lettre,chat:T.chat,lam:(T.lampions||[]).slice(0,6),toit:(T.toitures||[]).slice(0,4)})})()"));break
            print('      ',w,p.evaluate("JSON.stringify(window.__f)"))
