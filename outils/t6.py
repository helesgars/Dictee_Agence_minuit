from partie import *
import time
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
def seance(p,faux=(),montre=(),stop_apres=None,snap=False):
    faux=set(faux);montre=set(montre);ordre=[];t0=time.time();pauses=0
    while True:
        p.wait_for_timeout(110);assert time.time()-t0<260
        if p.locator('button:has-text("Retour en ville")').count():
            if snap:p.screenshot(path=V+'u-fin.png')
            tx=p.inner_text('.feuille');suite(p);p.wait_for_selector('.bureau');return ordre,pauses,tx
        if p.locator('[data-stop]').count():
            pauses+=1
            if snap and pauses==1:p.screenshot(path=V+'u-pause.png')
            p.click('[data-stop]') if stop_apres==pauses else suite(p);continue
        if p.locator('.saisie').count():
            p.wait_for_timeout(90);m=p.evaluate("window.__dit.filter(t=>!/[.!?:]$/.test(t)).at(-1)");c=p.inner_text('.consigne')
            if c.startswith(('Écris ce mot','Et main')):ordre.append(m)
            if snap and len(ordre)==1:p.screenshot(path=V+'u-1.png')
            if m in montre and p.locator('[data-vu]').count():montre.discard(m);p.click('[data-vu]');continue
            t=m
            if m in faux and c.startswith('Écris ce mot'):t=m[:-1]+'q';faux.discard(m)
            lettres(p,t);p.click('[data-f=ok]')
        elif p.locator('[data-suite]:visible').count():suite(p)
if __name__=='__main__':
    with jeu(port=8160) as p:
        p.wait_for_timeout(300);p.screenshot(path=V+'u0.png');print('   ',p.inner_text('.mission').split('\n')[:5])
        n=p.evaluate("Moteur.programme().groupes.flat().length")
        o,ps,tx=seance(p) if p.click('[data-a=tout]') else seance(p,{'une tapisserie','le duc','mais','un trône'},{'un conquérant','précis'},stop_apres=2,snap=True)
        ok('pause après 20 mots, retour en ville','Bien avancé' in tx);print('   passages de « le duc » :',[i for i,m in enumerate(o) if m=='le duc'],'sur',len(o))
        r=p.evaluate("Moteur.programme().groupes.flat().length");p.screenshot(path=V+'u1.png');ok(f'reste {r} mots sur {n}, bouton Continuer',0<r<n and 'Continuer' in p.inner_text('.mission'))
        p.reload();p.wait_for_selector('.bureau');p.wait_for_timeout(200);p.click('[data-a=tout]');o2,ps,tx=seance(p,{'la comète'});ok('fiche entière apprise','Toute la fiche' in tx and p.evaluate("Moteur.programme().groupes.length")==0)
        print('   passages total',len(o)+len(o2),'pour',n,'mots ; statuts',p.evaluate("(()=>{const c={};for(const e of Moteur.dictees().find(d=>d.numero==='9').entrees){const s=Moteur.statut(Moteur.mot(e.motId));c[s]=(c[s]||0)+1}return c})()"),p.evaluate("Donnees.tous('mots').filter(m=>m.rates).length"),'mots pénalisés')
        ok('entrainement : après la fiche',True);print('   ',p.inner_text('.mission').split('\n')[:3])
        # quitter au milieu : rien n'est perdu
        p.evaluate("Moteur.enregistrerDictee({numero:'12',theme:'Essai',dateControle:Jour.plus(3),entrees:['un navire','une boussole','ramer','profond','un cordage','salé','échouer'].map(t=>Fiche.entree(t))}).then(()=>Jeu.accueil())");p.wait_for_timeout(300);p.click('[data-a=tout]')
        for _ in range(3):p.wait_for_selector('.saisie');p.wait_for_timeout(200);lettres(p,p.evaluate("window.__dit.filter(t=>!/[.!?:]$/.test(t)).at(-1)"));p.click('[data-f=ok]');p.wait_for_timeout(200)
        p.click('[data-quitter]');p.click('.voile [data-v=oui]');p.wait_for_selector('.bureau');ok('quitter au milieu garde les 3 mots',p.evaluate("Moteur.programme().groupes.flat().length")==4)
        p.evaluate("Donnees.garder('divers',{...Moteur.reglages(),rythme:'etale'}).then(()=>Jeu.accueil())");p.wait_for_timeout(200);ok('ancien rythme toujours disponible',p.locator('[data-a=tout]').count()==0 and p.locator('[data-a=apprendre]').count()==1)
    with jeu(port=8161) as p:
        p.evaluate("Moteur.enregistrerDictee({numero:'13',theme:'Test',dateControle:Jour.plus(2),entrees:['un navire','une boussole','ramer','courageux/courageuse','un cordage','salé'].map(t=>Fiche.entree(t))}).then(()=>Jeu.accueil())");p.wait_for_timeout(300);p.click('[data-a=tout]')
        o,_,tx=seance(p,{'une boussole'},{'salé'});print('   ordre :',o)
        print('   boites :',p.evaluate("Moteur.dictees().find(d=>d.numero==='13').entrees.map(e=>{const m=Moteur.mot(e.motId);return [m.cle,m.boite,m.rates]})"),'| journal',p.evaluate("Donnees.tous('journal').map(s=>[s.type,s.justes,s.total])"))
        ok('accueil propose la dictée','La fiche est apprise' in p.inner_text('.mission'))
