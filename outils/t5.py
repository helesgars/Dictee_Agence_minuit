from partie import *
import shutil,os
D='/tmp/site';shutil.rmtree(D,ignore_errors=True);shutil.copytree('/home/claude/v1/agence-minuit',D)
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
with jeu(port=8140,dossier=D) as p:
    # progression en 0.1.0
    p.click('[data-a=apprendre]');p.wait_for_timeout(300)
    p.evaluate("(async()=>{for(const m of Donnees.tous('mots').slice(0,12))await Moteur.noter(m.id,true);window.__a=1;await Moteur.gagner(130);await Donnees.garder('divers',{...Moteur.reglages(),code:'4321',voix:'x',vitesse:.9})})()")
    p.wait_for_function("HorsLigne.texto?1:HorsLigne.texte().startsWith('Prêt')",timeout=90000)
    av=p.evaluate("JSON.stringify([Donnees.tous('mots').filter(m=>!m.erreurs.article&&m.cle!=='A').map(m=>[m.cle,m.boite,m.prochaine,m.vus]).sort(),Donnees.tous('dictees').map(d=>[d.id,d.entrees]).sort(),Moteur.profil().xp])")
    shutil.rmtree(D);shutil.copytree('/home/claude/agence-minuit',D);p.reload();p.wait_for_selector('.bandeau:has-text("nouvelle version")',timeout=60000);ok('mise à jour proposée',True)
    p.click('.bandeau button');p.wait_for_timeout(1500);p.wait_for_selector('.bureau');p.wait_for_timeout(500)
    ok('version '+p.evaluate("VERSION"),p.evaluate("VERSION")=='0.2.0');ok('progression 0.1.0 intacte',p.evaluate("JSON.stringify([Donnees.tous('mots').filter(m=>!m.erreurs.article&&m.cle!=='A').map(m=>[m.cle,m.boite,m.prochaine,m.vus]).sort(),Donnees.tous('dictees').map(d=>[d.id,d.entrees]).sort(),Moteur.profil().xp])")==av)
    print('   réglages',p.evaluate("(({code,voix,vitesse,voix2})=>({code,voix,vitesse,voix2}))(Moteur.reglages())"))
    p.wait_for_function("HorsLigne.texte().startsWith('Prêt')",timeout=90000);print('   caches',p.evaluate("caches.keys()"))
    r=p.evaluate("""()=>{const o=[];for(const d of Moteur.dictees())for(const c of Moteur.cartes(d.entrees)){if(!c.article||c.article==='se')continue;const x=Biblio.expliquer(c.mot,c.cat,c.article),g=Jeu.dit(c).toLowerCase();if(!x.phrase.replace(/\\u00a0/g,' ').toLowerCase().includes(g)||x.porteuse)o.push([g,x.phrase])}return o}""");ok('phrase avec le bon déterminant pour tous les noms des fiches',r==[]);print(r) if r else None
    for m,a,s in[('façon','une','un façon'),('façon','une','façon'),('façon','une','la façon'),('façon','une','un facon'),('histoire',"l'",'une histoire'),('histoire',"l'",'histoire'),('dérouler','se','dérouler'),('impôt','un','un impot')]:
        print('  ',s,'→',p.evaluate("([m,a,s])=>{const r=Moteur.analyserReponse({mot:m,article:a,cat:'nom'},s);return [r.juste?'juste':'à revoir',r.article.autre?'rappel':'']}",[m,a,s]))
    # parcours : mauvais déterminant dans une dictée
    p.evaluate("void Jeu.dictee(Moteur.dictees().find(d=>d.numero==='9').entrees.slice(0,3),{type:'dictee',titre:'Dictée 9'})")
    for t in ['un tapisserie','siècle','la fresque']:
        p.wait_for_selector('.saisie');p.wait_for_timeout(250);
        if t[0:2]=='un':p.screenshot(path=V+'d1.png')
        lettres(p,t);p.click('[data-f=ok]');p.wait_for_timeout(150)
    p.wait_for_selector('h1:has-text("Tout est juste")');ok('mauvais déterminants : dictée comptée 3 sur 3',True);p.screenshot(path=V+'d2.png')
    p.evaluate("(async()=>{await Moteur.enregistrerDictee({numero:'11',theme:'Essai',entrees:[Fiche.entree('une boussole','nom'),Fiche.entree('l\\'horizon','nom'),Fiche.entree('un roi','nom')]})})()")
    print('   mots hors bibliothèque :',p.evaluate("Moteur.cartes(Moteur.dictees().find(d=>d.numero==='11').entrees).map(c=>Biblio.expliquer(c.mot,c.cat,c.article).phrase)"))
    # hors ligne avec la voix
    p.srv.terminate();p.srv.wait();p.context.set_offline(True);p.reload();p.wait_for_selector('.bureau');p.wait_for_timeout(500)
    print('   clip lu hors ligne :',p.evaluate("(async()=>{const a=await Enregistrements.clip('une tapisserie');const u=new Audio(URL.createObjectURL(a));await new Promise((o,n)=>{u.onloadedmetadata=o;u.onerror=()=>n(new Error('illisible'))});return [a.size,u.duration]})()"))
    p.evaluate("Affaires.salle()");p.click('[data-a=affaire]');p.wait_for_selector('.intro');ok('nouvelle affaire hors ligne',True)
