#!/usr/bin/env bash
# 서울광장, 청계광장 전용 에셋 빌드: 지형 보정 → Blender(bpy) 생성 → gltfpack 양자화 → 메타 반영 → 광장 안 청크 건물, 보행로 리본 제거와 ARCH 동기화
# 사용: BPY=/tmp/bpyvenv/bin/python bash scripts/gwanghwamun/build-city-plazas.sh
#   (클라우드: python3.11 -m venv /tmp/bpyvenv && /tmp/bpyvenv/bin/pip install bpy==4.2.0 shapely numpy)
#   원천 자료 갱신: python3 scripts/gwanghwamun/fetch_overture_square.py 2026-11-18.0 seoul-plaza
set -euo pipefail
cd "$(dirname "$0")/../.."
ROOT=$(pwd)
# 청계광장만 다시 굽는 경우 지형, 다른 광장, 스프링, 청크, 공용 JSON을 쓰지 않는다.
pack_cheonggye_plaza() {
  local target=public/models/heroes/cheonggye-plaza.glb
  node_modules/.bin/gltfpack -i "$target" -o "$target.tmp.glb" -cc -ke -kn -km -vp 15 -vt 12 -vn 8
  mv "$target.tmp.glb" "$target"
  node scripts/watermark-assets.mjs --file "$target"
}
if [[ ${1-} == --falls-only ]]; then
  if [[ -n ${BPY-} ]]; then
    "$BPY" scripts/gwanghwamun/gen_city_plazas.py cheonggye-plaza
  else
    blender -b --factory-startup -t 1 --python-use-system-env --python-exit-code 1 \
      -P scripts/gwanghwamun/gen_city_plazas.py -- cheonggye-plaza
  fi
  pack_cheonggye_plaza
  exit 0
fi
BPY=${BPY:-python3.11}
python3 scripts/gwanghwamun/flatten_seoul_plaza_dem.py
python3 scripts/gwanghwamun/trim_cheonggye_head_cover.py
for a in seoul-plaza cheonggye-plaza; do
  (cd /tmp && "$BPY" "$ROOT/scripts/gwanghwamun/gen_city_plazas.py" "$a")
  if [[ $a == cheonggye-plaza ]]; then pack_cheonggye_plaza; continue; fi
  f=public/models/heroes/$a.glb
  npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 14 -vt 12 -vn 8 >/dev/null
  mv "$f.tmp.glb" "$f"
done
(cd /tmp && SPRING_ONLY=1 "$BPY" "$ROOT/scripts/blender/gen_a47_cheonggye_spring.py")
f=public/models/heroes/cheonggye-spring.glb; npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 14 -vt 12 -vn 8 >/dev/null; mv "$f.tmp.glb" "$f"
python3 scripts/gwanghwamun/apply_city_plazas_meta.py
node scripts/gwanghwamun/street-trees-to-engine.mjs seoul-plaza --all
node scripts/gwanghwamun/strip-plaza-pines.mjs
node scripts/audit-conflicts.mjs --fix
for a in seoul-plaza cheonggye-plaza; do node scripts/gwanghwamun/strip-plaza-footways.mjs "$a"; done
node scripts/palaces/sync-arch-after-removal.mjs
node scripts/build-playgrounds.mjs
ls -la public/models/heroes/seoul-plaza.glb public/models/heroes/cheonggye-plaza.glb public/models/heroes/cheonggye-spring.glb
