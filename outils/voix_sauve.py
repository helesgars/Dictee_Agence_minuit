import json,glob,numpy as np,os
import voix_gen as V,voix_essai as VE,voix_mot
NB={'4':'quatre','7':'sept','13':'treize','20':'vingt','5':'cinq','2':'deux','10':'dix'}
k=VE.kokoro();p=VE.piper('siwis-medium');r=VE.asr();n=0
def cap(t): return t[0].upper()+t[1:]
for f in glob.glob(V.C+'/*.json'):
    j=json.load(open(f))
    if j['ty']!='mot' or j['d']<=.34: continue
    t=j['t'];cib=V.ph(t);best=(j['d'],j['e'],None,0,'actuel')
    if j['e'].strip(' .') in NB and NB[j['e'].strip(' .')]==t: j['d']=0;json.dump(j,open(f,'w'),ensure_ascii=False);continue
    for nom in ('k.9','k.78','k!','kcap','p.','p!','pmot'):
        if nom[0]=='k' and nom[1]=='.': y,sr=voix_mot.seul(k,t,float(nom[1:]))
        else:
            tx={'k!':t+' !','kcap':cap(t)+'.','p.':cap(t)+'.','p!':t+' !','pmot':t+', '+t+'.'}[nom];m=k if nom[0]=='k' else p;a=m.generate(tx,sid=30 if m is k else 0,speed=.84 if m is k else .9);y=np.array(a.samples,np.float32);sr=a.sample_rate
            if nom=='pmot':
                d,ps=voix_mot.pauses(y,sr);c=[(j2-i,i,j2) for i,j2 in ps if .3*len(y)<i<.75*len(y)]
                if not c: continue
                y=y[max(c)[2]-int(.05*sr):]
        if len(y)<3000: continue
        y=V.net(y,sr);e=VE.ecoute(r,y,sr);d=V.dist(cib,V.ph(NB.get(e.strip(' .!'),e)))
        if d<best[0]-.05: best=(d,e,y,sr,nom)
        if d<=.12: break
    print(t,j['e'],j['d'],'→',best[1],round(best[0],2),best[4],flush=True)
    if best[2] is not None:
        open(f[:-5]+'.mp3','wb').write(V.mp3(best[2],best[3]));j.update(d=round(best[0],2),e=best[1],s=round(len(best[2])/best[3],2),src=best[4]);json.dump(j,open(f,'w'),ensure_ascii=False)
