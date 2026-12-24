"""Voice, timing and assembly. Run with ~/.cache/lecture-video/venv/bin/python lecture.py CMD PROJECT_DIR [args]
  phonemes DIR          print the phonetic text of lines that hold words the voice often gets wrong (--all for every line)
  voice DIR [i n]       record every line not recorded yet; i n = this is worker i of n
  timeline DIR          lay out audio, cue times and captions -> build/tl.json, build/voice.wav, build/lecture.srt
  assemble DIR          join rendered scenes with sound, captions and chapters -> the final mp4 in DIR
"""
import sys,re,json,math,os,hashlib,subprocess
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')  # Windows consoles default to cp1252, which cannot print IPA
cmd=sys.argv[1];P=Path(sys.argv[2]).resolve();B=P/'build';W=B/'wav';W.mkdir(parents=True,exist_ok=True)
H=Path(os.environ.get('LECTURE_CACHE',Path.home()/'.cache/lecture-video'))
C=dict(title='Lecture',output='Lecture.mp4',voice='am_michael',speed=.97,caption_replace={});C.update(json.loads((P/'project.json').read_text(encoding='utf-8')))
SR=24000;FPS=30;MARK=re.compile(r'\{(.*?)\|(.*?)\}')
def scenes():
    S=[]
    for n,l in enumerate((P/'script.txt').read_text(encoding='utf-8').splitlines(),1):
        l=l.strip()
        if l.startswith('# '):
            i,_,t=l[2:].partition('|');S.append(dict(id=i.strip(),chapter=(t or i).strip(),segs=[]))
        elif l:
            m=re.match(r'\[(.*?)\]\s*(.+)',l)
            if not m: sys.exit(f'script.txt line {n}: expected "[cues] sentence", got: {l[:60]}')
            cues=m[1];p=re.search(r'pause ([\d.]+)',cues)
            S[-1]['segs'].append(dict(cues=re.sub(r';?\s*pause [\d.]+','',cues).strip('; '),pause=float(p[1]) if p else 0,text=m[2]))
    ids=[s['id'] for s in S]
    if len(ids)!=len(set(ids)): sys.exit('duplicate scene id in script.txt')
    return S
def spoken(t): return MARK.sub(lambda m:m[1],t)
def caption(t):
    t=MARK.sub(lambda m:m[2],t)
    for a,b in C['caption_replace'].items(): t=t.replace(a,b)
    return t
def wav(g): return W/(hashlib.sha1(f"{spoken(g['text'])}|{C['voice']}|{C['speed']}".encode()).hexdigest()[:16]+'.wav')
def engine():
    from kokoro_onnx import Kokoro
    return Kokoro(str(H/'kokoro.onnx'),str(H/'voices.npz'))
def phon(k,t):
    # {/ipa/|caption} is spoken from the given phonemes; everything else goes through the engine's own dictionary
    lang='en-gb' if C['voice'][0]=='b' else 'en-us';out=''
    for i,x in enumerate(re.split(r'/([^/|{}]+)/(?![\w])',spoken(t))):
        if i%2: out=out.rstrip()+' '+x
        elif x.strip():
            q=k.tokenizer.phonemize(x.strip(),lang);out+=q if x.lstrip()[0] in '.,!?;:' else ' '+q
    return re.sub(r'\s+([.,!?;:])',r'\1',out).strip().replace('ɑːɹɹˈɛf','ɑːɹ ˈɛf')
RISK=re.compile(r"\b(use|uses|used|read|lead|live|lives|close|separate|increase\w*|decrease\w*|estimate|record|records|present|object|content|minute|wind|tear|bow|converse|contract|project|a is|interfere\w*|[A-Z]{2,}|[A-Z]\w*[a-z]{6,})\b")
if cmd=='phonemes':
    k=engine()
    for s in scenes():
        for i,g in enumerate(s['segs']):
            if '--all' in sys.argv or RISK.search(spoken(g['text'])): print(f"{s['id']} {i} | {g['text']}\n    {phon(k,g['text'])}")
elif cmd=='voice':
    import soundfile as sf
    i,n=(int(x) for x in sys.argv[3:5]) if len(sys.argv)>4 else (0,1);k=engine()
    J=[g for s in scenes() for g in s['segs'] if not wav(g).exists()]
    for g in J[i::n]:
        p=phon(k,g['text'])
        if len(p)>500: print('LONG LINE, split it in two:',g['text'][:70],flush=True)
        a,r=k.create(p,voice=C['voice'],speed=C['speed'],is_phonemes=True);t=W/f'tmp{i}.wav';sf.write(t,a,r);t.replace(wav(g))
    print(f'voice worker {i} done, {len(J[i::n])} lines',flush=True)
