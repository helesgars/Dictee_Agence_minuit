import json,re,glob
O=json.load(open('/home/claude/agence-minuit/data/explications.json'))
lex={}
for g in glob.glob('/home/claude/agence-minuit/data/lex/*.csv'):
    for l in open(g,encoding='utf8'):
        if l.startswith('mot;'): continue
        x=l.rstrip('\n').split(';');x+=['']*(12-len(x))
        lex.setdefault(x[0],[]).append(x)
NOMS=set()
F=json.load(open('fiches.json'))
for d in F.values():
    for w in d['nom'].split(', '):
        for y in w.split('/'): NOMS.add(re.sub(r"^(une|un|le|la|les|des) |^l'",'',y))
NON=set("mais donc comment même célèbre unique précis précieux précieuse équipé médiéval difficile pauvre agricole illustré religieux illettré principal beau belle gothique incroyable divin bien si ni ou et à sur sous vers plus moins peu blanc ancien chaud content doux droit dur facile fatigué froid gentil grand gris gros heureux immense important impossible léger lent long lourd mort petit plein riche tranquille vert vieux agréable ennuyeux cinq deux dix quatre treize vingt sept demain hier avant entre pour car dans avec contre être aller".split())
def noms():
    for k in O:
        if k in NOMS: yield k,True;continue
        if k in NON or ' ' in k: continue
        e=[x for x in lex.get(k.lower(),lex.get(k.replace('i','î'),[]))]
        if not e: continue
        b=max(e,key=lambda x:float(x[6] or 0))
        if b[3]=='NOM' : yield k,False
GF=set('main maison technique souris'.split())
def genre(k):
    if k in GF: return 'f'
    for x in lex.get(k.lower(),[])+lex.get(k.replace('ai','aî'),[]):
        if x[3]=='NOM' and x[4]: return x[4]
    return '?'
def det(p,k):
    q=p.lower();w=re.escape(k.lower());s=set()
    if re.search(rf"(?<![a-zà-ÿœ])(un|une) {w}(?![a-zà-ÿœ])",q): s.add('i')
    if re.search(rf"(?<![a-zà-ÿœ])((le|la) |l'){w}(?![a-zà-ÿœ])",q): s.add('d')
    if re.search(rf"(?<![a-zà-ÿœ])des {w}(?![a-zà-ÿœ])",q): s.add('p')
    return s
if __name__=='__main__':
    out=[]
    for k,f in noms():
        s=det(O[k]['p'],k);m=''.join(x for x in 'id' if x not in s)
        if k in('travaux',) or not m: continue
        out.append(f"{k}{'*' if f else ''}({genre(k)}){m}")
    print(len(out),' '.join(out))
