"""Refait les mots dont la consonne finale (z, s, ch, j, f, v) est trop faible."""
import json,os,re,numpy as np
import voix_gen as V,voix_essai as VE,voix_mot,det
from v_ph import lit
from finales import mesure
SEUIL={'s':-3.1,'z':-3.5,'Z':-3.7,'S':-3.1,'f':-3.9,'v':-4.2}
def fin(t):
    w=re.sub(r"[ .!?]+$",'',t).lower();w=re.split(r"[ ']",w)[-1];x=det.lex.get(w);return x[0][1][-1] if x and x[0][1] else ''
def avant(k,t,v):
    a=k.generate(V.oral(t)+' — — — voilà.',sid=30,speed=v);y=np.array(a.samples,np.float32);sr=a.sample_rate;d,p=voix_mot.pauses(y,sr)
    c=[(j-i,i,j) for i,j in p if i>.3*sr];return (y[:max(c)[1]+int(.07*sr)] if c else None),sr
if __name__=='__main__':
    k=VE.kokoro();r=VE.asr();n=0
    for t,ty in V.T:
        f=V.nomf(t);c=fin(t)
        if c not in SEUIL or not os.path.exists(f+'.json'): continue
        m0=mesure(lit(f+'.mp3'))
        if m0>=SEUIL[c]: continue
        best=(m0,None,0,'');cib=V.ph(t)
        for nom in ('avant.84','avant.74','p.76','p.68','!','?','seul'):
            if nom[:5]=='avant': y,sr=avant(k,t.rstrip('.!? '),float(nom[5:]))
            elif nom=='seul':
                if ty=='phrase': continue
                y,sr=voix_mot.seul(k,V.oral(t),.78)
            else:
                b=t.rstrip('.!? ');a=k.generate(V.oral(b)+{'p':'.','!':' !','?':' ?'}[nom[0]],sid=30,speed=float(nom[1:]) if nom[0]=='p' else .8);y=np.array(a.samples,np.float32);sr=a.sample_rate
            if y is None or len(y)<4000: continue
            y=V.net(y,sr);m=mesure(y,sr)
            if m>best[0]+.15:
                e=VE.ecoute(r,y,sr)
                if V.dist(cib,V.ph(e))<=.2: best=(m,y,sr,nom+' '+e)
            if best[0]>=SEUIL[c]+.4: break
        print(('refait ' if best[1] is not None else 'INCHANGÉ ')+t,round(m0,2),'→',round(best[0],2),best[3],flush=True)
        if best[1] is not None: n+=1;open(f+'.mp3','wb').write(V.mp3(best[1],best[2]));j=json.load(open(f+'.json'));j.update(d=0,ctl=2,v=1,s=round(len(best[1])/best[2],2));json.dump(j,open(f+'.json','w'),ensure_ascii=False)
    print('FINI',n)
