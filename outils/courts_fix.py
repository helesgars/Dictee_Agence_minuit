"""Vérifie tous les petits mots et refait ceux qui sonnent mal. Reprenable : marque "court":1. Usage : courts_fix.py part total"""
from courts import *
def nu(t): return re.sub(r"^(un|une|le|la|les|des|du) |^l'",'',t)
def liste():
    L=[t for t,k in V.T if k!='phrase' and len(nu(t))<=5 and not re.search(r'[.!?:]$',t) and os.path.exists(V.nomf(t)+'.mp3')]
    P=[t for t,k in V.T if k=='mot'];B=[]
    for t in P:
        w=nu(t)
        if w!=t and len(w)<=5:B+=[w]+([] if w[-1] in 'sxz' else [('les ','des ')[i]+w+'s' for i in (0,1)] if not w.endswith(('au','eu')) else [])
    tete=['le roi','un roi','le duc','un duc','la loi','une loi','la faim','la fin','une fin','une faim'];return list(dict.fromkeys(tete+[t for t in L if t in set(P)]+L+B))
def simple(g,x,v,sid):
    a=g.generate(x,sid=sid,speed=v);return a24(np.array(a.samples,np.float32),a.sample_rate)
if __name__=='__main__':
    import time
    J=Juge();k=VE.kokoro();L=liste();lib={t for t,x in V.T if x=='mot'};print('à voir',len(L),flush=True);t0=time.time();nb=0
    from collections import Counter
    def double(t,y):
        """Une seule écoute, avec le mot seul puis dans une phrase."""
        e=VE.ecoute(J.r,np.concatenate([y,np.zeros(SR//2,np.float32),J.pre,np.zeros(SR//3,np.float32),y]),SR);c=V.ph(t);p=V.ph(e);n=p.count(c);return min(2,n),e
    for t in L:
        f=V.nomf(t);ex=os.path.exists(f+'.json');j=json.load(open(f+'.json')) if ex else {}
        if j.get('court'):continue
        o=V.oral(t);R=[coupe(simple(J.p,o+x,.95,0)) for x in '.,'];long=min(map(len,R))/SR;J.ref[t]=[m for m in map(mfcc,R) if m is not None]
        def mes(y):
            m=mfcc(y);d=min((dtw(m,x) for x in J.ref[t]),default=9) if m is not None else 9;r=len(coupe(y))/SR/long;return r,d,max(0,r-1.3)*5+max(0,.6-r)*5+max(0,d-.72)*3
        c=[]
        if ex:
            y=lit(f+'.mp3');r,d,p=mes(y)
            if t not in lib and p<.15: j['court']=1;json.dump(j,open(f+'.json','w'),ensure_ascii=False);continue
            n,e=double(t,y);c.append((n-p,'actuel',y,e,r,d))
        if not c or c[0][0]<.95:
            K=[]
            for src,g in (('kokoro',lambda:voix_mot.seul(k,o,.84)[0]),('kokoro2',lambda:voix_mot.seul(k,o,.9)[0])):
                y=g()
                if y is not None and len(y)>3500:y=V.net(y,SR);K.append((mes(y),src,y))
            for (r,d,p),src,y in sorted(K,key=lambda q:q[0][2]+q[0][1])[:1]:
                n,e=double(t,y);c.append((n-p,src,y,e,r,d))
            if max(q[0] for q in c)<.95 if c else True:
                for x,v in ((',',.9),('.',.82)):
                    y=V.net(simple(J.p,o+x,v,0),SR);r,d,p=mes(y);n,e=double(t,y);c.append((n-p-.02,'siwis'+x,y,e,r,d))
                    if n-p>.95:break
        b=max(c,key=lambda q:q[0]);nb+=1;print(t,'|',b[1],round(b[0],2),b[3],round(b[4],2),round(b[5],2),'| avant',round(c[0][0],2) if ex else '-',f'({time.time()-t0:.0f}s {nb})',flush=True)
        if b[1]!='actuel':open(f+'.mp3','wb').write(V.mp3(b[2],SR));j={'t':t,'ty':'mot','v':1,'d':0,'s':round(len(b[2])/SR,2)}
        j.update(court=1,note=round(b[0],2),src=b[1],e=b[3]);json.dump(j,open(f+'.json','w'),ensure_ascii=False)
    print('FINI',flush=True)
