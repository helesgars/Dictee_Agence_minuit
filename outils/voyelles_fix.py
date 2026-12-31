"""Refait les mots dont la voyelle finale dérive, avec le mot isolé d'une phrase."""
import json,os,numpy as np
import voix_gen as V,voix_essai as VE,voix_mot
from finales_fix import fin
from v_ph import lit
from formants import formants
MIN={'i':1700,'e':1800,'E':1750,'2':1700,'y':1900}
FORCE=['le feu','un feu','feu','du feu','les feux','des feux','un jeu','le jeu','des jeux','les jeux','les cheveux','des cheveux','les yeux','des yeux','bleus','peureux','peureuse','un cheveu','le cheveu','peu']
if __name__=='__main__':
    k=VE.kokoro();r=VE.asr()
    for t,ty in [(t,'mot') for t in FORCE]+[x for x in V.T if x[1]!='phrase' and x[0] not in FORCE]:
        f=V.nomf(t);ex=os.path.exists(f+'.mp3');c=fin(t)
        if t not in FORCE:
            if not ex or c not in MIN: continue
            q=formants(lit(f+'.mp3'))
            if q and q[1]>=MIN[c]: continue
        cib=V.ph(t);best=None
        for v in (.84,.78,.72,.9):
            y,sr=voix_mot.seul(k,V.oral(t),v)
            if y is None or len(y)<4000: continue
            y=V.net(y,sr);q=formants(y,sr);e=VE.ecoute(r,y,sr);d=V.dist(cib,V.ph(e));m=MIN.get(c,0);note=d+(0 if q and q[1]>=m else .6)
            if best is None or note<best[0]-.02: best=(note,y,sr,e,q,d)
            if note<=.05: break
        if best is None: print('RIEN',t);continue
        n,y,sr,e,q,d=best
        if t not in FORCE and n>.5: print('gardé',t,e,q,flush=True);continue
        open(f+'.mp3','wb').write(V.mp3(y,sr));json.dump({'t':t,'ty':'mot','v':1,'ctl':3,'d':0,'e':e,'s':round(len(y)/sr,2)},open(f+'.json','w'),ensure_ascii=False);print('refait',t,'|',e,'|',[int(x) for x in q or []],round(d,2),flush=True)
