from partie import *
SAUTE="""()=>{const t=Arcade.test,{chat,lampions,saut,toitures,api}=t;if(window.__b)clearInterval(window.__b);let der=0;window.__b=setInterval(()=>{if(api.m.fini){clearInterval(window.__b);return}
 const n=performance.now(),l=lampions.find(l=>!l.pris&&!l.eteint&&l.bon&&l.x>chat.x-10);const r=toitures.find(r=>chat.x>=r.x&&chat.x<=r.x+r.l);
 if(r&&chat.sol&&r.x+r.l-chat.x<34){saut();der=n;return}
 if(l){const d=l.x-chat.x,h=(chat.y-34)-l.y; if(d<190&&d>0&&chat.sol&&h>70){saut();der=n} else if(!chat.sol&&chat.sauts<2&&h>60&&d<120&&n-der>230){saut();der=n}}
},12)}"""
def arcade(p,n=''):
    """joue un mini-jeu tout seul"""
    p.wait_for_selector('.arcade');p.wait_for_timeout(700)
    ty=p.evaluate("Arcade.test.type||''")
    if ty=='musee':
        g='musee';p.wait_for_timeout(500);p.screenshot(path=V+f'j-musee{n}.png');p.evaluate("""()=>{const T=Arcade.test;window.__vu=0;window.__b=setInterval(()=>{if(T.api.m.fini)return clearInterval(window.__b);const l=T.lettres.find(l=>l.bon);if(l)T.va(l.x,l.y)},60)}""")
    elif ty=='pelote':
        g='pelote';p.wait_for_timeout(500);p.screenshot(path=V+f'j-pelote{n}.png');p.evaluate("""()=>{const T=Arcade.test;window.__b=setInterval(()=>{if(T.api.m.fini)return clearInterval(window.__b);if(T.balles.length)return;const b=T.ballons.find(b=>b.bon),[x,y]=T.base();if(!b)return;const Y=T.Y(b),autres=T.ballons.filter(o=>o!==b);
          for(let vy=-1050;vy<=-560;vy+=70)for(let vx=-700;vx<=700;vx+=35){const q={x,y,vx,vy};let ok=0;for(let k=0;k<130;k++){T.vole(q,.0167);const tt=k*.0167;if(autres.some(o=>Math.hypot(o.x+o.v*tt-q.x,T.Y(o)-q.y)<64))break;if(Math.hypot(b.x+b.v*tt-q.x,Y-q.y)<34){ok=1;break}if(q.y>y+20)break}if(ok){T.lance({vx,vy});return}}},150)}""")
    elif p.locator('.aire canvas').count():
        p.evaluate(SAUTE);p.wait_for_timeout(2500);p.screenshot(path=V+f'j-toits{n}.png');g='toits'
    elif p.locator('.facade').count():
        g='ombres';p.evaluate("""()=>{const{etat,F,api}=Arcade.test;window.__b=setInterval(()=>{if(api.m.fini||!document.querySelector('.facade'))return clearInterval(window.__b);const i=etat.findIndex(e=>e&&e.l===api.m.lettre);if(i>=0)F[i].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))},500)}""");p.wait_for_timeout(1500);p.screenshot(path=V+f'j-ombres{n}.png')
    else:
        g='coffre';p.wait_for_timeout(300);p.screenshot(path=V+f'j-coffre{n}.png');p.evaluate("""()=>{const t=Arcade.test;window.__b=setInterval(()=>{if(t.api.m.fini)return clearInterval(window.__b);if(t.lettre===t.api.m.lettre)t.stop()},16)}""")
    import time;t0=time.time()
    p.evaluate('window.__moi=Arcade.test')
    while p.locator('.arcade').count() and not p.locator('.voile').count() and p.evaluate('window.__moi===Arcade.test') and time.time()-t0<120:p.wait_for_timeout(200)
    print('   ',g,'fini en',round(time.time()-t0),'s, fautes',p.evaluate("window.__moi.api.m.fautes"));assert p.evaluate('window.__moi.api.m.fini')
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
        for a in['melon','rondes','cape','roux']:
            if a=='roux':p.click('[data-ray=pelages]')
            p.click(f'[data-art={a}]');p.click('.voile [data-v=oui]');p.wait_for_timeout(200)
        p.screenshot(path=V+'k3.png');p.click('[data-retour]');p.click('[data-a=musee]');p.wait_for_timeout(100);p.screenshot(path=V+'k4.png');p.click('[data-retour]')
        p.evaluate("(()=>{const q=Moteur.profil();q.affaires=5;Donnees.garder('divers',q)})()");p.wait_for_timeout(100);p.evaluate('void Affaires.salle()');p.wait_for_timeout(250)
        for j in['toits','ombres','coffre','musee','pelote']:
            p.click(f'[data-jeu={j}]')
            for _ in range(3):
                p.wait_for_timeout(200)
                if p.locator('[data-suite]:visible').count():p.click('[data-suite]:visible')
                arcade(p,'-3')
            p.wait_for_timeout(200);p.screenshot(path=V+f'fin-{j}.png');p.click('.voile [data-v=non]');p.wait_for_timeout(200)
        p.wait_for_timeout(3000);p.screenshot(path=V+'k6.png',full_page=True);p.click('[data-a=retour]');p.wait_for_timeout(300);p.screenshot(path=V+'k5.png');print(p.evaluate('JSON.stringify([Affaires.defis(),Moteur.profil().etoiles,Moteur.profil().joues])'));print('voix de secours utilisée :',p.evaluate("window.__sys"))
