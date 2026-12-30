import numpy as np
def pauses(y,sr,mini=.035):
    n=int(.01*sr);e=np.sqrt(np.convolve(y**2,np.ones(n)/n,'same'));m=e.max();q=e<max(.003,m*.035);d=[];i=np.argmax(~q);deb=i;fin=len(q)-np.argmax(~q[::-1]);
    while i<fin:
        if q[i]:
            j=i
            while j<fin and q[j]: j+=1
            if (j-i)/sr>=mini: d.append((i,j))
            i=j
        else: i+=1
    return deb,d
def seul(k,t,v=.84,T0=[None]):
    """Le mot, prononcé dans une phrase puis isolé."""
    def gen(x):
        a=k.generate('Voici le mot — — — '+x+'.',sid=30,speed=v);y=np.array(a.samples,np.float32);return y,a.sample_rate
    if T0[0] is None:
        L=[]
        for x in('beau','la table','dans','un soldat'):
            y,sr=gen(x);d,p=pauses(y,sr);L+=[(i-d)/sr for i,j in p if .5<(i-d)/sr<1.4 and (j-i)/sr>.05][:1]
        T0[0]=float(np.median(L));print('prefixe',L,flush=True)
    y,sr=gen(t);d,p=pauses(y,sr);c=[(abs((i-d)/sr-T0[0]),i,j) for i,j in p if abs((i-d)/sr-T0[0])<.2]
    if not c:
        n=int(.02*sr);a,b=int(d+(T0[0]-.12)*sr),int(d+(T0[0]+.2)*sr);e=np.convolve(y**2,np.ones(n)/n,'same')[a:b];j=a+int(np.argmin(e));return y[j:],sr
    _,i,j=min(c);return y[max(i,j-int(.06*sr)):],sr
if __name__=='__main__':
    import voix_gen as V,voix_essai as VE
    k=VE.kokoro();r=VE.asr()
    for w in ['dans','beau','unique','mais','payer','même','un impôt','équipé','donner','sculpter','précieux','la faim','un trône','habiter','après','le duc','illettré','émerveiller',"aujourd'hui",'une année','un mur','tard']:
        y,sr=seul(k,w)
        if y is None: print(w,'pas de pause');continue
        y=V.net(y,sr);e=VE.ecoute(r,y,sr);print(w,'|',e,'|',round(V.dist(V.ph(w),V.ph(e)),2),round(len(y)/sr,2))
