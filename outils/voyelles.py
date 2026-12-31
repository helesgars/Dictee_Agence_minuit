"""Repère les mots dont la voyelle finale dérive (« feu » qui sonne « fort »)."""
import sys,json,os
import voix_gen as V
from finales_fix import fin
from v_ph import lit
from formants import formants
import collections,numpy as np
if __name__=='__main__':
    B=collections.defaultdict(list)
    for t,k in V.T:
        if k=='phrase' or not os.path.exists(V.nomf(t)+'.mp3'):continue
        c=fin(t)
        if c in list('2eiyEaou§15@O9'):
            q=formants(lit(V.nomf(t)+'.mp3'))
            if q:B[c].append((int(q[1]),int(q[0]),t))
    for c,l in B.items():
        l.sort();m=np.median([x[0] for x in l]);print(c,len(l),'médiane F2',int(m),'| bas',[(t,a,b) for b,a,t in l[:9]],'| haut',[(t,a,b) for b,a,t in l[-4:]])
