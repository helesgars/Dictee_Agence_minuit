from partie import *
with jeu() as p:
    p.wait_for_timeout(300);p.screenshot(path=V+'a0.png')
    p.click('[data-a=apprendre]');partie(p,{'une tapisserie':'une tapiserie'},'a')
    print(p.evaluate("({p:Moteur.profil(),j:Donnees.tous('journal'),m:Donnees.tous('mots').filter(m=>m.vus)})"))
    p.click('[data-a=dictee]');p.wait_for_timeout(100);p.screenshot(path=V+'d0.png');p.click("[data-p=\"0\"]:not([data-papier])")
    partie(p,{'une façon':'un facon','un mètre':'un maitre','le siècle':'le sciecle','un Français':'un français'},'d')
    print(p.evaluate("Donnees.tous('mots').filter(m=>m.rates).map(m=>[m.cle,m.erreurs,m.boite,m.prochaine])"))
