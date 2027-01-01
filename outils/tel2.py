# téléphone : contexte des jeux, explication, tri des suspects, dictée, correction
from a1 import *
from tel import CHK
def mots(p,l):return p.evaluate("l=>l.map(([m,a,c])=>{const x=Biblio.expliquer(m,c,a);return [m,a,x.phrase,x.sens,!!x.porteuse]})",l)
with jeu(port=8213) as p:
    p.on('pageerror',lambda e:print('ERREUR',e));p.wait_for_timeout(300)
    for r in mots(p,[['faim','la','nom'],['fin','la','nom'],['fin','une','nom'],['seau','le','nom'],['roi','un','nom'],['boussole','la','nom'],['où','','invariable'],['tonnerre','le','nom']]):print(r)
    p.set_viewport_size({'width':360,'height':640})
    def vu(n):
        p.wait_for_timeout(350);p.screenshot(path=V+f'u-{n}.png');r=p.evaluate(CHK);r and print(n,r)
    for m,a in [('faim','la'),('fin','la'),('tonnerre','le')]:
        p.evaluate("window.__dit=[]");p.evaluate("([m,a])=>{void Arcade.jouer('ombres',{mot:m,article:a,cat:'nom',motId:m},{niveau:2})}",[m,a]);p.wait_for_timeout(1500);vu('ctx-'+m);print(p.inner_text('.contexte'),'| voix :',p.evaluate("window.__dit"))
    p.evaluate("void Jeu.accueil()");p.wait_for_timeout(200);p.click('[data-a=tout]');p.wait_for_timeout(300);p.click('[data-vu]');vu('explique')
    p.evaluate("void Jeu.accueil()");p.wait_for_timeout(200);p.evaluate("void Jeu.dictee(Moteur.dictees()[0].entrees.slice(0,2),{type:'dictee',titre:'Dictée'})")
    for i in range(2):p.wait_for_selector('.saisie');p.wait_for_timeout(250);lettres(p,'xa');p.click('[data-f=ok]');p.wait_for_timeout(200)
    vu('resultat');suite(p);vu('correction')
    p.evaluate("(async()=>{const q=Moteur.profil();q.affaires=5;await Donnees.garder('divers',q)})()");p.evaluate("void Affaires.salle()");p.wait_for_timeout(300);p.evaluate("scrollTo(0,700)");vu('salle2')
    p.evaluate("scrollTo(0,0)");p.locator('[data-a=enquete],[data-a=affaire]').first.click();vu('intro')
    p.evaluate("(()=>{const e=Affaires.TESTS;console.log(Object.keys(e||{}))})()")
