#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/p43-source public/p43
python3 - <<'PY'
import base64, gzip, hashlib, json, pathlib
bundle=pathlib.Path("vendor/p43/frozen-source.json.gz.b64").read_text()
raw=gzip.decompress(base64.b64decode(bundle))
assert hashlib.sha256(raw).hexdigest()=="a8d8733f14ecddc6506998fcd1ed9541446049a76936e73642a483109b4386d0"
files=json.loads(raw)
for name in ("bot.cc","bot.h","main.cc"):
    source=files["research/"+name]
    # C++ main has an implicit return 0; the renamed entry point needs it explicitly.
    if name=="main.cc":
        i=source.rfind("}")
        source=source[:i]+"    return 0;\n"+source[i:]
    pathlib.Path("build/p43-source",name).write_text(source)
PY
em++ -std=c++17 -O3 -fexceptions --no-entry \
  -Ivendor/quux -Ibuild/p43-source \
  vendor/p43/analysis_bridge.cc vendor/p43/web_bridge.cc \
  vendor/quux/{AllMoves,ApplyMove,GameState,PieceCollection,PlanetNames,SingleAction,StarSystem,WholeMove,mprintf,AIMove,AIStaticEval}.cc \
  -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,worker,node \
  -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=536870912 -sSTACK_SIZE=8388608 \
  -sEXPORTED_FUNCTIONS=_p43_call -sEXPORTED_RUNTIME_METHODS=ccall \
  -o public/p43/p43.mjs
node scripts/test-p43.mjs
