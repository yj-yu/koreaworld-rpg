#!/usr/bin/env bash
# 광화문광장 전용 에셋 빌드: Blender(bpy) 생성 → gltfpack 양자화 → 메타 반영 → 광장 안 일반 청크 건물 제거와 ARCH 동기화
# 사용: BPY=/tmp/bpyvenv/bin/python bash scripts/gwanghwamun/build-square.sh
#   (클라우드: python3.11 -m venv /tmp/bpyvenv && /tmp/bpyvenv/bin/pip install bpy==4.2.0 shapely numpy)
#   원천 자료 갱신: python3 scripts/gwanghwamun/fetch_overture_square.py
set -euo pipefail
cd "$(dirname "$0")/../.."
ROOT=$(pwd)
BPY=${BPY:-python3.11}
(cd /tmp && "$BPY" "$ROOT/scripts/gwanghwamun/gen_square.py")
f=public/models/heroes/gwanghwamun-square.glb
npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 14 -vt 12 -vn 8 >/dev/null
mv "$f.tmp.glb" "$f"
python3 scripts/gwanghwamun/apply_square_meta.py
node scripts/gwanghwamun/fit-square.mjs --write
node scripts/audit-conflicts.mjs --fix
node scripts/gwanghwamun/strip-plaza-footways.mjs
node scripts/palaces/sync-arch-after-removal.mjs
node scripts/build-playgrounds.mjs
ls -la "$f"
