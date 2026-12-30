from a1 import *
with jeu(port=8203) as p:   # sauvegarde : le repaire survit à une fusion avec un ancien profil, et au rechargement
    p.wait_for_timeout(300)
    r=p.evaluate("""(async()=>{const q=Moteur.profil();q.pieces=50;q.achats={canape:'x',souris:'x'};q.repaire={mur:'briques',sol:'parquet',objets:[{id:'canape',x:400,y:700}]};await Donnees.garder('divers',q);const s=Donnees.exporter();const c=JSON.parse(typeof s==='string'?s:JSON.stringify(s));const e=JSON.stringify(c);await Donnees.remplacer(Donnees.lireFichier(e));const a=Moteur.profil().repaire;const v=JSON.parse(e);const pr=(v.contenu||v.donnees||v.tables||v).divers.find(o=>o.id==='profil');delete pr.repaire;pr.achats={telescope:'x'};pr.modifie=Date.now()+1e6;await Donnees.fusionner(Donnees.lireFichier(JSON.stringify(v)));return JSON.stringify([a,Moteur.profil().repaire,Moteur.profil().achats])})()""");print(r)
    p.reload();p.wait_for_timeout(700);print('après rechargement',p.evaluate("Moteur.profil().repaire.mur"))
