#!/bin/bash
# check slides and list new words for one lecture, side by side
bash build.sh check $1 & "$HOME/.cache/lecture-video/venv/Scripts/python.exe" words.py $1 2>/dev/null > $1/build_words.txt; wait; cat $1/build_words.txt; rm $1/build_words.txt
