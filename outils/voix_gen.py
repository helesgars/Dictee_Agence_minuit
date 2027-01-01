"""Enregistre les mots et les phrases avec la voix Kokoro ff_siwis, contrôle chaque clip par reconnaissance, encode en MP3. Reprend où il s'est arrêté."""
import sys,os,json,re,glob,time,hashlib,numpy as np,lameenc
sys.path.insert(0,'/home/claude/outils')
import det,voix_essai as VE,voix_mot
C='/home/claude/voix_clips';os.makedirs(C,exist_ok=True)
O=json.load(open('/home/claude/agence-minuit/data/explications.json'));det.O=O
def elide(m): return bool(re.match(r'^[aeiouyàâéèêëîïôöûœ]',m.lower())) or (m.lower().startswith('h') and m.lower() not in HA)
HA=set("haie hall hamac hamster hanche handicap hangar hanneton hareng haricot harnais hasard hausse haut hauteur hérisson héron héros hêtre hibou hockey homard honte hoquet housse houx hublot huit hurlement hutte halte harpe hache hachoir haine haillon hippie hors-d'œuvre hotte houle huée hanter hocher hisser heurter".split())
def formes(m,g):
    r=[]
    for ge in ([g] if g in 'mf' and g else ['m','f']):
        r+=[('un ' if ge=='m' else 'une ')+m, "l'"+m if elide(m) else ('le ' if ge=='m' else 'la ')+m]
    return r
T=[]  # (texte, type)
F=json.load(open('fiches.json'))
for n in '978':
    for l in F[n].values():
        for w in l.split(', '):T+=[(x,'mot') for x in w.split('/')]
T+=[("Dans mon carnet, j'écris :",'phrase'),('Le mot de passe est :','phrase'),("C'est un nom.",'phrase'),("C'est un verbe.",'phrase'),("C'est un adjectif.",'phrase'),("C'est un mot invariable.",'phrase')]
fic={re.sub(r"^(une|un|le|la|des) |^l'",'',x) for x,t in T}
N=dict(det.noms())
def mots(k): return formes(k,det.genre(k)) if k in N and k not in('France','travaux') else [k]
ordre=[k for k in O if k in fic]+[k for k in O if k not in fic]
for k in ordre: T+=[(x,'mot') for x in mots(k)]+[(p,'phrase') for p in [O[k]['p'],*O[k].get('q',[])]]
nb_lib=len(dict.fromkeys(T))
# vocabulaire courant hors bibliothèque
E=[]
for k,v in det.lex.items():
    if k in O or len(k)<3 or not re.match(r"^[a-zà-ÿœ-]+$",k): continue
    for x in v:
        if x[11]=='1' or (x[2] and not(x[3]=='ADJ')) or x[3] not in('NOM','VER','ADJ','ADV') or x[5]=='p': continue
        E.append((float(x[6] or 0),k,x[3],x[4]))
E.sort(reverse=True);cpt={'NOM':1500,'VER':700,'ADJ':600,'ADV':120}
for f,k,g,ge in E:
    if cpt[g]<=0: continue
    cpt[g]-=1;T+=[(y,'extra') for y in (formes(k,ge or '?') if g=='NOM' else [k])]
T+=[(p,'phrase') for l in json.load(open('/home/claude/agence-minuit/data/contextes.json')).values() for p in l]
T+=[(x,'mot') for x in ('feu','du feu','les feux','des feux','un jeu','des jeux','les jeux','les cheveux','des cheveux','les yeux','des yeux','bleus')]
T+=[(x,'mot') for x in ('une chanteuse','la chanteuse','un chanteur','le chanteur')]
T=list(dict.fromkeys(T));vus=set();T=[t for t in T if not(t[0] in vus or vus.add(t[0]))]
# mots que le moteur prononce à l'anglaise : orthographe donnée à la voix, jamais affichée
SAY=[(r"\bAssieds-toi\b",'Assié toi'),(r"\bcouds\b",'cou'),(r"\bcrawl\b",'crole'),(r"\bdos\b",'dau'),(r"\bfoot\b",'foute'),(r"\bpull\b",'pule'),(r"\bmenthe\b",'mante'),(r"\btraversons\b",'traverssons'),(r"qu'hier\b","qu'ière"),(r"\benneigée\b",'anneigée'),(r"\bcool\b",'coule')]
def oral(t):
    for a,b in SAY: t=re.sub(a,b,t)
    return t
