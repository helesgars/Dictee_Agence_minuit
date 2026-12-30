# gestes réels : doigt posé au musée, lance-pierre tiré, clavier ; plusieurs écrans ; ancien profil sans défis
from a1 import *
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
L="([g,w])=>{window.__f=0;void Arcade.jouer(g,{mot:w,article:'',motId:'x'},{niveau:1}).then(r=>{window.__f=r;document.querySelector('#app').innerHTML=''})}"
with jeu(port=8198) as p:
    p.wait_for_timeout(300)
    for k,(w,h) in enumerate([(1280,800),(800,1280),(390,780),(844,390)]):
        p.set_viewport_size({'width':w,'height':h})
        p.evaluate(L,['musee','rue']);p.wait_for_timeout(700);p.screenshot(path=V+f'm{k}.png');b=p.locator('.aire canvas').bounding_box()
        for _ in range(60):
            if p.evaluate("Arcade.test.api.m.fini"):break
            q=p.evaluate("(()=>{const l=Arcade.test.lettres.find(l=>l.bon);return l?Arcade.test.ecran(l.x,l.y):null})()")
            if q:p.mouse.click(b['x']+q[0],b['y']+q[1])
            p.wait_for_timeout(900)
        ok(f'musée {w}x{h} fini au doigt',p.evaluate("Arcade.test.api.m.fini"));p.wait_for_timeout(2100)
        p.evaluate(L,['pelote','rue']);p.wait_for_timeout(600);b=p.locator('.aire canvas').bounding_box();cx,cy=b['x']+b['width']/2,b['y']+b['height']*.7
        p.mouse.click(cx,cy);p.wait_for_timeout(150);ok('   simple toucher : rien ne part',p.evaluate("Arcade.test.balles.length")==0)
        p.mouse.move(cx,cy);p.mouse.down();p.mouse.move(cx+12,cy+b['height']*.2,steps=4);p.wait_for_timeout(80);p.screenshot(path=V+f'p{k}.png');p.mouse.up();p.wait_for_timeout(60)
        r=p.evaluate("Arcade.test.balles.map(b=>[b.vx,b.vy])");ok(f'   tirer vers le bas envoie vers le haut {r}',len(r)==1 and r[0][1]<-300 and r[0][0]<0)
        p.evaluate("document.querySelector('#app').innerHTML=''");p.wait_for_timeout(50)
    p.set_viewport_size({'width':1280,'height':800})
    # ancien profil : jamais joué aux nouveautés
    p.evaluate("(async()=>{const q=Moteur.profil();delete q.defis;delete q.joues;delete q.etoiles;q.affaires=4;q.pieces=100;await Donnees.garder('divers',q)})()");p.evaluate("void Affaires.salle()");p.wait_for_timeout(400);p.screenshot(path=V+'s0.png',full_page=True)
    ok('ancien profil : pièces gardées, 5 jeux ouverts',p.evaluate("Moteur.profil().pieces")==100 and p.locator('[data-jeu]').count()==5);ok('trois défis',p.locator('.defis>div').count()==3)
    p.evaluate("Moteur.journal({type:'revision',mots:6,justes:6,total:6,duree:1})");p.evaluate("void Affaires.salle()");p.wait_for_timeout(300);a=p.evaluate("Moteur.profil().pieces");p.evaluate("void Affaires.salle()");p.wait_for_timeout(200);ok('défi payé une seule fois',a==115 and p.evaluate("Moteur.profil().pieces")==115)
    p.set_viewport_size({'width':390,'height':780});p.wait_for_timeout(100);p.screenshot(path=V+'s1.png',full_page=True)
