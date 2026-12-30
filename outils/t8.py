from t6 import *
with jeu(port=8190) as p:
    p.evaluate("Moteur.enregistrerDictee({numero:'14',theme:'Essai',dateControle:Jour.plus(2),entrees:'un navire, une boussole, ramer, profond, un cordage, salé, un tonneau, naviguer, la tempête, immobile'.split(', ').map(t=>Fiche.entree(t))}).then(()=>Jeu.accueil())");p.wait_for_timeout(300);p.click('[data-a=tout]')
    p.wait_for_selector('.saisie');p.wait_for_timeout(200)
    b=p.evaluate("['eff','esp','ok','maj'].map(f=>{const r=document.querySelector(`[data-f=${f}]`).getBoundingClientRect();return [f,Math.round(r.left),Math.round(r.right),Math.round(r.top)]})");print(b);ok('Effacer et Valider aux deux bouts',b[2][1]-b[0][2]>300);p.screenshot(path=V+'cl1.png')
    lettres(p,'abcdefghij');p.click('[data-f=eff]');ok('un appui efface une lettre',p.inner_text('.saisie')=='abcdefghi')
    r=p.locator('[data-f=eff]').bounding_box();p.mouse.move(r['x']+20,r['y']+20);p.mouse.down();p.wait_for_timeout(1700);p.mouse.up();ok('appui long efface tout',p.inner_text('.saisie').strip()=='');lettres(p,'xy');p.wait_for_timeout(400);ok("l'effacement s'arrête au relâchement",p.inner_text('.saisie')=='xy');[p.click('[data-f=eff]') for _ in 'xy']
    # combien de fois un mot raté est-il écrit ?
    p.evaluate("(()=>{window.__e=[];const o=Moteur.analyserReponse;Moteur.analyserReponse=(c,s)=>{const r=o(c,s);__e.push([c.mot,r.juste]);return r}})()")
    o,_,tx=seance(p,{'une boussole','ramer'},{'profond'});e=p.evaluate("__e")
    for m in('boussole','ramer','profond','navire'):print('  ',m,'écrit',[x[1] for x in e if x[0]==m])
    ok('raté : faute, réécriture, un seul retour',all(len([x for x in e if x[0]==m])==3 for m in('boussole','ramer')) and len([x for x in e if x[0]=='profond'])==1);ok('fiche apprise','Toute la fiche' in tx)
    p.set_viewport_size({'width':800,'height':1280});p.evaluate("void Jeu.dictee(Moteur.dictees()[0].entrees.slice(0,2),{type:'dictee',titre:'Dictée'})");p.wait_for_timeout(300);p.screenshot(path=V+'cl2.png')
