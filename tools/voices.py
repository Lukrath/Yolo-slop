"""Usage: python3 tools/voices.py 12 15 [--check] [--out DIR]   Re-records those heroes and updates kitebound/voice.js.
Needs: pip install sherpa-onnx soundfile numpy, plus ffmpeg. Speech model: Supertonic 3 (MIT), downloaded on first use."""
import sys, json, re, pathlib, subprocess, tempfile, argparse
import numpy as np, soundfile as sf, sherpa_onnx as so
from voice_lines import L, SH
A=argparse.ArgumentParser(); A.add_argument('ids',nargs='+',type=int); A.add_argument('--check',action='store_true'); A.add_argument('--out'); A=A.parse_args()
GAME=pathlib.Path(__file__).resolve().parent.parent/'kitebound'; CACHE=pathlib.Path.home()/'.cache/yolo-voices'; SR=44100
def fetch(kind,name):
    d=CACHE/name
    if not d.exists(): CACHE.mkdir(parents=True,exist_ok=True); print('downloading',name); subprocess.run(f'curl -fsSL https://github.com/k2-fsa/sherpa-onnx/releases/download/{kind}/{name}.tar.bz2 | tar xj -C "{CACHE}"',shell=True,check=True)
    return d
D=fetch('tts-models','sherpa-onnx-supertonic-3-tts-int8-2026-05-11')
def tts():
    s=so.OfflineTtsSupertonicModelConfig(f'{D}/duration_predictor.int8.onnx',f'{D}/text_encoder.int8.onnx',f'{D}/vector_estimator.int8.onnx',f'{D}/vocoder.int8.onnx',f'{D}/tts.json',f'{D}/unicode_indexer.bin',f'{D}/voice.bin')
    m=so.OfflineTtsModelConfig(); m.supertonic=s; m.num_threads=2
    return so.OfflineTts(so.OfflineTtsConfig(model=m))
def say(t,text,lang,sid,speed=1.0,steps=10):
    g=so.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.extra={'lang':lang}
    a=t.generate(text,g); return np.array(a.samples,dtype=np.float32),a.sample_rate
def trim(x):
    e=np.convolve(abs(x),np.ones(441)/441,'same'); i=np.where(e>.005)[0]; return x[max(0,i[0]-900):i[-1]+2600] if len(i) else x[:1000]
def voice(x,p,shout,el):
    n=len(x); u=np.linspace(0,1,n); r=p*np.ones(n)*(1+(.07*np.sin(np.pi*np.minimum(1,u*1.3)) if shout else 0)); pos=np.cumsum(r); pos=pos[pos<n-1]; x=np.interp(pos,np.arange(n),x)
    x=x/max(.01,abs(x).max()); X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=np.where(f<90,(f/90)**2,1)*(1+(.9 if shout else .3)*np.exp(-((f-2800)/1500)**2)); x=np.fft.irfft(X,len(x)); x/=max(.01,abs(x).max())
    d=2.6 if shout else 1.5; x=np.tanh(x*d)/np.tanh(d)
    if el==4: # elves get a little forest echo
        y=np.zeros(len(x)+9000); y[:len(x)]+=x
        for q,(dl,g) in enumerate([(2600,.22),(5200,.12),(8200,.06)]): y[dl:dl+len(x)][:len(y)-dl]+=x[:len(y)-dl]*g
        x=y
    k=400; x[:k]*=np.linspace(0,1,k); x[-k:]*=np.linspace(1,0,k); rms=np.sqrt((x*x).mean()); return np.clip(x*min(.17/rms,.95/abs(x).max()),-1,1)
def record(t,i):
    sid,p,sp,lg,ls=L[i]; buf=[np.zeros(2200)]; at=2200; C=[]; W=[]
    for q,tx in enumerate([a for a,_ in ls]+SH[lg]):
        short=q>5 or q==4; best=None
        for _ in range(3): # keep the liveliest of three takes
            x,_sr=say(t,tx,lg,sid,sp*(.84 if short else .86),12); x=trim(x); sc=np.sqrt((x*x).mean())*(1 if SR*.16<len(x)<SR*(1.3 if short else 3) else .1)
            if best is None or sc>best[0]: best=(sc,x)
        x=voice(best[1],p,q in(1,2,3,4) or q>5,i//4); C.append([round(at/SR,3),round(len(x)/SR,3)]); W.append(x); buf+=[x,np.zeros(6600)]; at+=len(x)+6600
    out=pathlib.Path(A.out) if A.out else GAME/'voice'; out.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f: sf.write(f.name,np.concatenate(buf),SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f.name,'-ac','1','-ar','32000','-b:a','56k',str(out/f'v{i:02d}.mp3')],check=True)
    return {'c':C,'t':[list(z) for z in ls]},W
def check(i,W):
    d=fetch('asr-models','sherpa-onnx-whisper-small'); lg=L[i][3]
    if lg=='it': return print('  invented language, nothing to check')
    r=so.OfflineRecognizer.from_whisper(encoder=str(d/'small-encoder.int8.onnx'),decoder=str(d/'small-decoder.int8.onnx'),tokens=str(d/'small-tokens.txt'),language=lg,num_threads=2,tail_paddings=800)
    for q in (0,1,2,3,5): s=r.create_stream(); s.accept_waveform(SR,np.concatenate([np.zeros(8000),W[q],np.zeros(12000)]).astype('f4')); r.decode_stream(s); print('  ',L[i][4][q][0],'=>',s.result.text.strip())
t=tts(); f=GAME/'voice.js'; head,body=f.read_text().split('const VOICE = '); V=json.loads(body.rstrip().rstrip(';'))
for i in A.ids:
    V[str(i)],W=record(t,i); print('hero',i,[c[1] for c in V[str(i)]['c']])
    if A.check: check(i,W)
(pathlib.Path(A.out)/'voice.js' if A.out else f).write_text(head+'const VOICE = '+json.dumps(V,ensure_ascii=False,separators=(',',':'))+';\n')
