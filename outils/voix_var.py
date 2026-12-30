import sys,numpy as np;sys.path.insert(0,'/home/claude/outils')
import os;os.chdir('/home/claude/outils')
import voix_gen as V,voix_essai as VE
k=VE.kokoro();p=VE.piper('siwis-medium');r=VE.asr()
W=['dans','beau','unique','mais','payer','équipé','sculpter','la faim']
def cap(t): return t[0].upper()+t[1:]
VAR={k2+str(v):(lambda t,k2=k2,v=v:(k,k2.replace('X',t),v)) for k2 in ('Voici le mot — — — X.','Voici le mot, , , , X.','Voici le mot ; ; ; X.','Voici le mot : : : : X.','Oui, , , , X.','… … … X.') for v in (.84,)}
def dernier(y,sr):
    # garde ce qui suit la plus longue pause
    e=np.convolve(np.abs(y),np.ones(int(.02*sr))/int(.02*sr),'same');q=e<max(.004,e.max()*.03);b=(0,0);i=0
    idx=np.where(~q)[0];a,z=idx[0],idx[-1];i=a
    while i<z:
        if q[i]:
            j=i
            while j<z and q[j]: j+=1
            if j-i>b[1]-b[0]: b=(i,j)
            i=j
        i+=1
    return y[max(0,b[1]-int(.05*sr)):],(b[1]-b[0])/sr
for w in W:
    o=[]
    for n,f in VAR.items():
        t,x,v=f(w);a=t.generate(x,sid=30 if t is k else 0,speed=v);y=np.array(a.samples,np.float32);pa=''
        if 1: y,pa=dernier(y,a.sample_rate);pa=round(pa,2)
        y=V.net(y,a.sample_rate);e=VE.ecoute(r,y,a.sample_rate);o.append((n,e,round(V.dist(V.ph(w),V.ph(e)),2),pa))
    print(w,o)
