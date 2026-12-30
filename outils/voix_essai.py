import sherpa_onnx as S,numpy as np,time,re,soundfile as sf,sys,json
D='/home/claude/dl/voix/'
def piper(n):
    d=D+f'vits-piper-fr_FR-{n}/';return S.OfflineTts(S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(vits=S.OfflineTtsVitsModelConfig(model=d+f'fr_FR-{n}.onnx',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',length_scale=1.12,noise_scale=.5,noise_scale_w=.6),num_threads=2)))
def kokoro():
    d=D+'kokoro-multi-lang-v1_0/';return S.OfflineTts(S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(kokoro=S.OfflineTtsKokoroModelConfig(model=d+'model.onnx',voices=d+'voices.bin',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',lang='fr'),num_threads=2),silence_scale=1.0))
def asr():
    d=D+'sherpa-onnx-whisper-small/small-';return S.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',language='fr',task='transcribe',num_threads=2)
def ecoute(r,a,sr):
    s=r.create_stream();p=np.zeros(int(sr*.4),np.float32);s.accept_waveform(sr,np.concatenate([p,a,p]));r.decode_stream(s);return s.result.text.strip()
if __name__=='__main__':
    T=["une tapisserie.","l'histoire.","un conquérant.","apercevoir.","précieuse.","un impôt.","la faim.","aujourd'hui.","d'abord.","le duc.","un trône.","équipé.","La reine brode une grande tapisserie.","Le chevalier va combattre le dragon.","Tu veux une pomme ou une poire ?","Le maitre écrit au tableau."]
    r=asr()
    for n,t,sid in(('siwis-medium',piper('siwis-medium'),0),('kokoro',kokoro(),30)):
        t0=time.time();dur=0;L=[]
        for x in T:
            a=t.generate(x,sid=sid,speed=.95);y=np.array(a.samples,np.float32);dur+=len(y)/a.sample_rate;L.append((x,ecoute(r,y,a.sample_rate),round(len(y)/a.sample_rate,2),round(float(np.abs(y).max()),2)))
        print('==',n,'temps',round(time.time()-t0,1),'pour',round(dur,1),'s');[print('  ',l) for l in L]
