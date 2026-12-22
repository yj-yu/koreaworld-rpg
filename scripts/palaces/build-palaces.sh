#!/usr/bin/env bash
# 궁궐 전용 에셋 전체 빌드: 준비 → Blender → 양자화(gltfpack, KHR_mesh_quantization + KHR_texture_transform) → 메타 반영
# 사용: BLENDER="blender --background --python-exit-code 1 --python" bash scripts/palaces/build-palaces.sh [id ...]
# bpy 모듈(pip bpy==4.2.0)만 있으면 BLENDER="python3.11" 로도 된다.
# prepare_palaces.py needs shapely. Without it the fallback outlines move many halls.
# The shared pictures come from: python3 scripts/blender/palace_textures.py
# After a rebuild also run compress-heroes.mjs and watermark-assets.mjs --register on each changed GLB.
# palace-gyeongbokgung keeps four hand-placed colliders in landmarks-meta.json that apply_palace_meta.py would drop.
set -euo pipefail
cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-"blender --background --python-exit-code 1 --python"}
python3 scripts/palaces/prepare_palaces.py "$@"
if [[ "$BLENDER" == blender* ]]; then $BLENDER scripts/blender/gen_palaces.py -- "$@"; else $BLENDER scripts/blender/gen_palaces.py "$@"; fi
for f in public/models/heroes/palace-*.glb; do
  id=$(basename "$f" .glb)
  if grep -Fxq "$id" scripts/palaces/standalone.txt; then continue; fi
  id=${id#palace-}
  if [[ $# -gt 0 && ! " $* " =~ " $id " ]]; then continue; fi
  # 16 bits: 14 bits put stair treads up to 2.6 cm away from the walked height on the 860 m wide Gyeongbokgung
  npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 16 -vt 12 -vn 8 >/dev/null
  mv "$f.tmp.glb" "$f"
done
python3 scripts/palaces/apply_palace_meta.py
# 한양도성 성곽 구간 (궁역 메타 뒤: 궁역 히어로를 피해 선을 자른다)
python3 scripts/palaces/prepare_citywall.py
if [[ "$BLENDER" == blender* ]]; then $BLENDER scripts/blender/gen_citywall.py; else $BLENDER scripts/blender/gen_citywall.py; fi
for f in public/models/heroes/hanyang-wall-*.glb; do npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 14 -vt 12 -vn 8 >/dev/null; mv "$f.tmp.glb" "$f"; done
python3 scripts/palaces/apply_citywall_meta.py
# 근대 성당 (약현, 성공회 서울주교좌, 정동제일교회 벧엘예배당): Overture 외곽선 -> Blender
python3 scripts/palaces/prepare_churches.py >/dev/null
$BLENDER scripts/blender/gen_churches.py
for f in public/models/heroes/church-*.glb; do
  if grep -Fxq "$(basename "$f" .glb)" scripts/palaces/standalone.txt; then continue; fi
  npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 14 -vt 12 -vn 8 >/dev/null
  mv "$f.tmp.glb" "$f"
done
python3 scripts/palaces/apply_church_meta.py
# 같은 아틀라스 JPEG를 GLB마다 담지 않게 public/models/heroes/tex/로 빼서 공유 (런타임 shareTex 플러그인)
node scripts/palaces/share-textures.mjs
# 궁역 안 일반 청크 건물 제거 후 ARCH 아카이브 증분 동기화, 운동장 지문 갱신 (git HEAD 청크 기준)
node scripts/audit-conflicts.mjs --fix
node scripts/palaces/sync-arch-after-removal.mjs
node scripts/palaces/apply-hanok-roofs.mjs
node scripts/build-playgrounds.mjs
ls -la public/models/heroes/palace-*.glb
