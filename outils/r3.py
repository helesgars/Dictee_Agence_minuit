from a1 import *
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
R="JSON.parse(JSON.stringify(Moteur.profil().repaire))"
V0=lambda p,i='virgule':[o for o in p.evaluate(R)['objets'] if o['id']==i][0]
with jeu(port=8205) as p:
    er=[];p.on('pageerror',lambda e:er.append(str(e)));p.wait_for_timeout(300)
    ids=p.evaluate("Object.keys(Repaire.OBJ)")
    p.evaluate("""(async()=>{const q=Moteur.profil();q.pieces=0;q.achats={};for(const k in Repaire.OBJ)q.achats[k]='x';q.tenue={tete:'limier',ami:'souris'};Dessins.habiller(q.tenue);q.objets={12:'x'};q.repaire={mur:'nuit',sol:'parquet',objets:[]};await Donnees.garder('divers',q)})()""")
    pris=0
    for i in ids+['virgule','ami','t12']:
        p.evaluate("i=>{const r=Moteur.profil().repaire;r.objets=[{id:'virgule',x:250,y:760},{id:'ami',x:150,y:770}];if(!['virgule','ami'].includes(i)){r.objets.push({id:i,x:720,y:['mur'].includes(Repaire.OBJ[i]?.[2])?250:690})}void Repaire.ouvrir()}",i);p.wait_for_timeout(120)
        b=p.locator(f'[data-o={i}]').bounding_box();av=p.evaluate("Moteur.profil().pieces");p.mouse.click(b['x']+b['width']/2,b['y']+b['height']*.5)
        p.wait_for_timeout(2300 if i!='fusee' else 5200);t=p.inner_text('.bulle');p.screenshot(path=V+f'b-{i}.png',clip={'x':250,'y':75,'width':780,'height':520})
        if i=='fusee':p.wait_for_timeout(4500);t=p.inner_text('.bulle')
        g=p.evaluate("Moteur.profil().pieces")-av;v=V0(p);print(('   ' if t else 'VIDE ')+i,'|',t[:150].replace('\n',' '),'| +',g,'|',v.get('sur'),v.get('n'))
    ok('30 découvertes',len(p.evaluate(R)['vus'])==30);ok('aucune erreur '+str(er[:3]),not er)
    # arbre : trois places à la suite, glisser, ranger, flip
    p.evaluate("(()=>{const r=Moteur.profil().repaire;r.objets=[{id:'virgule',x:250,y:760},{id:'ami',x:150,y:770},{id:'arbre',x:800,y:740},{id:'canape',x:420,y:640}];void Repaire.ouvrir()})()");p.wait_for_timeout(150)
    clic=lambda i,fx=.5,fy=.5:(lambda b:p.mouse.click(b['x']+b['width']*fx,b['y']+b['height']*fy))(p.locator(f'[data-o={i}]').bounding_box())
    s=[]
    for k in range(4):clic('arbre',.62,.99);p.wait_for_timeout(2600);s.append((V0(p).get('n'),V0(p,'ami').get('n')));p.screenshot(path=V+f'ar{k}.png')
    ok(f'arbre : places {s}',[x[0] for x in s]==[0,1,2,0] and all(a!=b for a,b in s))
    c=p.locator('[data-o=virgule]').bounding_box();b=p.locator('[data-o=arbre]').bounding_box();x,y=b['x']+b['width']*.62,b['y']+b['height']*.98;p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-200,y,steps=5);p.mouse.up();p.wait_for_timeout(150);d=p.locator('[data-o=virgule]').bounding_box();ok('Virgule suit le meuble déplacé',abs(d['x']-c['x']+200)<8)
    c=p.locator('[data-o=virgule]').bounding_box();p.mouse.move(c['x']+c['width']/2,c['y']+c['height']*.7);p.mouse.down();h=p.locator('[data-o=canape]').bounding_box();p.mouse.move(h['x']+h['width']*.32,h['y']+h['height']*.55,steps=6);p.mouse.up();p.wait_for_timeout(500);ok('posé au doigt sur le canapé',V0(p).get('sur')=='canape');p.screenshot(path=V+'ar5.png')
    clic('canape',.06,.6);p.wait_for_timeout(2600);p.click('[data-r=range]');p.wait_for_timeout(200);v=V0(p);ok('canapé rangé : Virgule retombe au sol',not v.get('sur') and v['y']>=570)
    P=p.locator('.piece>svg').bounding_box();p.mouse.click(640,P['y']+P['height']*.96);p.wait_for_timeout(1900);ok('toucher le sol : Virgule y va',abs(V0(p)['x']-600)<40)
    clic('arbre',.62,.99);p.wait_for_timeout(300);clic('virgule');p.wait_for_timeout(200);clic('arbre',.62,.99);p.wait_for_timeout(150);p.click('[data-q]');p.wait_for_timeout(1500);ok('quitter en plein mouvement',p.locator('[data-a=repaire]').count()==1)
    p.click('[data-a=repaire]');p.wait_for_timeout(19500);v=V0(p);p.wait_for_timeout(3000);ok('vit sa vie tout seul',V0(p).get('sur')=='arbre')
    p.reload();p.wait_for_timeout(700);ok('installé après rechargement',V0(p).get('sur') in('arbre',None));ok('aucune erreur '+str(er[:3]),not er)
