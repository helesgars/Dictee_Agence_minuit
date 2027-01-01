import json,glob,os,re,unicodedata
C='/home/claude/voix_clips/';D='/home/claude/agence-minuit/';os.makedirs(D+'voix',exist_ok=True);[os.remove(f) for f in glob.glob(D+'voix/*')]
import sys;sys.path.insert(0,'/home/claude/outils')
import voix_gen as V
L=[(t,ty) for t,ty in V.T if os.path.exists(V.nomf(t)+'.json')]
_v={t for t,_ in V.T};L+=[(j['t'],'mot') for j in (json.load(open(f)) for f in sorted(glob.glob(C+'*.json'))) if j.get('court') and j.get('t') and j['t'] not in _v]
pk=[];buf=b'';clips={};lim=1_900_000
def fin():
    global buf
    if buf: open(D+f'voix/v{len(pk)+1:02d}.mp3','wb').write(buf);pk.append(f'voix/v{len(pk)+1:02d}.mp3');buf=b''
sec=0;mauvais=[]
for t,ty in L:
    j=json.load(open(V.nomf(t)+'.json'));b=open(V.nomf(t)+'.mp3','rb').read()
    if ty=='extra' and ('v' not in j or j['d']>.26): continue
    if len(buf)+len(b)>lim: fin()
    clips[t]=[len(pk),len(buf),len(b)];buf+=b;sec+=j['s']
    if ty=='mot' and j['d']>.34: mauvais.append((t,j['e'],j['d']))
fin();import hashlib;VER=hashlib.md5(b''.join(open(D+p,'rb').read() for p in pk)).hexdigest()[:8];[os.rename(D+p,D+p.replace('voix/v','voix/'+VER+'-')) for p in pk];pk=[p.replace('voix/v','voix/'+VER+'-') for p in pk];json.dump({'version':VER,'paquets':pk,'clips':clips},open(D+'data/voix.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(clips),'clips',round(sec/60),'min',sum(os.path.getsize(D+p) for p in pk)/1e6,'Mo',len(pk),'paquets');print('à surveiller',len(mauvais),mauvais[:80])
