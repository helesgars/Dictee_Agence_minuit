"""Compare la prononciation prévue par la voix (espeak) à celle de Lexique, mot par mot."""
import espeakng_loader as L,re,os,sys,unicodedata
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(L.get_library_path());EspeakWrapper.set_data_path(L.get_data_path())
from phonemizer import phonemize as _p
import det
def ph(T): return _p(T,language='fr-fr',backend='espeak',with_stress=False,strip=True,njobs=1)
def code(p):
    p=unicodedata.normalize('NFD',re.sub(r'\(\w+\)|[ˈˌː\-‿ ]','',p))
    for a,b in(('ɑ̃','@'),('ɔ̃','§'),('ɛ̃','5'),('œ̃','5'),('ø','2'),('œ','2'),('ə',''),('ɛ','e'),('ɔ','o'),('ʃ','S'),('ʒ','Z'),('ɲ','N'),('ʁ','R'),('ɥ','8'),('ɡ','g'),('ɑ','a')): p=p.replace(unicodedata.normalize('NFD',a),b)
    return re.sub(r'(.)\1',r'\1',p.replace('nj','N'))
def lx(p):
    for a,b in(('°',''),('E','e'),('O','o'),('9','2'),('1','5'),('G','ng'),('x','R')): p=p.replace(a,b)
    return re.sub(r'(.)\1',r'\1',p.replace('nj','N'))
def attendus(w):
    e=det.lex.get(w) or [x for i in range(len(w)) if w[i] in 'iu' for x in det.lex.get(w[:i]+{'i':'î','u':'û'}[w[i]]+w[i+1:],[])]
    return {lx(x[1]) for x in e}
if __name__=='__main__':
    import voix_gen as V
    T=[(t,ty) for t,ty in V.T if os.path.exists(V.nomf(t)+'.json')]
    P=ph([t for t,_ in T]);print('en anglais :',[t for (t,_),p in zip(T,P) if '(' in p])
    W=sorted({w for t,_ in T for w in re.findall(r"[a-zà-ÿœ]+(?:-[a-zà-ÿœ]+)*",t.lower().replace('’',"'")) if len(w)>1})
    n=0
    for w,p in zip(W,ph(W)):
        a=attendus(w)
        # y = [y] dans les deux systèmes ; j final, 8/y et j/i sont des variantes admises
        v=lambda s:s.replace('8','y').replace('w','u').replace('j','i').replace('ii','i').replace('2','')
        if a and v(code(p)) not in {v(x) for x in a}: n+=1;print(f"{w}:{code(p)}≠{'/'.join(a)}",end='  ')
    print('\n',n,'écarts sur',len(W))
