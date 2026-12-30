from a1 import *
with jeu(port=8132) as p:
    p.evaluate("Lexique.tout()")
    for mot in ['conquérant','soldat','équipé']:
        p.evaluate("(m)=>{const e=Moteur.dictees().flatMap(d=>d.entrees).find(e=>e.formes[0].mot===m);window.__r=undefined;Arcade.jouer('toits',Moteur.cartes([e])[0],{niveau:3}).then(r=>window.__r=r)}",mot)
        p.wait_for_timeout(500);p.evaluate(SAUTE)
        for i in range(30):
            p.wait_for_timeout(1500);r=p.evaluate("(()=>{const{chat,lampions,toitures,api}=Arcade.test;return [window.__r||null,api.m.lettre||'',Math.round(chat.x),Math.round(chat.y),chat.sol,api.m.fautes,lampions.filter(l=>!l.pris).map(l=>[l.l,Math.round(l.x-chat.x),Math.round(l.y),l.eteint?'x':l.bon?'B':'']).slice(0,4)]})()")
            if r[0]:break
            if i>9 and i%4==0:print(r)
        print(mot,i,r[0]);
    # ombres et coffre : capture en jeu
    p.evaluate("void Arcade.jouer('ombres',Moteur.cartes([Moteur.dictees()[0].entrees[3]])[0],{niveau:2})");p.wait_for_timeout(4200);p.screenshot(path=V+'m1.png')
    # images par seconde de la course (ordinateur, sans carte graphique)
    p.evaluate("void Arcade.jouer('toits',Moteur.cartes([Moteur.dictees()[0].entrees[3]])[0],{niveau:3})");p.wait_for_timeout(1500);print('ips',p.evaluate("new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<2000?requestAnimationFrame(f):r(n/2)};f()})"));p.screenshot(path=V+'m2.png')
    p.evaluate("Jeu.accueil()");p.wait_for_timeout(200);p.screenshot(path=V+'m3.png');p.set_viewport_size({'width':800,'height':1280});p.evaluate("Jeu.accueil()");p.wait_for_timeout(200);p.screenshot(path=V+'m4.png')
