# parcours de tous les écrans en tailles de téléphone : débordements, boutons trop petits, captures
from a1 import *
import sys
TAILLES=[(360,640),(390,760),(412,820),(760,360)]
CHK="""()=>{const W=innerWidth,r=[];if(document.documentElement.scrollWidth>W+1)r.push('DÉBORDE '+document.documentElement.scrollWidth);
for(const e of document.querySelectorAll('button,input,h1,h2,.mot,.saisie')){const b=e.getBoundingClientRect();if(!b.width||e.closest('.liste,.tiroir nav'))continue;if(b.right>W+1||b.left<-1)r.push('hors écran '+(e.className||e.tagName)+' '+e.textContent.trim().slice(0,20));if(e.tagName==='BUTTON'&&(b.height<36||b.width<26))r.push('petit '+e.textContent.trim().slice(0,15)+' '+Math.round(b.width)+'x'+Math.round(b.height));if(e.scrollWidth>e.clientWidth+3&&e.tagName==='BUTTON')r.push('texte coupé '+e.textContent.trim().slice(0,20))}return [...new Set(r)].slice(0,8)}"""
only=sys.argv[1:] 
if __name__=="__main__":
  with jeu(port=8211) as p:
      p.on('pageerror',lambda e:print('ERREUR',e));p.wait_for_timeout(300)
      p.evaluate("(async()=>{const q=Moteur.profil();q.pieces=900;q.affaires=5;q.achats={canape:'x',lampe:'x',arbre:'x',melon:'x',souris:'x'};q.tenue={tete:'melon',ami:'souris'};q.objets={3:'x',7:'x'};Dessins.habiller(q.tenue);await Donnees.garder('divers',q)})()")
      for w,h in TAILLES:
          p.set_viewport_size({'width':w,'height':h});n=f'{w}'
          def vu(nom):
              p.wait_for_timeout(350);p.screenshot(path=V+f't-{nom}-{n}.png');r=p.evaluate(CHK)
              if r:print(n,nom,r)
          p.evaluate("void Jeu.accueil()");vu('accueil')
          for a in [x.get_attribute('data-a') for x in p.locator('[data-a]').all()]:
              if a in('tout','reprendre',None):continue
              p.evaluate("void Jeu.accueil()");p.wait_for_timeout(120);b=p.locator(f'[data-a={a}]').first
              if b.count() and b.is_enabled():b.click();vu('a-'+a);p.evaluate("document.querySelectorAll('.voile').forEach(v=>v.remove())")
          p.evaluate("void Jeu.accueil()");p.wait_for_timeout(120)
          if p.locator('[data-a=tout]').count():
              p.click('[data-a=tout]');p.wait_for_timeout(500);vu('mot')
          p.evaluate("void Affaires.salle()");vu('salle');p.evaluate("void Repaire.ouvrir()");vu('repaire')
          p.evaluate("void Affaires.salle()");p.wait_for_timeout(200);p.click('[data-a=boutique]');vu('boutique')
          for g in ['toits','ombres','coffre','musee','pelote']:
              p.evaluate("g=>{void Arcade.jouer(g,{mot:'boussole',article:'une',motId:'boussole'},{niveau:2})}",g);p.wait_for_timeout(700);vu('g-'+g)
          p.evaluate("document.querySelector('#app').innerHTML=''")
