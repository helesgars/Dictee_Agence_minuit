from a1 import *
import time
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
with jeu(port=8133) as p:
    # équité des affaires : 300 enquêtes, un seul coupable possible
    r=p.evaluate("""()=>{let ko=0,mini=99;for(let k=0;k<300;k++){const a=Affaires.enquete();if(!a){ko++;continue}let r=a.suspects.map((_,i)=>i);for(const i of a.indices){const[c,v]=Affaires.TESTS[i],n=r.filter(j=>a.suspects[j][c]===v);mini=Math.min(mini,r.length-n.length);r=n}if(r.length!==1||r[0]!==a.coupable)ko++}return [ko,mini]}""");ok('300 affaires tirées, toutes solubles (min. écarté par indice %d)'%r[1],r[0]==0)
    # erreurs de tri, abandon, reprise
    p.click('[data-a=jouer]');p.click('[data-a=affaire]');p.wait_for_selector('[data-go]');p.click('[data-go]');p.wait_for_timeout(400)
    if p.locator('[data-suite]:visible').count():p.click('[data-suite]:visible')
    p.wait_for_selector('.arcade');p.wait_for_timeout(400);p.click('.arcade [data-q]');p.click('.voile [data-v=oui]');p.wait_for_selector('.une');ok('affaire en pause',"t'attend" in p.inner_text('.une'))
    p.reload();p.wait_for_selector('.bureau');ok("affaire signalée à l'accueil après rechargement",'en cours' in p.inner_text('.jouer-carte'));p.click('[data-a=jouer]');p.click('[data-a=affaire]');p.wait_for_timeout(400)
    if p.locator('[data-suite]:visible').count():p.click('[data-suite]:visible')
    arcade(p,'-4');p.wait_for_selector('.tri');c=p.evaluate("Donnees.un('divers','affaire').coupable");p.click(f'[data-s="{c}"]');p.click('[data-ok]');ok('coupable écarté par erreur : simple rappel','correspond' in p.inner_text('#aide'))
    affaire(p,'-4');q=p.evaluate("Moteur.profil()");ok('affaire terminée',q['affaires']==1 and len(q['objets'])==1 and q['pieces']>0)
    e=p.evaluate("Donnees.exporter().contenu.divers.map(d=>d.id)");ok('export : boutique et objets compris, affaire en cours exclue','affaire' not in e)
    # tailles d'écran
    for w,h in [(1280,800),(1333,690),(800,1280),(800,1130)]:
        p.set_viewport_size({'width':w,'height':h});pb=[]
        def v(n):
            p.wait_for_timeout(200);r=p.evaluate("()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('largeur');const x=document.querySelector('.arcade,.tri');if(x&&document.documentElement.scrollHeight>innerHeight+2)o.push('hauteur +'+(document.documentElement.scrollHeight-innerHeight));for(const b of document.querySelectorAll('button')){const r=b.getBoundingClientRect();if(r.width&&(r.height<44||r.width<44))o.push('petit '+b.textContent.trim().slice(0,10))}return o.slice(0,3)}")
            if r:pb.append((n,r))
        p.evaluate("Jeu.accueil()");v('accueil');p.click('[data-a=jouer]');v('salle');p.click('[data-a=boutique]');v('boutique');p.click('[data-retour]')
        for g in['toits','ombres','coffre']:
            p.evaluate("(g)=>void Arcade.jouer(g,Moteur.cartes([Moteur.dictees()[2].entrees.find(e=>e.formes[0].mot==='tapisserie')])[0],{niveau:1})",g);v(g)
            if (w,h)==(800,1280):p.wait_for_timeout(1500);p.screenshot(path=V+f'p-{g}.png')
        p.evaluate("(async()=>{const a=Affaires.enquete();await Donnees.garder('divers',{id:'affaire',...a,objet:3,lieu:1,mots:Moteur.dictees()[2].entrees.slice(0,4).map(e=>e.motId),jeux:['toits','ombres','toits','ombres'],etape:0,phase:'tri',elimines:[],pieces:0,fautes:0,ms:0});Affaires.salle()})()");p.wait_for_timeout(200);p.click('[data-a=affaire]');v('suspects');p.screenshot(path=V+f'p-tri-{w}.png');p.evaluate("Donnees.oublier('divers','affaire')")
        print(w,h,pb)
