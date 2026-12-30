from partie import *
import itertools
for a,b in [('soldat','solda'),('mais','mes')]: pass
with jeu(port=8126) as p:
    print(p.evaluate("[['soldat','solda'],['mais','mes'],['mur','mûr'],['petit','peti'],['chat','cha']].map(([a,b])=>Moteur.analyserMot(a,b,'nom').type)"))
    # captures de la correction
    p.evaluate("void Jeu.dictee(Moteur.dictees().find(d=>d.numero==='9').entrees.slice(0,3),{type:'dictee',titre:'Dictée 9',dictee:'graine-9'})")
    for t in ['une tapiserie','la sciecle','une fresque']:
        p.wait_for_selector('.saisie');p.wait_for_timeout(200);lettres(p,t);p.click('[data-f=ok]');p.wait_for_timeout(150)
    p.wait_for_selector('h1');suite(p);p.wait_for_timeout(200);p.screenshot(path=V+'c1.png');suite(p);p.wait_for_timeout(200);lettres(p,'une tapisserie');p.click('[data-f=ok]');p.wait_for_timeout(200);p.screenshot(path=V+'c2.png')
    # toutes les touches du clavier
    suite(p);p.wait_for_selector('.saisie');p.wait_for_timeout(100);K="éèêëàâçîïôùûœ'-";lettres(p,K);r1=p.inner_text('.saisie')
    [p.click('[data-f=eff]') for _ in K];lettres(p,'Écœurant');print('clavier',r1==K,p.inner_text('.saisie'))
    # débordements, tous écrans, plusieurs tailles
    for w,h in [(1280,800),(1333,690),(800,1280),(800,1130),(412,840)]:
        p.set_viewport_size({'width':w,'height':h});pb=[]
        def verif(n):
            p.wait_for_timeout(120)
            r=p.evaluate("""()=>{const W=innerWidth,H=innerHeight,o=[];if(document.documentElement.scrollWidth>W+1)o.push('largeur '+document.documentElement.scrollWidth);const f=document.querySelector('.feuille');if(f&&f.scrollHeight>f.clientHeight+2)o.push('feuille défile '+(f.scrollHeight-f.clientHeight));if(document.querySelector('.jeu')&&document.documentElement.scrollHeight>H+2)o.push('page '+(document.documentElement.scrollHeight-H));for(const b of document.querySelectorAll('button,.saisie')){const r=b.getBoundingClientRect();if(r.width&&(r.height<44||r.width<26)&&!b.closest('.ville'))o.push('petit '+(b.textContent||b.ariaLabel).trim().slice(0,12)+' '+r.width.toFixed(0)+'x'+r.height.toFixed(0))}return [...new Set(o)].slice(0,4)}""")
            if r:pb.append((n,r))
        p.evaluate("Jeu.accueil()");verif('accueil');p.screenshot(path=V+f'e-{w}x{h}-0.png')
        for m,l in (("['conquérant','apercevoir','équipé']",0),):
            p.evaluate("(m)=>{const d=Moteur.dictees().find(d=>d.numero==='9');document.querySelector('[data-a=apprendre]')?.click()}",0);verif('découvrir');
        p.evaluate("void Jeu.dictee(Moteur.dictees().find(d=>d.numero==='9').entrees.filter(e=>/conqu|aujourd|précieux/.test(e.formes[0].mot)),{type:'dictee',titre:'Dictée 9'})");p.wait_for_timeout(200);verif('dictée');p.screenshot(path=V+f'e-{w}x{h}-1.png')
        n=p.evaluate("1")
        for t in range(4):
            if p.locator('.saisie').count():lettres(p,'xx');p.click('[data-f=ok]');p.wait_for_timeout(100)
        suite(p);p.wait_for_timeout(120);verif('correction');p.screenshot(path=V+f'e-{w}x{h}-2.png')
        p.evaluate("Jeu.accueil()");p.click('[data-a=badges]');verif('badges');p.click('[data-retour]');p.locator('.quartier').last.dispatch_event('click');verif('quartier')
        print(w,h,pb)
