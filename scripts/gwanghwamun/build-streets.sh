#!/usr/bin/env bash
# 명동 거리, 강남역 사거리, 여의도 한강공원 입구 재구성 전체 재생성.
# BPY=/tmp/bpyvenv/bin/python bash scripts/gwanghwamun/build-streets.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BPY="${BPY:-python3}"
for a in myeongdong gangnam yeouido-park; do
  (cd /tmp && "$BPY" "$ROOT/scripts/gwanghwamun/gen_streets.py" "$a")
  f="$ROOT/public/models/heroes/$a-street.glb"
  (cd "$ROOT" && npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 14 -vt 12 -vn 8 && mv "$f.tmp.glb" "$f")
done
cd "$ROOT"
python3 scripts/gwanghwamun/apply_streets_meta.py
node scripts/gwanghwamun/reclass-streets.mjs
node scripts/audit-conflicts.mjs --fix
node scripts/palaces/sync-arch-after-removal.mjs
node scripts/build-playgrounds.mjs
