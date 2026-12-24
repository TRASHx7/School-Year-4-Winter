#!/bin/bash
# After the main queue: refilm III-I with its corrected lines
until grep -q "ALL DONE" queue.log; do sleep 10; done
bash build.sh voice III-I 4 > redo.log 2>&1; bash build.sh film III-I >> redo.log 2>&1; echo REDO DONE >> redo.log; tail -5 redo.log
