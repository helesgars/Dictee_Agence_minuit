from a1 import *
ok=lambda n,v:print(('OK  ' if v else 'ECHEC ')+n)
L="([g,w])=>{void Arcade.jouer(g,{mot:w,article:'',motId:'x'},{niveau:2})}"
with jeu(port=8209) as p:
    p.wait_for_timeout(300);or_=lambda:p.evaluate("[...document.querySelectorAll('.fen')].filter(f=>f.getAttribute('aria-label')==='Souris dorée').length")
    p.evaluate(L,['ombres','naviguer']);p.wait_for_timeout(500);n=0
    for i in range(80):p.wait_for_timeout(250);n+=or_()
    ok(f'20 s d attente : souris vues {n}',n==0)
    v=0;f=0
    for i in range(200):
        l=p.evaluate("Arcade.test?.api?.m.lettre");b=p.locator(f'.fen.ouv[aria-label="Lettre {l}"]')
        if v<2 and b.count():
            try:b.first.click(timeout=300);v+=1
            except Exception:pass
        p.wait_for_timeout(120)
        if v>=2 and or_():f=1;break
    ok('une souris après deux bonnes lettres',f==1);p.evaluate("document.querySelector('#app').innerHTML=''")
    p.evaluate(L,['pelote','naviguer']);p.wait_for_timeout(16000);ok('pas de ballon doré en attendant',not p.evaluate("Arcade.test.ballons.some(b=>b.or)"))
    p.evaluate("(()=>{const m=Arcade.test.api.m;})()");p.evaluate("document.querySelector('#app').innerHTML=''")
