#!/bin/sh
# Runs every hero x policy (or stakes) combination side by side. floor0 = skips the shootouts, floor2 = aces them. Usage: tools/sim-all.sh [runs]
cd "$(dirname "$0")/.." || exit 1
N=${1:-120}; O=$(mktemp -d); J=$(nproc)
{ for h in tavi brickell ansel rook juno sable; do for s in low std high; do echo "mix $s $h"; done; echo "never std $h"; echo "all std $h"; echo "mix std $h 0"; echo "mix std $h 2"; done; } |
  xargs -P "$J" -L 1 sh -c 'node tools/sim.js '"$N"' "$0" "$1" "$2" "${3:-1}" > '"$O"'/"$0-$1-$2-floor${3:-1}"'
for f in "$O"/*; do echo "[$(basename "$f")]"; cat "$f"; done; rm -r "$O"
