"""Formants de la dernière voyelle : pour distinguer « feu » [ø] de « fort » [ɔ] quand la reconnaissance vocale hésite."""
import numpy as np
from scipy.signal import resample_poly
from scipy.linalg import solve_toeplitz
def formants(y,sr=24000):
    x=resample_poly(np.asarray(y,float),10000,sr);n=300;e=np.array([np.sqrt((x[i:i+n]**2).mean()) for i in range(0,len(x)-n,100)]);v=e>.35*e.max()
    fin=[i for i in range(len(v)) if v[i]];
    if not fin:return None
    j=fin[-1];i=j
    while i>0 and v[i-1]:i-=1
    i=max(i,j-22);R=[]
    for k in range(i+1,j):
        s=x[k*100:k*100+n]*np.hamming(n);s=np.append(s[0],s[1:]-.95*s[:-1]);r=np.correlate(s,s,'full')[n-1:n+12];r[0]*=1.0001
        a=np.r_[1,-solve_toeplitz(r[:12],r[1:13])];z=np.roots(a);z=z[z.imag>.01];f=np.angle(z)*10000/2/np.pi;b=-np.log(abs(z))*10000/np.pi
        f=sorted(f[(b<500)&(f>200)]);
        if len(f)>1:R.append(f[:2])
    return tuple(np.median(np.array(R),0).round().astype(int)) if R else None
