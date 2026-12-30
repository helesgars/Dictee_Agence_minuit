from partie import *
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
def cpt(p): return [x.replace('\n',' ') for x in p.locator('.jeu .compte span').all_inner_texts()]
dern=lambda p:p.evaluate("window.__dit.filter(t=>!/[.!?:]$/.test(t)).at(-1)")
with jeu(port=8191) as p:
    p.evaluate("Moteur.enregistrerDictee({numero:'14',theme:'Essai',dateControle:Jour.plus(2),entrees:'un navire, une boussole, ramer, profond, un cordage, salé, un tonneau, naviguer'.split(', ').map(t=>Fiche.entree(t))}).then(()=>Jeu.accueil())");p.wait_for_timeout(300);p.click('[data-a=tout]');H=[]
    for i in range(40):
        p.wait_for_timeout(200)
        if p.locator('button:has-text("Retour en ville")').count():break
        if p.locator('.saisie').count():
            c=p.inner_text('.consigne');m=dern(p);H.append((c[:12],cpt(p)))
            lettres(p,m[:-1]+'q' if len(H)==2 or len(H)==3 and 0 else m);p.click('[data-f=ok]')
        elif p.locator('[data-suite]:visible').count():
            if p.locator('.revoir').count():H.append(('correction',cpt(p)));p.screenshot(path=V+'co1.png')
            suite(p)
    [print('  ',h) for h in H];print('   fin :',p.locator('.feuille .exemple').first.inner_text());
    ok('somme toujours égale à 8',all(sum(int(x.split()[0]) for x in h[1][:3])==8 for h in H if h[1]))
    suite(p);p.wait_for_selector('.bureau')
    p.evaluate("void Jeu.dictee(Moteur.dictees().find(d=>d.numero==='14').entrees.slice(0,4),{type:'dictee',titre:'Dictée 14'})");D=[]
    for i in range(4):
        p.wait_for_selector('.saisie');p.wait_for_timeout(220);D.append(cpt(p));m=dern(p);lettres(p,m[:-1]+'q' if i<2 else m);p.click('[data-f=ok]');p.wait_for_timeout(120)
    p.wait_for_selector('h1');D.append(cpt(p));p.screenshot(path=V+'co2.png');suite(p);p.wait_for_timeout(200);D.append(cpt(p));suite(p);p.wait_for_timeout(200);lettres(p,dern(p));p.click('[data-f=ok]');p.wait_for_timeout(250);D.append(cpt(p));[print('   dictée',x) for x in D]
    p.evaluate("Jeu.accueil()");p.evaluate("Moteur.enregistrerDictee({numero:'15',theme:'Suite',dateControle:Jour.plus(1),entrees:['un phare','une ancre','le pont'].map(t=>Fiche.entree(t))}).then(()=>Jeu.accueil())");p.wait_for_timeout(300);p.screenshot(path=V+'co3.png');p.set_viewport_size({'width':800,'height':1280});p.click('[data-a=tout]');p.wait_for_timeout(300);p.screenshot(path=V+'co4.png')
