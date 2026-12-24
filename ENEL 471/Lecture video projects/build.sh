#!/bin/bash
# bash build.sh check|voice|film LECTURE   (run from this folder; film = timing + rendering + joining)
S="../../.claude/skills/lecture-video-maker/scripts"; PY="$HOME/.cache/lecture-video/venv/Scripts/python.exe"; L=$2
export OMP_NUM_THREADS=3
slides(){ cat common.js $L/scenes.js > $L/slides.js; }
case $1 in
 check) slides; node $S/render.mjs check $L "${@:3}"; (cd $L/build/chk && rm -f sheet*.jpg && ls -1tr *.jpg > /dev/null && i=0; for s in $(grep '^# ' ../../script.txt | sed 's/# *//;s/ *|.*//'); do [ -f $s.jpg ] && printf "file '%s.jpg'\n" $s; done > l.txt; ffmpeg -v error -y -f concat -i l.txt -vf "scale=960:-1,tile=2x4:padding=6" sheet%d.jpg; ls sheet*);;
 phon) "$PY" $S/lecture.py phonemes $L "${@:3}";;
 voice) N=${3:-3}; for i in $(seq 0 $((N-1))); do "$PY" $S/lecture.py voice $L $i $N & done; wait;;
 film) slides; "$PY" $S/lecture.py timeline $L && { for i in 0 1 2 3; do node $S/render.mjs film $L $i 4 >/dev/null & done; wait; "$PY" $S/lecture.py assemble $L; };;
esac
