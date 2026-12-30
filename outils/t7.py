from partie import *
import json,re,base64
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
W,H=1659,2212
with jeu(taille=(800,1280),port=8180) as p:
    p.context.grant_permissions(['clipboard-read','clipboard-write']);p.wait_for_timeout(300);p.click('[data-a=parent]')
    for _ in range(4):p.click('.voile [data-n="1"]')
    p.wait_for_selector('.onglets');p.click('.onglets [data-o=ajouter]');p.locator('[data-f]').nth(1).set_input_files('/mnt/user-data/uploads/735f7c29-image.jpg');p.wait_for_selector('[data-lire]',timeout=60000)
    s=p.evaluate("(()=>{const c=document.querySelector('.photo canvas').getBoundingClientRect();return [c.x,c.y,c.width,c.height]})()")
    for (dx,dy),(x,y) in zip([(.12,.2),(.88,.2),(.88,.8),(.12,.8)],[(250,120),(1300,110),(1310,605),(225,625)]):   # cadre trop haut : titre compris
        p.mouse.move(s[0]+dx*s[2],s[1]+dy*s[3]);p.mouse.down();p.mouse.move(s[0]+x/W*s[2],s[1]+y/H*s[3],steps=3);p.mouse.up()
    p.click('[data-lire]');p.wait_for_selector('[data-ok]',timeout=60000);p.wait_for_timeout(400)
    L=p.evaluate("[...document.querySelectorAll('.ent input')].map(i=>i.value)");ok('premier nom présent avec un cadre trop haut : '+L[0],L[0]=='une époque');print('   mots lus',len(L),'à vérifier',p.locator('.ent.doute').count())
    a=p.locator('.ent:has-text("accent sur la fiche")');print('   accent signalé :',a.count(),a.first.inner_text().replace('\n',' ')[-60:] if a.count() else '')
    # erreurs simulées : une correction, un oubli, un en trop, une catégorie
    p.locator('.ent input').nth(3).fill('le seigneur du lieu');p.locator('.ent [data-del]').nth(5).click();p.click('[data-plus=verbe]');p.locator('[data-cat=verbe] .ent input').last.fill('labourer');p.locator('.ent select').nth(6).select_option('adjectif')
    p.wait_for_timeout(600);p.click('[data-rap]');p.wait_for_selector('#rt');ok('rapport possible avant validation, puis retour',True);p.click('[data-ret]');p.wait_for_selector('[data-ok]');p.wait_for_timeout(300)
    p.fill('[name=numero]','20');p.click('[data-ok]');p.wait_for_selector('.voile:has-text("améliorer")');print('   ',p.inner_text('.voile .boite').split('\n')[2]);p.click('.voile [data-v=oui]')
    p.fill('#rq','Essai');p.click('[data-cop]');p.wait_for_timeout(200);t=p.evaluate("navigator.clipboard.readText()");open('/tmp/rapport.txt','w').write(t);p.screenshot(path=V+'rap.png')
    with p.expect_download() as d:p.click('[data-img]')
    d.value.save_as('/tmp/photo.jpg');print('   photo',d.value.suggested_filename);print('\n'.join(t.split('\n')[-9:]))
    ok('rapport : 5 écarts attendus',all(x in t for x in['corrigé : le seigneur => le seigneur du lieu','oublié : V:labourer','en trop :','catégorie :']))
    p.click('[data-ret]');p.click('.onglets [data-o=ajouter]');p.click('[data-lec]');p.wait_for_selector('#rt');ok('lecture retrouvée plus tard, sans la photo',p.locator('[data-img]').count()==0)
    ok('rapport et photo absents de la sauvegarde',"lectures" not in p.evaluate("Donnees.exporter().contenu.divers.map(d=>d.id).join()"))
    # rejouer la lecture à partir du rapport et de la photo
    b='data:image/jpeg;base64,'+base64.b64encode(open('/tmp/photo.jpg','rb').read()).decode();coins=json.loads(re.search(r'coins (\[.*\])',t)[1])
    r=p.evaluate("async([b,q])=>{const c=await OCR.charger(await(await fetch(b)).blob());const r=await OCR.lire(OCR.redresser(c,OCR.ajuster(c,q.map(([x,y])=>({x:x*c.width,y:y*c.height})))));return Fiche.analyser(r.lignes).map(Fiche.texte)}",[b,coins]);ok('lecture rejouée à partir du rapport : %d mots identiques sur %d'%(sum(x in L for x in r),len(L)),len(r)>=len(L)-1)
