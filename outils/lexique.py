import re,collections,os,glob
R=[l.split('\t') for l in open('/home/claude/dl/lex/x/pylexique/Lexique383/Lexique383.txt',encoding='cp1252').read().splitlines()[1:]]
def oe(w): return re.sub(r'oeu','œu',re.sub(r'oei','œi',re.sub(r'^foet','fœt',w)))
GROS=re.compile(r"^(merd|emmerd|démerd|put[ae]|putain|putass|pute|con$|cons$|conne|connard|connass|connerie|déconn|salop|salaud|encul|encou|cul$|culs$|couill|bit[et]|bite|bais[eéè]|bais(er|eur|able|ouill)|nich?on|chatte$|foutr|foutu|foutre|foutai|branl|bord[eé]l|chi(er|é|ée|és|ées|ant|ante|asse|ottes?|ure|eur)$|chie|pédé|pédal[eo]|pédoph|gouin|tapett|nègr|négr|bougnoul|youp|youtre|bicot|raton|niqu|nique|niak|pénis|vagin|verge|clitor|phall|testicul|sex[eoyu]|orgasm|porno|pornog|éroti|fellation|sodom|masturb|éjacul|sperm|prostitu|strip|viol$|viols|viol[eé]|violeur|incest|suicid|cocaïn|héroïn(e|omane|omanie)$|droga?|drogu|haschi|cannabis|shoot|junkie|picol|pochard|ivrogn|soûlard|poufiass|pouffiass|garce|bâtard|crétin|abruti|débile|pétass|trouduc|bandant|bandai|zob|teub|roupett|roust|gland$|glands$|prépuce|lesb|partouz|bordell|catin|maquer|maquereau|racol|pipe$|pipes$|suce|sucé|sucer|téton|tétons|nibard|lolo|pucelle|puceau|dépuc|viand.*|cadavr|décapit|égorg|éventr|étripe|torture|tortur|massacr|assassin|bourrel|pendais|pendu|guillotin|nazi|gestapo|crémato|youpin|métèque|bamboula|chleuh|boche|gonzess|poul(e|et)s?$x|grognass|pouffe|greluche|crev[eé]|crevard|foir[eé]|péter|pète|pété|pets?$|piss|pisser|chiott|caca|crott|étron|morpion|capot(e|es)$|slip|godemi|gode|levrette|jouir|jouiss|coït|copul|fornic|lubri|obscèn|pervers|nympho|sado|maso|racaill|enfoir|fumier|ordure$|salope|taré|tarlouz|pédoc|pouf+$|bouffon|dégueu|gueul|engueul|cocu|bourré|bourrés|garrot|castr|avort|naz[ei]|sein$|seins$|fess|cuiss.*x|nudit|aryen|juif|juive|youd|arabe|bicots|toxico|opium|morphin|crack|joint$|gnôle|beuver|cuver|soûl|saoul|soul[eé]r?)")
ok_exc=set("connecter conne".split())
def gros(w,l): return bool(GROS.match(w) or GROS.match(l))
F=collections.OrderedDict()
for r in R:
    o=oe(r[0]);
    if ' ' in o or not re.match(r"^[a-zà-ÿœæ][a-zà-ÿœæ'\-]*$",o): continue
    lem=oe(r[2]); g=r[3] or 'NOM'
    fr=max(float(r[8].replace(',','.')),float(r[9].replace(',','.'))); fl=max(float(r[6].replace(',','.')),float(r[7].replace(',','.')))
    k=(o,lem,g)
    if k in F: 
        if r[5]!=F[k]['n']: F[k]['n']=F[k]['n'] or r[5]
        F[k]['f']=max(F[k]['f'],fr); continue
    F[k]=dict(o=o,p=r[1],l=lem,g=g,ge=r[4],n=r[5],f=fr,fl=fl,s=oe(r[27]) if '-' in r[27] else '',d=oe(r[33]),v=gros(o,lem))
