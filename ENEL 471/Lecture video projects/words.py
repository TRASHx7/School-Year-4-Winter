# Lists the phonemes of words not seen in earlier lectures, for a quick pronunciation check.
import re,sys,json,pathlib
from kokoro_onnx import Kokoro
sys.stdout.reconfigure(encoding='utf-8');H=pathlib.Path.home()/'.cache/lecture-video'
c=pathlib.Path('build/seen.json');c.parent.mkdir(exist_ok=True);seen=set(json.loads(c.read_text()) if c.exists() else [])
k=Kokoro(str(H/'kokoro.onnx'),str(H/'voices.npz'));t=''
for l in sys.argv[1:]:
    for s in pathlib.Path(l,'script.txt').read_text(encoding='utf-8').splitlines():
        if s.startswith('['): t+=' '+re.sub(r'/[^/|{}]+/','',re.sub(r'\{(.*?)\|.*?\}',r'\1',s.split(']',1)[1]))
new=sorted({w for w in re.findall(r"[A-Za-z][A-Za-z']+",t) if len(w)>4 or w.isupper()} - seen,key=str.lower)
print('  '.join(w+' '+k.tokenizer.phonemize(w,'en-us') for w in new));c.write_text(json.dumps(sorted(seen|set(new))))
