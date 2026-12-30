from a1 import *
with jeu(port=8196) as p:
    p.wait_for_timeout(300)
    for k in range(5):
        p.evaluate("void Arcade.jouer('toits',{mot:'extraordinaire',article:'',motId:'x'},{niveau:5})");p.wait_for_timeout(600);p.evaluate(SAUTE)
        p.wait_for_timeout(2600);p.screenshot(path=V+f'amb{k}.png')
        print(p.evaluate("new Promise(r=>{let n=0,a=performance.now();const f=()=>{n++;const d=performance.now()-a;d>3000?r(Math.round(n/d*1000)+' images/s'):requestAnimationFrame(f)};f()})"))
