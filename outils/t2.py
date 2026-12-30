from partie import *
import json
K=3072/1659
with jeu() as p:
    p.wait_for_timeout(300);p.click('[data-a=parent]')
    for _ in range(4):p.click('[data-n="1"]')
    p.wait_for_selector('.onglets');p.wait_for_timeout(200);p.screenshot(path=V+'b1.png')
    p.click('.onglets [data-o=ajouter]')
    p.locator('[data-f]').nth(1).set_input_files('/mnt/user-data/uploads/117002bb-image.jpg')
    p.wait_for_selector('[data-lire]',timeout=60000);p.wait_for_timeout(200)
    # glisse les 4 coins avec le doigt (souris)
    s=p.evaluate("(()=>{const c=document.querySelector('.photo canvas').getBoundingClientRect();return [c.x,c.y,c.width,c.height]})()")
    W,H=1659,2212
    # photo tournée de 270° horaire : (x,y) -> (y, W-x)
    but=[(y/H,(W-x)/W) for x,y in [(1145,185),(1169,2062),(261,2110),(245,155)]]
    for (dx,dy),(bx,by) in zip([(.12,.2),(.88,.2),(.88,.8),(.12,.8)],but):
        p.mouse.move(s[0]+dx*s[2],s[1]+dy*s[3]);p.mouse.down();p.mouse.move(s[0]+bx*s[2],s[1]+by*s[3],steps=4)
        if dx==.88 and dy==.2:p.screenshot(path=V+'b2.png')
        p.mouse.up()
    p.click('[data-lire]');p.wait_for_selector('[data-ok]',timeout=60000);p.wait_for_timeout(500);p.screenshot(path=V+'b3.png')
    e=p.evaluate("[...document.querySelectorAll('.ent')].map(l=>[l.querySelector('select').value,l.querySelector('input').value])")
    F=json.load(open('fiches.json'))['9'];att=[[c,w] for c,l in F.items() for w in l.split(', ')]
    print('photo -> validation :',sum(a in e for a in att),'/',len(att),'lus',len(e),'douteux',p.locator('.ent.doute').count(), [x for x in e if x not in att])
    # mot inconnu
    p.locator('.ent input').first.fill('une tapiserie');p.wait_for_timeout(900);p.screenshot(path=V+'b4.png');print(p.locator('.prop:visible').first.inner_text())
    p.fill('[name=numero]','9');p.click('[data-ok]');p.wait_for_selector('.voile');p.click('[data-v=non]')
    for o in ['suivi','mots','sauvegarde','reglages','credits']:
        p.click(f'.onglets [data-o={o}]');p.wait_for_timeout(250);p.screenshot(path=V+f'b-{o}.png')
