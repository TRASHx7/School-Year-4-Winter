#!/bin/bash
# Records, films and joins each lecture once a file called "ready" exists in its folder.
for L in "$@"; do while [ ! -f $L/ready ]; do sleep 5; done; echo "$(date +%T) $L voice"; bash build.sh voice $L 4 2>&1 | tail -4; echo "$(date +%T) $L film"; bash build.sh film $L 2>&1 | tail -4; echo "$(date +%T) $L finished"; done
echo ALL DONE
