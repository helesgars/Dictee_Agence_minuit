import re,json,glob,sys
sys.path.insert(0,'.')
O={};pb=[]
for f in ('n1_a.txt','n1_b.txt','n1_c.txt'):
    for l in open(f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        p=l.split('|')
        if len(p)!=4: pb.append(('champs',l[:50]));continue
        m,ex,ph,fam=p;mot='';pi=[];on=False
        for c in m:
            if c=='[':on=True
            elif c==']':on=False
            else:
                if on:pi.append(len(mot))
                mot+=c
        k=mot if mot[0].isupper() else mot.lower()
        if k in O: pb.append(('double',k));continue
        if not re.search(r'(?<![a-zà-ÿœ])'+re.escape(mot)+r'(?![a-zà-ÿœ])',ph,re.I): pb.append(('phrase sans le mot',mot,ph))
        O[k]={'e':ex,'p':ph,'t':pi,'f':[x.strip() for x in fam.split(',') if x.strip()]}
print(len(O),'explications rédigées');[print(x) for x in pb]
out='/home/claude/agence-minuit/data/explications.json'
open(out,'w',encoding='utf8').write('{\n'+',\n'.join(json.dumps(k,ensure_ascii=False)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in O.items())+'\n}\n')
from pathlib import Path
import det as DT
seen=set()
for l in open('phrases_det.txt',encoding='utf8'):
    k,t,ph=l.rstrip('\n').split('|')
    if (k,t) in seen: continue
    seen.add((k,t))
    if k not in O: print('inconnu',k);continue
    if t not in DT.det(ph,k): print('mauvais déterminant',l.strip());continue
    if ph!=O[k]['p']: O[k].setdefault('q',[]).append(ph)
open(out,'w',encoding='utf8').write('{\n'+',\n'.join(json.dumps(k,ensure_ascii=False)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in O.items())+'\n}\n')
F=json.load(open('fiches.json'));
mots=[re.sub(r"^(une|un|le|la|les|des|se) |^l'",'',w) for d in F.values() for c in d.values() for x in c.split(', ') for w in x.split('/')]
print('fiches sans explication :',sorted({w for w in mots if w not in O}))
# mots cités absents du dictionnaire (chasse aux fautes)
lex=set();[lex.update(x.split(';')[0] for x in open(g,encoding='utf8')) for g in glob.glob('/home/claude/agence-minuit/data/lex/*.csv')]
inc={}
for k,v in O.items():
    for w in re.findall(r"[A-Za-zÀ-ÿœŒ]+",' '.join([k,v['e'],v['p'],*v['f']])):
        if len(w)>1 and w.lower() not in lex: inc.setdefault(w,[]).append(k)
print({w:k[:3] for w,k in inc.items()})