E=list(F.values())
by=collections.defaultdict(list)
for e in E: by[e['p']].append(e)
W=collections.defaultdict(list)
for e in E: W[e['o']].append(e)
der=collections.defaultdict(list)
for e in E:
    if e['v'] or e['fl']<.6 or e['o']!=e['l'] : continue
    m=re.match(r"^([a-zà-ÿœ]{3,})-([a-zà-ÿœ]+)$",e['d'])
    SUF=r'^(er|ier|ière|age|eur|euse|rice|ment|ement|iste|aire|erie|ure|ette|ard|ade|eux|al|el|ique|ie|able|ible|esse|eté|ité|té|isme|if|oir|oire|ation|ition|tion|ion)$'
    if m and re.match(SUF,m[2]) and e['o'][:min(4,len(m[1])-1)]==m[1][:min(4,len(m[1])-1)]: der[m[1]].append(e)
SIL={'t':'t','d':'d','s':'sz','p':'p','g':'g','c':'k','x':'z'}
import unicodedata
print(len(E),'formes; grossiers écartés',sum(e['v'] for e in E),'; bases avec famille',len(der))
DEN={'@':['an','@'],'§':['On','§'],'5':['En','in','5'],'1':['yn']}
lignes=collections.defaultdict(list)
nr=0
for e in E:
    hom=[]
    seen={e['o']}
    for h in sorted(by[e['p']],key=lambda h:-h['f']):
        if h['o'] in seen or h['v'] or h['l'] in(e['l'],) or h['f']<8 or h['o'] in ('let','as') or len(h['o'])<2 or h['l'] in {W[x][0]['l'] for x in hom}: continue
        if h['l'] in [x['l'] for x in W[e['o']]]: continue
        seen.add(h['o']);hom.append(h['o'])
    fam=[];
    if e['o']==e['l']:
        for d in sorted(der.get(e['o'],[]),key=lambda d:-d['fl']):
            if d['o'] not in fam and d['o']!=e['o']: fam.append(d['o'])
    rev=''
    c=e['o'][-1]
    if c in SIL and e['g'] in('NOM','ADJ') and e['p'][-1] not in SIL[c]+'kgtdpszfbl' and e['n']!='p' and not e['v']:
        cand=[x for x in E_l.get(e['l'],[]) if 0] if 0 else []
        fem=[x for w in (e['o']+'e',e['o'][:-1]+'se' if c=='x' else e['o']+'e') for x in W.get(w,[]) if x['l']==e['l'] and x['ge']=='f' and x['g'] in('NOM','ADJ')]
        for x in fem:
            if x['p'][-1] in SIL[c] and x['p'][:-1]==e['p']: rev=x['o'];break
        if not rev:
            for w in fam:
                x=W[w][0]; base=e['o'] if c!='x' else e['o'][:-1]
                if w.startswith(e['o']) and len(w)>len(e['o']):
                    q=x['p'][len(e['p']):]
                    if x['p'].startswith(e['p']) and q and q[0] in SIL[c]: rev=w;break
    if rev: nr+=1
    f=e['f']; f='' if f==0 else ('%.1f'%f if f<10 else '%d'%f)
    syl=e['s']
    row=[e['o'],e['p'],'' if e['l']==e['o'] else e['l'],e['g'],e['ge'],e['n'],f,syl,' '.join(hom[:4]),' '.join(fam[:4]),rev,'1' if e['v'] else '']
    a=unicodedata.normalize('NFD',e['o'][0])[0] if e['o'][0] not in 'œæ' else 'o'
    lignes[a].append(';'.join(row).rstrip(';'))
print('lettres muettes révélées',nr)
G=['a','b','c','d','e','fg','hijk','lm','no','pq','r','s','tuvwxyz']
out='/home/claude/agence-minuit/data/lex/'
for f in glob.glob(out+'*'): os.remove(f)
tot=0
for g in G:
    L=[x for a in g for x in lignes[a]]
    open(out+f'{g}.csv','w').write('mot;phon;lemme;nature;genre;nombre;freq;syll;homophones;famille;revele;exclu\n'+'\n'.join(L)+'\n'); tot+=os.path.getsize(out+f'{g}.csv')
print(tot/1e6,'Mo')
if __name__=='__main__':
    for w in "soldat dent petit gris précis lait bord camp seigneur porc sang mètre mais donc roi place pays paysan impôt mois cas travail tapisserie chant bois drap plomb gros galop tas repas succès".split():
        for a in lignes:
            for l in lignes[a]:
                if l.split(';')[0]==w: print(l)
