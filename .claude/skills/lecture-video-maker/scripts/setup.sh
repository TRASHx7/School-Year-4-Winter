#!/bin/bash
# One-time setup per session: Kokoro voice model (from npm), Python env, Playwright check. Safe to re-run.
set -e
H="${LECTURE_CACHE:-$HOME/.cache/lecture-video}"; mkdir -p "$H/dl"; cd "$H"
SHA=fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478
if ! echo "$SHA  kokoro.onnx" | sha256sum -c --status 2>/dev/null; then
  cd dl; for p in kokoro-q8-shards@1.0.0 kokoro-js@1.2.1; do npm pack "$p" --ignore-scripts >/dev/null 2>&1; done
  mkdir -p m v; tar xzf kokoro-q8-shards-1.0.0.tgz -C m; tar xzf kokoro-js-1.2.1.tgz -C v
  cat m/package/kokoro-q8.part{0,1,2,3,4,5}.bin > ../kokoro.onnx; mkdir -p ../voices; cp v/package/voices/[ab][fm]_*.bin ../voices/; cd ..; rm -rf dl
  echo "$SHA  kokoro.onnx" | sha256sum -c
fi
[ -x venv/bin/python ] || [ -x venv/Scripts/python.exe ] || python3 -m venv venv
PY=venv/bin/python; [ -x "$PY" ] || PY=venv/Scripts/python.exe  # Windows venv layout
"$PY" -c "import kokoro_onnx,soundfile" 2>/dev/null || "$PY" -m pip -q install kokoro-onnx soundfile
"$PY" - <<'P'
import numpy as np,glob,os
np.savez('v.npz',**{os.path.basename(f)[:-4]:np.fromfile(f,dtype=np.float32).reshape(-1,1,256) for f in glob.glob('voices/*.bin')});os.replace('v.npz','voices.npz')
P
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing"; exit 1; }
[ -d "$(npm root -g)/playwright" ] || [ -d "$H/node_modules/playwright" ] || (npm --prefix "$H" install playwright >/dev/null && "$H/node_modules/.bin/playwright" install chromium)
echo "ready. voices: $(ls voices | sed 's/.bin//' | tr '\n' ' ')"
