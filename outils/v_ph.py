import json,sys,os,re,numpy as np,subprocess,io
import voix_gen as V,voix_essai as VE
def lit(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','24000','-'],capture_output=True).stdout;return np.frombuffer(b,np.float32)
if __name__=='__main__':
    r=VE.asr()
    for t,ty in V.T:
        if 'chanteu' in t.lower() and os.path.exists(V.nomf(t)+'.json'):
            y=lit(V.nomf(t)+'.mp3');e=VE.ecoute(r,y,24000);print(ty,'|',t,'|',e,'|',round(V.dist(V.ph(t),V.ph(e)),2),round(len(y)/24000,2))
