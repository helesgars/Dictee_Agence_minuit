from a1 import *
with jeu(taille=(800,1280),port=8134) as p:
    p.evaluate("void Arcade.jouer('toits',Moteur.cartes([Moteur.dictees()[2].entrees[0]])[0],{niveau:1})");p.wait_for_timeout(2400);p.evaluate("Arcade.test.saut()");p.wait_for_timeout(250);p.screenshot(path=V+'r1.png')
    p.evaluate("document.getElementById('app').innerHTML='<div class=nuit><main class=tri><div class=suspects>'+Affaires.enquete().suspects.map(s=>'<button>'+Dessins.suspect({...s,long:false,chapeau:['melon','beret','haut'][Math.random()*3|0]})+'<b>'+s.cheveux+'</b></button>').join('')+'</div></main></div>'");p.wait_for_timeout(200);p.screenshot(path=V+'r2.png')
