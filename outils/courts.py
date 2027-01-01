"""Contrôle sévère des petits mots : quatre écoutes + comparaison avec une autre synthèse de la même voix (piper siwis)."""
import sys,re,os,json,numpy as np
from scipy.signal import resample_poly
from scipy.fft import dct
import voix_gen as V,voix_essai as VE,voix_mot
from v_ph import lit
from finales_fix import avant
SR=24000
def a24(y,sr): return y if sr==SR else resample_poly(y,SR,sr).astype(np.float32)
def coupe(y):
    e=np.abs(y);i=np.where(e>max(.008,e.max()*.03))[0];return y[i[0]:i[-1]] if len(i) else y
_M=None
def mfcc(y):
    global _M
    y=coupe(y);y=np.append(y[0],y[1:]-.95*y[:-1]);n,h=600,240
    if len(y)<n+h*4:return None
    if _M is None:
        m=np.linspace(2595*np.log10(1+80/700),2595*np.log10(1+8000/700),34);f=700*(10**(m/2595)-1);b=np.fft.rfftfreq(1024,1/SR);_M=np.array([np.clip(np.minimum((b-f[i])/(f[i+1]-f[i]),(f[i+2]-b)/(f[i+2]-f[i+1])),0,None) for i in range(32)])
    F=np.array([y[i:i+n]*np.hamming(n) for i in range(0,len(y)-n,h)]);S=np.log(np.abs(np.fft.rfft(F,1024))**2@_M.T+1e-5);C=dct(S,norm='ortho')[:,1:14];return (C-C.mean(0))/(C.std(0)+1e-6)
def dtw(a,b):
    D=np.sqrt(((a[:,None]-b[None])**2).mean(-1));n,m=D.shape;c=np.full((n+1,m+1),1e9);c[0,0]=0
    for i in range(1,n+1):
        for j in range(1,m+1):c[i,j]=D[i-1,j-1]+min(c[i-1,j-1],c[i-1,j]+.15,c[i,j-1]+.15)
    return c[n,m]/max(n,m)
class Juge:
    def __init__(s):
        s.r=VE.asr();s.p=VE.piper('siwis-medium');s.pre=lit(V.nomf("C'est un nom.")+'.mp3');s.ref={};s.rng=np.random.default_rng(1)
    def reference(s,t):
        if t not in s.ref:
            L=[]
            for x in (t+'.',t+','):
                a=s.p.generate(x,sid=0,speed=.95);L.append(mfcc(a24(np.array(a.samples,np.float32),a.sample_rate)))
            s.ref[t]=[l for l in L if l is not None]
        return s.ref[t]
    def ecoutes(s,y):
        z=np.zeros(SR//3,np.float32);return [VE.ecoute(s.r,q,SR) for q in (y,resample_poly(y,8,7).astype(np.float32),y+s.rng.normal(0,.0025,len(y)).astype(np.float32),np.concatenate([s.pre,z,y]))]
    def note(s,t,y):
        """(part des écoutes justes, distance à la référence, écoutes)"""
        cib=V.ph(t);E=s.ecoutes(y);E[3]=re.sub(r"^c'est un nom[ ,.:!…]*",'',E[3],flags=re.I);ok=sum(V.dist(cib,V.ph(e))<.01 for e in E);m=mfcc(y);d=min((dtw(m,x) for x in s.reference(t)),default=9) if m is not None else 9;return ok,round(float(d),3),E
if __name__=='__main__':
    J=Juge()
    for t in sys.argv[1:]:
        y=lit(V.nomf(t)+'.mp3');print(f'{t:12}',round(len(y)/SR,2),J.note(t,y),flush=True)