elif cmd=='timeline':
    import numpy as np,soundfile as sf
    S=scenes();audio=[];srt=[];T0=0
    miss=sum(not wav(g).exists() for s in S for g in s['segs'])
    if miss: sys.exit(f'{miss} lines not recorded yet: run voice first')
    def split(t):
        out=[]
        for s in re.split(r'(?<=[.?!]) +',t):
            while len(s)>84:
                c=[m.end() for m in re.finditer(', ',s[:84]) if m.end()>25];q=c[-1] if c else s.rfind(' ',0,80)+1
                if len(s)-q<14: q=s.rfind(' ',0,len(s)//2+8)+1
                out.append(s[:q].strip());s=s[q:]
            if out and len(s)<25 and len(out[-1])+len(s)<60: out[-1]+=' '+s
            else: out.append(s)
        return out
    ts=lambda t:f"{int(t//3600):02d}:{int(t//60%60):02d}:{t%60:06.3f}".replace('.',',')
    for s in S:
        t=.7;buf=[np.zeros(int(t*SR))];cs=[]
        for i,g in enumerate(s['segs']):
            a,_=sf.read(wav(g));ix=np.where(abs(a)>.012)[0];a=a[max(0,ix[0]-600):ix[-1]+2400].copy();a[:120]*=np.linspace(0,1,120);a[-1200:]*=np.linspace(1,0,1200)
            d=len(a)/SR;cs.append(dict(t=round(max(.1,t-.12),3),s=g['cues']));K=split(caption(g['text']));n=sum(len(c)+4 for c in K);u=T0+t
            for c in K: e=u+d*(len(c)+4)/n;srt.append((u,e,c));u=e
            gap=(.45 if i<len(s['segs'])-1 else .9)+g['pause'];buf+=[a,np.zeros(int(gap*SR))];t+=d+gap
        b=np.concatenate(buf);N=math.ceil(len(b)/SR*FPS);audio.append(np.pad(b,(0,N*SR//FPS-len(b))));s.update(N=N,cs=cs,T0=T0);T0+=N/FPS
    sf.write(B/'voice.wav',np.concatenate(audio),SR);(B/'tl.json').write_text(json.dumps(S),encoding='utf-8',newline='\n')
    (B/'lecture.srt').write_text('\n'.join(f"{i+1}\n{ts(a)} --> {ts(b)}\n{c}\n" for i,(a,b,c) in enumerate(srt)),encoding='utf-8',newline='\n')
    print(f'{T0/60:.1f} minutes, {len(S)} scenes')
elif cmd=='assemble':
    S=json.loads((B/'tl.json').read_text(encoding='utf-8'));miss=[s['id'] for s in S if not (B/'out'/f"{s['id']}.mp4").exists()]
    if miss: sys.exit(f'not rendered: {miss}')
    (B/'cat.txt').write_text(''.join(f"file 'out/{s['id']}.mp4'\n" for s in S),encoding='utf-8',newline='\n')
    (B/'meta.txt').write_text(f";FFMETADATA1\ntitle={C['title']}\n"+''.join(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(s['T0']*1000)}\nEND={int((s['T0']+s['N']/FPS)*1000)}\ntitle={s['chapter']}\n" for s in S),encoding='utf-8',newline='\n')
    o=P/C['output']
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i','cat.txt','-i','voice.wav','-i','lecture.srt','-i','meta.txt','-map','0:v','-map','1:a','-map','2:s','-map_metadata','3','-map_chapters','3','-c:v','copy','-af','highpass=f=60,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000','-c:a','aac','-b:a','160k','-c:s','mov_text','-metadata:s:s:0','language=eng','-movflags','+faststart',str(o)],cwd=B,check=True)
    v=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=nb_frames','-of','csv=p=0',str(o)],capture_output=True,text=True).stdout.strip().strip(',')
    want=sum(s['N'] for s in S);print(o,f'{o.stat().st_size/1e6:.0f} MB, {v} frames',"OK" if int(v)==want else f'MISMATCH, expected {want}')
else: sys.exit(__doc__)
