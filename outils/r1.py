from a1 import *
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
P="(({pieces,achats,tenue,repaire})=>({pieces,achats,tenue,repaire}))(Moteur.profil())"
with jeu(port=8201) as p:
    p.on('pageerror',lambda e:print('ERREUR',e));p.wait_for_timeout(300)
    p.evaluate("(async()=>{const q=Moteur.profil();q.pieces=300;q.affaires=4;q.objets={3:'x',7:'x',12:'x'};q.achats={melon:'x',cape:'x'};q.tenue={tete:'melon',cou:'cape'};await Donnees.garder('divers',q);Dessins.habiller(q.tenue)})()")
    p.evaluate("void Affaires.salle()");p.wait_for_timeout(300);p.screenshot(path=V+'r0.png',full_page=True)
    p.click('[data-a=repaire]');p.wait_for_timeout(200);p.click('[data-t=fusee]');p.wait_for_timeout(100);ok('trop cher : rien acheté',p.evaluate(P)['pieces']==300)
    p.click('[data-t=canape]');p.click('.voile [data-v=non]');p.wait_for_timeout(100);ok('refus : rien acheté',p.evaluate(P)['pieces']==300)
    p.click('[data-t=canape]');p.wait_for_timeout(100);p.screenshot(path=V+'r1.png');p.click('.voile [data-v=oui]');p.wait_for_timeout(250);d=p.evaluate(P);ok('canapé acheté et posé',d['pieces']==160 and any(o['id']=='canape' for o in d['repaire']['objets']))
    def glisse(i,dx,dy):
        b=p.locator(f'[data-o={i}]').bounding_box();x,y=b['x']+b['width']/2,b['y']+b['height']*.6;p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y+dy,steps=6);p.mouse.up();p.wait_for_timeout(120)
    a=[o for o in p.evaluate(P)['repaire']['objets'] if o['id']=='canape'][0];glisse('canape',-120,20);b=[o for o in p.evaluate(P)['repaire']['objets'] if o['id']=='canape'][0];ok('déplacé au doigt',b['x']<a['x']-60)
    glisse('canape',0,-900);b=[o for o in p.evaluate(P)['repaire']['objets'] if o['id']=='canape'][0];ok('un meuble reste au sol',b['y']>=570)
    p.click('[data-r=tourne]');p.click('[data-r=range]');p.wait_for_timeout(100);ok('rangé, toujours à elle',not any(o['id']=='canape' for o in p.evaluate(P)['repaire']['objets']) and 'canape' in p.evaluate(P)['achats'])
    p.click('[data-t=canape]');p.wait_for_timeout(150);ok('reposé sans repayer',p.evaluate(P)['pieces']==160)
    p.click('[data-g=trophees]');p.click('[data-t=t7]');p.click('[data-g=fonds]');p.click('[data-t="mur:briques"]');p.click('.voile [data-v=oui]');p.wait_for_timeout(150);d=p.evaluate(P);ok('mur acheté',d['repaire']['mur']=='briques' and d['pieces']==80)
    p.click('[data-q]');p.wait_for_timeout(200);p.click('[data-a=boutique]');p.wait_for_timeout(100);p.click('[data-ray=amis]');p.click('[data-art=souris]');p.click('.voile [data-v=oui]');p.wait_for_timeout(200);d=p.evaluate(P);ok('compagnon acheté et présent, tenue gardée',d['tenue']=={'tete':'melon','cou':'cape','ami':'souris'} and d['pieces']==0);p.screenshot(path=V+'r2.png',full_page=True)
    p.evaluate("(async()=>{const q=Moteur.profil();q.pieces=9999;for(const s of Affaires.SHOP)q.achats[s[0]]='x';for(const k in Repaire.OBJ)q.achats[k]='x';await Donnees.garder('divers',q)})()")
    p.click('[data-ray=habits]');p.wait_for_timeout(100);p.screenshot(path=V+'r3.png',full_page=True);p.click('[data-ray=pelages]');p.screenshot(path=V+'r3b.png',full_page=True);p.click('[data-ray=jeux]');p.wait_for_timeout(100);p.screenshot(path=V+'r4.png',full_page=True)
    p.evaluate("""(async()=>{const q=Moteur.profil();q.tenue={tete:'limier',cou:'ailes',ami:'dragon',pelote:'arc',trainee:'etoiles',parapluie:'pasteque',pelage:'tigre'};Dessins.habiller(q.tenue);q.repaire={mur:'etoiles',sol:'parquet',objets:[['fenetre',200,170],['enseigne',560,90],['horloge',760,170],['guirlande',930,60],['etagere',960,220],['cheminee',520,585],['biblio',990,590],['tapis',600,740],['canape',240,680],['aquarium',760,620],['arbre',1090,780],['lampe',70,600],['gamelle',430,775],['telescope',330,600],['t12',850,300]].map(([id,x,y])=>({id,x,y}))};await Donnees.garder('divers',q);void Repaire.ouvrir()})()""")
    p.wait_for_timeout(300);p.screenshot(path=V+'r5.png');b=p.locator('[data-o=lampe]').bounding_box();p.mouse.click(b['x']+b['width']/2,b['y']+30);p.wait_for_timeout(600);p.screenshot(path=V+'r6.png')
    for k,(w,h) in enumerate([(800,1280),(390,780),(844,390)]):p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(200);p.screenshot(path=V+f'r7{k}.png')
    p.set_viewport_size({'width':1280,'height':800})
    for i,j in enumerate(['toits','musee','pelote']):
        p.evaluate("g=>{void Arcade.jouer(g,{mot:'extraordinaire',article:'',motId:'x'},{niveau:5})}",j);p.wait_for_timeout(700)
        if j=='toits':p.evaluate(SAUTE);p.wait_for_timeout(2600);p.screenshot(path=V+'r80.png');p.evaluate("(()=>{clearInterval(window.__b);const c=Arcade.test.chat;c.y=-40;c.vy=60;c.parapluie=1;c.sol=false})()");p.wait_for_timeout(1500);p.screenshot(path=V+'r81.png')
        elif j=='musee':
            q=p.evaluate("(()=>{const l=Arcade.test.lettres.find(l=>l.bon);Arcade.test.va(l.x,l.y)})()");p.wait_for_timeout(900);p.screenshot(path=V+'r82.png')
        else:p.mouse.move(640,500);p.mouse.down();p.mouse.move(700,640,steps=4);p.mouse.up();p.wait_for_timeout(350);p.screenshot(path=V+'r83.png')
