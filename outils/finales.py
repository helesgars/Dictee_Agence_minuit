"""Mesure la consonne finale : énergie aigüe (3,5-10 kHz) dans la fin du clip, comparée à la voyelle."""
import json,os,re,numpy as np,collections
import voix_gen as V,det
from v_ph import lit
def mesure(y,sr=24000):
    e=np.abs(y);i=np.where(e>e.max()*.012)[0];y=y[i[0]:i[-1]+1];n=int(.02*sr);L=[]
    for k in range(0,len(y)-n,n//2):
        s=np.abs(np.fft.rfft(y[k:k+n]*np.hanning(n)))**2;f=np.fft.rfftfreq(n,1/sr);L.append((s[(f>3500)&(f<11000)].sum(),s.sum()))
    L=np.array(L);tot=L[:,1].max();q=L[-16:]          # 160 dernières ms
    return float(np.log10(q[:,0].max()/tot+1e-9))
if __name__=='__main__':
    G=collections.defaultdict(list)
    for t,ty in V.T:
        f=V.nomf(t)
        if ty=='phrase' or not os.path.exists(f+'.mp3'): continue
        w=re.sub(r"^(une?|les?|la|des) |^l'",'',t).lower();x=det.lex.get(w)
        if x and x[0][1] and x[0][1][-1] in 'zsSZfv': G[x[0][1][-1]].append((round(mesure(lit(f+'.mp3')),2),t))
    for c,l in G.items():
        l.sort();m=np.median([a for a,_ in l]);print(c,len(l),'médiane',round(m,2),'faibles',[(a,t) for a,t in l if a<m-.9][:25])
