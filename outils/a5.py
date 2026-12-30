from a1 import *
BOT="""()=>{const{chat,lampions,saut,toitures,api}=Arcade.test;let der=0,vu=api.m.lettre;window.__log=[];window.__t0=performance.now();clearInterval(window.__b);
 window.__b=setInterval(()=>{const devant=lampions.filter(l=>!l.eteint&&!l.pris&&l.x>chat.x+60);
  if(api.m.lettre!==vu){vu=api.m.lettre;if(vu){const g=new Map();devant.forEach(l=>{if(!g.has(l.vague))g.set(l.vague,[]);g.get(l.vague).push(l)});window.__log.push([vu,[...g.values()].every(v=>v.some(l=>l.l===vu&&l.bon)&&v.filter(l=>l.bon).length===1),g.size])}}
  if(api.m.fini)return clearInterval(window.__b);const n=performance.now(),l=lampions.find(l=>!l.pris&&!l.eteint&&l.bon&&l.x>chat.x);const r=toitures.find(r=>chat.x>=r.x&&chat.x<=r.x+r.l);
  if(chat.sol&&r&&r.x+r.l-chat.x<30){saut();der=n;return}
  if(l){const d=l.x-chat.x,h=(chat.y-34)-l.y;if(chat.sol&&h>60&&d<(h>200?165:95)){saut();der=n}else if(!chat.sol&&chat.sauts<2&&h>90&&d<150&&n-der>180){saut();der=n}}},12)}"""
with jeu(port=8150) as p:
    for niv in (0,1,4):
        for m in ('tapisserie','conquérant','célèbre'):
            p.evaluate("([m,n])=>{window.__r=null;const e=Moteur.dictees().flatMap(d=>d.entrees).find(e=>e.formes[0].mot===m);Arcade.jouer('toits',Moteur.cartes([e])[0],{niveau:n}).then(r=>window.__r=r)}",[m,niv]);p.wait_for_timeout(300)
            cases=p.locator('.aw span:not(.fx)').count();p.evaluate(BOT)
            if m=='tapisserie' and niv==0:p.wait_for_timeout(7000);p.screenshot(path=V+'s1.png')
            try:p.wait_for_function("window.__r",timeout=90000)
            except Exception:print('  !! pas fini')
            print('niveau',niv,m,'cases au départ',cases,'| lettres trouvées avec lanternes à jour',p.evaluate("[__log.filter(x=>x[1]).length,__log.length,Math.min(...__log.map(x=>x[2]))]"),p.evaluate("window.__r"),round(p.evaluate("(performance.now()-__t0)/1000")),'s')
    # ne rien faire : courir sans toucher l'écran ne donne aucune erreur au niveau 0
    p.evaluate("void Arcade.jouer('toits',Moteur.cartes([Moteur.dictees()[2].entrees[0]])[0],{niveau:0})");p.wait_for_timeout(12000);print('sans toucher : fautes',p.evaluate("Arcade.test.api.m.fautes"))
    for g in('ombres','coffre'):
        p.evaluate("(g)=>void Arcade.jouer(g,Moteur.cartes([Moteur.dictees()[2].entrees[0]])[0],{niveau:0})",g);p.wait_for_timeout(500);print(g,'cases visibles',p.locator('.aw span:not(.fx)').count())
    p.evaluate("Affaires.salle()");p.click('[data-a=affaire]');affaire(p,'-5');print('affaire complète',p.evaluate("Moteur.profil().affaires"))