def nomf(t): return C+'/'+hashlib.md5(t.encode()).hexdigest()
phon={}
def ph(t):
    s=''
    for w in re.findall(r"[a-zà-ÿœ]+(?:-[a-zà-ÿœ]+)*",t.lower().replace('oe','œ')):
        if w in('l','d','s','qu','j','n','c','m','t'): s+={'qu':'k','j':'Z','c':'s'}.get(w,w);continue
        e=det.lex.get(w) or det.lex.get(w.replace('i','î')) or [x for p in w.split('-') for x in det.lex.get(p,[])[:1]]
        s+=max(e,key=lambda x:float(x[6] or 0))[1] if e else w
    s=s.replace('°','')
    for a,b in(('E','e'),('O','o'),('9','2'),('1','5'),('8','y'),('j','i'),('w','u'),('N','n')): s=s.replace(a,b)
    return s
def dist(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        c=[i]
        for j,y in enumerate(b,1): c.append(min(p[j]+1,c[-1]+1,p[j-1]+(x!=y)))
        p=c
    return p[-1]/max(1,len(a))
def net(y,sr):
    e=np.abs(y);s=max(.006,e.max()*.016);i=np.where(e>s)[0]
    if not len(i): return y
    y=y[max(0,i[0]-int(.04*sr)):i[-1]+int(.09*sr)].copy();f=int(.012*sr);y[:f]*=np.linspace(0,1,f);y[-f*3:]*=np.linspace(1,0,f*3)
    r=np.sqrt(np.mean(y[np.abs(y)>s]**2));y*=min(.11/r,.97/np.abs(y).max());return y
def mp3(y,sr):
    e=lameenc.Encoder();e.set_bit_rate(40);e.set_in_sample_rate(sr);e.set_channels(1);e.set_quality(2);e.silence();return bytes(e.encode((y*32767).astype(np.int16).tobytes())+e.flush())
if __name__=='__main__':
    print('à faire',len(T),'dont bibliothèque',nb_lib,flush=True)
    tts=VE.kokoro();asr=VE.asr();t0=time.time();n=0
    for t,ty in T:
        f=nomf(t)
        if os.environ.get('SEUL',ty)!=ty: continue
        if os.path.exists(f+'.json') and (ty!='extra' or 'v' in json.load(open(f+'.json'))): continue
        cible=ph(t);mieux=None
        base=t if t[-1] in '.!?:' else t+'.'
        nu=not re.match(r"^(un |une |le |la |les |des |l'|s')",t)
        ess=[('seul',.84),('seul',.76),(base,.84)] if ty=='mot' and nu else [('seul',.84),('seul',.92)] if ty=='extra' and nu else [(base,.84),('seul',.84),(t+' !',.84)] if ty=='mot' else [(base,.84),(t+' !',.84),(base,.74)] if ty=='mot' else [('seul',.84),(base,.84),('seul',.92)] if ty=='extra' else [(base,.9),(base,.84),(base,.96)]
        for tx,v in ess:
            if tx=='seul': y,sr=voix_mot.seul(tts,oral(t),v)
            else: a=tts.generate(oral(tx),sid=30,speed=v);y=np.array(a.samples,np.float32);sr=a.sample_rate
            if len(y)<2000: continue
            y=net(y,sr);e=VE.ecoute(asr,y,sr) ; d=dist(cible,ph(e))
            if mieux is None or d<mieux[0]-.05: mieux=(d,e,y,sr,tx)
            if d<=(.12 if ty!='phrase' else .15): break
        if mieux is None: continue
        open(f+'.mp3','wb').write(mp3(mieux[2],mieux[3]));json.dump({'t':t,'ty':ty,'v':1,'d':round(mieux[0],2),'e':mieux[1],'s':round(len(mieux[2])/mieux[3],2)},open(f+'.json','w'),ensure_ascii=False)
        n+=1
        if n%50==0: print(n,round(time.time()-t0),'s',flush=True)
    print('FINI',flush=True)
