"""Contrôle toutes les phrases enregistrées, et refait celles qui sont mal dites ou prononcées à l'anglaise."""
import json,os,numpy as np
import voix_gen as V,voix_essai as VE,voix_mot
from v_ph import lit
k=VE.kokoro();r=VE.asr();n=refaits=0
for t,ty in V.T:
    if ty=='extra' and V.oral(t)==t: continue
    f=V.nomf(t);ex=os.path.exists(f+'.json');j=json.load(open(f+'.json')) if ex else {};chg=V.oral(t)!=t
    if j.get('ctl')==2 or (ty!='phrase' and ex and not chg): continue
    cib=V.ph(t);best=(9,'',None,0)
    if ex and not chg:
        e=VE.ecoute(r,lit(f+'.mp3'),24000);best=(V.dist(cib,V.ph(e)),e,None,0)
    if best[0]>.06:
        a0=best
        for v in ((.9,.84,.97,.8) if ty=='phrase' else (.84,.76,.92)):
            if ty=='phrase': g=k.generate(V.oral(t),sid=30,speed=v);y=np.array(g.samples,np.float32);sr=g.sample_rate
            elif ' ' in t or "'" in t: g=k.generate(V.oral(t)+'.',sid=30,speed=v);y=np.array(g.samples,np.float32);sr=g.sample_rate
            else: y,sr=voix_mot.seul(k,V.oral(t),v)
            y=V.net(y,sr);e=VE.ecoute(r,y,sr);d=V.dist(cib,V.ph(e))
            if d<best[0]-.02: best=(d,e,y,sr)
            if d<=.06: break
        print(('refait ' if best[2] is not None else 'gardé  ')+t,'|',round(a0[0],2),a0[1],'→',round(best[0],2),best[1],flush=True)
    if best[2] is not None:
        refaits+=1;open(f+'.mp3','wb').write(V.mp3(best[2],best[3]));j['s']=round(len(best[2])/best[3],2)
    j.update(t=t,ty=ty,d=round(best[0],2),e=best[1],ctl=2,v=1);json.dump(j,open(f+'.json','w'),ensure_ascii=False);n+=1
print('FINI',n,'contrôlés',refaits,'refaits',flush=True)
