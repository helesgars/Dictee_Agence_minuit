from partie import *
SAUTE="""()=>{const t=Arcade.test,{chat,lampions,saut,toitures,api}=t;if(window.__b)clearInterval(window.__b);let der=0;window.__b=setInterval(()=>{if(api.m.fini){clearInterval(window.__b);return}
 const n=performance.now(),l=lampions.find(l=>!l.pris&&!l.eteint&&l.bon&&l.x>chat.x-10);const r=toitures.find(r=>chat.x>=r.x&&chat.x<=r.x+r.l);
 if(r&&chat.sol&&r.x+r.l-chat.x<34){saut();der=n;return}
 if(l){const d=l.x-chat.x,h=(chat.y-34)-l.y; if(d<190&&d>0&&chat.sol&&h>70){saut();der=n} else if(!chat.sol&&chat.sauts<2&&h>60&&d<120&&n-der>230){saut();der=n}}
},12)}"""
def arcade(p,n=''):
    """joue un mini-jeu tout seul"""
    p.wait_for_selector('.arcade');p.wait_for_timeout(700)
    if p.locator('.aire canvas').count():
        p.evaluate(SAUTE);p.wait_for_timeout(2500);p.screenshot(path=V+f'j-toits{n}.png');g='toits'
    elif p.locator('.facade').count():
        g='ombres';p.evaluate("""()=>{const{etat,F,api}=Arcade.test;window.__b=setInterval(()=>{if(api.m.fini||!document.querySelector('.facade'))return clearInterval(window.__b);const i=etat.findIndex(e=>e&&e.l===api.m.lettre);if(i>=0)F[i].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))},500)}""");p.wait_for_timeout(1500);p.screenshot(path=V+f'j-ombres{n}.png')
    else:
        g='coffre';p.wait_for_timeout(300);p.screenshot(path=V+f'j-coffre{n}.png');p.evaluate("""()=>{const t=Arcade.test;window.__b=setInterval(()=>{if(t.api.m.fini)return clearInterval(window.__b);if(t.lettre===t.api.m.lettre)t.stop()},16)}""")
    import time;t0=time.time()
    while p.locator('.arcade').count() and time.time()-t0<120:p.wait_for_timeout(200)
    print('   ',g,'fini en',round(time.time()-t0),'s, fautes',p.evaluate("Arcade.test.api.m.fautes"));assert not p.locator('.arcade').count()
def affaire(p,n=''):
    k=0
    while True:
        p.wait_for_timeout(250);k+=1;assert k<90
        if p.locator('[data-go]').count():p.screenshot(path=V+f'k-intro{n}.png');p.click('[data-go]')
        elif p.locator('.arcade').count():arcade(p,n)
        elif p.locator('.tri').count():
            if p.locator('[data-s]:not([disabled])').count():
                p.screenshot(path=V+f'k-tri{n}.png')
                for i in p.evaluate("(()=>{const a=Donnees.un('divers','affaire'),[c,v]=Affaires.TESTS[a.indices[a.etape]];return a.suspects.map((s,i)=>i).filter(i=>!a.elimines.includes(i)&&a.suspects[i][c]!==v)})()"):p.click(f'[data-s="{i}"]')
                p.screenshot(path=V+f'k-tri2{n}.png');p.click('[data-ok]');p.wait_for_timeout(800)
            else:p.screenshot(path=V+f'k-accuse{n}.png');p.click('[data-ok]')
        elif p.locator('.arrestation').count():p.wait_for_timeout(600);p.screenshot(path=V+f'k-arrest{n}.png');p.click('[data-ok]')
        elif p.locator('.saisie').count():
            p.wait_for_timeout(150);lettres(p,p.evaluate("window.__dit.filter(t=>!/[.!?:]$/.test(t)).at(-1)"));p.click('[data-f=ok]')
        elif p.locator('.une').count():return
        elif p.locator('[data-suite]:visible').count():p.click('[data-suite]:visible')
if __name__=='__main__':
    with jeu(port=8131) as p:
        p.wait_for_timeout(300);p.screenshot(path=V+'k0.png');p.click('[data-a=jouer]');p.wait_for_timeout(200);p.screenshot(path=V+'k1.png')
        p.click('[data-a=affaire]');affaire(p);print(p.evaluate("(({pieces,objets,affaires,xp,badges})=>({pieces,objets,affaires,xp,badges}))(Moteur.profil())"))
        p.click('[data-a=affaire]');affaire(p,'-2')
        p.click('[data-a=boutique]');p.wait_for_timeout(150);p.screenshot(path=V+'k2.png');p.evaluate("(()=>{const q=Moteur.profil();q.pieces=900;Donnees.garder('divers',q)})()")
        for a in['melon','rondes','cape','roux']:p.click(f'[data-art={a}]');p.wait_for_timeout(120)
        p.screenshot(path=V+'k3.png');p.click('[data-retour]');p.click('[data-a=musee]');p.wait_for_timeout(100);p.screenshot(path=V+'k4.png');p.click('[data-retour]')
        for j in['toits','ombres','coffre']:
            p.click(f'[data-jeu={j}]')
            for _ in range(3):
                p.wait_for_timeout(200)
                if p.locator('[data-suite]:visible').count():p.click('[data-suite]:visible')
                arcade(p,'-3')
            p.click('.voile [data-v=non]')
        p.click('[data-a=retour]');p.wait_for_timeout(300);p.screenshot(path=V+'k5.png');print('voix de secours utilisée :',p.evaluate("window.__sys"))
