from partie import *
import json,os
NEUF={"nom":"un navire, la tempête, le gouvernail, une boussole, l'équipage, un cordage, la cargaison, un naufrage, l'horizon, une ile, le capitaine, un tonneau","verbe":"naviguer, échouer, accoster, disparaitre, ramer","adjectif":"courageux/courageuse, profond, salé, immobile","invariable":"soudainement, longtemps, au-dessous, puisque"}
html="""<body style="margin:0;background:#cfc3b2"><div id=f style="width:1500px;padding:60px;background:linear-gradient(110deg,#efe6f4,#b9aecb);transform:perspective(2600px) rotateY(7deg) rotate(1.6deg);margin:70px;font-family:'DejaVu Sans','Liberation Sans',sans-serif;font-size:31px"><h2 style="text-align:center;color:#777">Mots à apprendre pour la dictée</h2><table id=t style="border-collapse:collapse;width:100%">"""+''.join(f"<tr><td style='background:#9d97a6;width:19%;text-align:center;border-bottom:5px solid #ddd;padding:14px'><b>{n}</b></td><td style='border:2px solid #555;padding:16px 22px;line-height:1.35'>{NEUF[k]}</td></tr>" for k,n in (('nom','Noms'),('verbe','Verbes'),('adjectif','Adjectifs'),('invariable','Mots<br>invariables')))+"</table></div></body>"
def code(p):
    p.click('[data-a=parent]');p.wait_for_selector('.code')
    for _ in range(4):p.click('.voile [data-n="1"]')
    p.wait_for_selector('.onglets')
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
with jeu(port=8125) as p:
    ctx=p.context
    # données d'un « autre jeu » sur la même origine
    p.evaluate("(async()=>{const c=await caches.open('kpop-academy-v3');await c.put('x',new Response('1'));localStorage.setItem('kpop','1');await new Promise(r=>{const q=indexedDB.open('kpop',1);q.onsuccess=()=>{q.result.close();r()}})})()")
    q=ctx.new_page();q.set_viewport_size({'width':1800,'height':1300});q.set_content(html);q.screenshot(path='/tmp/neuve.jpg',type='jpeg',quality=80)
    coins=q.evaluate("""()=>{const t=document.getElementById('t'),r=[];for(const[x,y]of[[0,0],[1,0],[1,1],[0,1]]){const d=document.createElement('i');d.style.cssText=`position:absolute;width:0;height:0;left:${60+x*1500}px;top:${t.offsetTop+y*t.offsetHeight}px`;document.getElementById('f').append(d);const b=d.getBoundingClientRect();r.push([b.x,b.y])}return r}""");q.close()
    p.wait_for_function("HorsLigne.texte().startsWith('Prêt')",timeout=60000);ok('mode hors ligne installé',True)
    # ---- réseau coupé : serveur arrêté ET contexte hors ligne
    p.srv.terminate();p.srv.wait();ctx.set_offline(True);p.reload();p.wait_for_selector('.bureau');ok('redémarrage sans réseau',True)
    code(p);p.click('.onglets [data-o=ajouter]');p.locator('[data-f]').nth(1).set_input_files('/tmp/neuve.jpg');p.wait_for_selector('[data-lire]',timeout=60000)
    s=p.evaluate("(()=>{const c=document.querySelector('.photo canvas').getBoundingClientRect();return [c.x,c.y,c.width,c.height]})()")
    for (dx,dy),(x,y) in zip([(.12,.2),(.88,.2),(.88,.8),(.12,.8)],coins):
        p.mouse.move(s[0]+dx*s[2],s[1]+dy*s[3]);p.mouse.down();p.mouse.move(s[0]+x/1800*s[2],s[1]+y/1300*s[3],steps=4);p.mouse.up()
    p.click('[data-lire]');p.wait_for_selector('[data-ok]',timeout=60000);p.wait_for_timeout(400);p.screenshot(path=V+'n1.png')
    e=p.evaluate("[...document.querySelectorAll('.ent')].map(l=>[l.querySelector('select').value,l.querySelector('input').value])");att=[[c,w] for c,l in NEUF.items() for w in l.split(', ')]
    print('   fiche inédite, sans réseau :',sum(a in e for a in att),'/',len(att),[x for x in e if x not in att],'douteux',p.locator('.ent.doute').count())
    p.reload();p.wait_for_selector('.bureau');code(p);ok('brouillon de validation gardé après rechargement',p.locator('.alerte:has-text("en attente")').count()==1);p.click('[data-rep]');p.wait_for_selector('[data-ok]')
    p.fill('[name=numero]','10');p.fill('[name=theme]','Un voyage en mer');p.click('[data-ok]');p.wait_for_selector('h2:has-text("Dictée 10")')
    print('   niveaux :',p.evaluate("(()=>{const d=Moteur.dictees().find(d=>d.numero==='10'),n={};for(const c of Moteur.cartes(d.entrees)){const x=Biblio.expliquer(c.mot,c.cat);(n[x.niveau]??=[]).push(c.mot+(x.niveau===2?' : '+x.texte:''))}return n})()"))
    p.click('[data-sortir]');p.wait_for_selector('.bureau');p.screenshot(path=V+'n2.png');ok('la dictée 10 devient l\'enquête en cours','Un voyage en mer' in p.inner_text('.mission'))
    p.click('[data-a=apprendre]');partie(p,{'un navire':'un navir','la tempête':'la tempete'},'n');ok('mission jouée hors ligne',True)
    p.evaluate("void Jeu.dictee(Moteur.dictees().find(d=>d.numero==='10').entrees,{type:'dictee',entiere:true,titre:'Dictée 10',dictee:Moteur.dictees().find(d=>d.numero==='10').id})");partie(p,{"l'horizon":"l'orizon",'le gouvernail':'le gouvernaille','disparaitre':'disparaître','une ile':'une île','courageuse':'courageux'},maxi=300)
    print('   erreurs classées :',p.evaluate("Donnees.tous('mots').filter(m=>m.rates).map(m=>[m.cle,m.erreurs])"))
    # ---- plusieurs jours
    for j,d in enumerate(['2026-12-30','2027-01-02','2027-01-10','2027-01-25']):
        p.evaluate("""d=>{const R=window.R0||(window.R0=Date);const base=new R(d+'T17:00:00').getTime()-R.now();window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+base)}static now(){return R.now()+base}}}""",d)
        n=p.evaluate("(async()=>{const l=Moteur.dus();for(const m of l)await Moteur.noter(m.id,true,{revision:true});await Moteur.verifierBadges();const c={};for(const m of Donnees.tous('mots')){const s=Moteur.statut(m);c[s]=(c[s]||0)+1}return [l.length,c,Moteur.profil().indices]})()");print('  ',d,'révisés',n)
    p.evaluate("Jeu.accueil()");p.wait_for_timeout(300);p.screenshot(path=V+'n3.png');p.click('[data-a=carnet]');p.wait_for_timeout(200);p.screenshot(path=V+'n4.png');p.click('[data-retour]');p.click('[data-a=badges]');p.screenshot(path=V+'n5.png');p.click('[data-retour]')
    # ---- sauvegarde
    p.evaluate("Donnees.garder('perso',{id:'navire',texte:'Ma note',phrase:''})");code(p);p.click('.onglets [data-o=sauvegarde]')
    with p.expect_download() as dl:p.click('[data-exp]')
    dl.value.save_as('/tmp/s.json');S=json.load(open('/tmp/s.json'));print('   fichier',dl.value.suggested_filename,os.path.getsize('/tmp/s.json')//1024,'Ko')
    photo=lambda:p.evaluate("JSON.stringify([Donnees.exporter().contenu.dictees,Donnees.exporter().contenu.mots,Donnees.exporter().contenu.perso,Moteur.profil().xp,Moteur.profil().badges])");av=photo()
    def importer(f,*b):
        p.set_input_files('#imp',f);p.wait_for_selector('.voile');t=p.inner_text('.voile')
        for x in b:p.click(f'.voile [data-v={x}]');p.wait_for_timeout(250)
        return t
    # tablette vierge
    p.evaluate("(async()=>{await Donnees.remplacer({contenu:{dictees:[],mots:[],perso:[],journal:[],divers:[]}});Jeu.accueil()})()");p.wait_for_timeout(200);p.click('[data-a=parent]');p.wait_for_timeout(200);
    [p.click('.voile [data-n="1"]') for _ in range(4)] if p.locator('.voile .code').count() else None
    p.wait_for_selector('.onglets');p.click('.onglets [data-o=sauvegarde]');t=importer('/tmp/s.json','rem','oui');print('   ',t.split('Fusionner')[0].replace('\n',' ')[:190]);ok('remplacer : tout est revenu',photo()==av)
    p.click('.onglets [data-o=sauvegarde]');importer('/tmp/s.json','fus');ok('fusionner avec soi-même : rien ne change',json.loads(photo())[0:3]==json.loads(av)[0:3])
    S0=json.loads(json.dumps(S));S0.pop('version');[o.pop('modifie',None) for t in S0['contenu'].values() for o in t];m=S0['contenu']['mots'][0];m['id']='autre-id';[e.__setitem__('motId','autre-id') for d in S0['contenu']['dictees'] for e in d['entrees'] if e['motId']==S['contenu']['mots'][0]['id']];json.dump(S0,open('/tmp/s0.json','w'))
    p.click('.onglets [data-o=sauvegarde]');importer('/tmp/s0.json','fus');ok('ancien format migré, sans doublon',p.evaluate("Donnees.tous('mots').length===new Set(Donnees.tous('mots').map(m=>m.cle)).size && Donnees.tous('dictees').every(d=>d.entrees.every(e=>Moteur.mot(e.motId)))"))
    open('/tmp/x.json','w').write('{"a":1}');p.click('.onglets [data-o=sauvegarde]');t=importer('/tmp/x.json','x');ok('mauvais fichier refusé','pas une sauvegarde' in t)
    ok('autre jeu intact',p.evaluate("(async()=>(await caches.has('kpop-academy-v3'))&&localStorage.kpop==='1'&&(await indexedDB.databases()).some(d=>d.name==='kpop'))()"))
    # ---- analyse
    C=[('façon','facon','nom','accent'),('soldat','solda','nom','muette'),('couronne','courone','nom','double'),('traverser','traversser','verbe','double'),('mais','mes','invariable','homophone'),('mètre','mettre','nom','homophone'),('même','meme','invariable','accent'),('Français','français','nom','majuscule'),('maitre','maître','nom','fiche'),('mur','mûr','nom','homophone'),('équipé','équiper','adjectif','accord'),('siècle','siecle','nom','accent'),('trône','trone','nom','accent'),('histoire','istoire','nom','muette'),('précieuse','précieux','adjectif','accord'),('technique','tecnique','nom','son'),('tapisserie','','nom','vide'),('paysan','peisan','nom','son'),('dans','dents','invariable','homophone')]
    for a,b,c,t in C:
        r=p.evaluate("([a,b,c])=>{const r=Moteur.analyserMot(a,b,c);return [r.type,r.bonnes,r.total,Moteur.conseil(r,{mot:a})]}",[a,b,c]);print('  ','=' if r[0]==t else '≠ attendu '+t,a,'/',b,r)
    for s_,x in [("un façon","façon"),("l histoire","histoire"),("lhistoire","histoire"),("façon","façon"),("une façon","façon")]:
        print('   ',s_,p.evaluate("([s,m])=>{const r=Moteur.analyserReponse({article:m==='histoire'?\"l'\":'une',mot:m,cat:'nom'},s);return [r.mot.juste,r.article.juste]}",[s_,x]))
