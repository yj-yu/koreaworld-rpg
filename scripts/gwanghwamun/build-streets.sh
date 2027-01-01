#!/usr/bin/env bash
# 광장 지형 평탄화(멱등): for a in ddp lotte-mall seoul-station coex haeundae seomyeon dongseongno jeonju-hanok; do python3 scripts/gwanghwamun/flatten_plaza_dem.py $a; done (덱 생성 전에 실행)
# 명동, 강남역, 여의도 한강공원, 인사동, 이태원, 홍대 거리 재구성 전체 재생성.
# BPY=/tmp/bpyvenv/bin/python bash scripts/gwanghwamun/build-streets.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BPY="${BPY:-python3}"
for a in myeongdong gangnam yeouido-park insadong itaewon hongdae garosugil seongsu ddp lotte-mall apgujeong yeonnam euljiro namdaemun seochon mangwon gwangjang gyeongnidan saenae sinchon konkuk yeonnamdong ikseon bukchon daehakro mullae jonggak sindang gangnam-alley seoul-station coex haeundae seomyeon dongseongno jeonju-hanok; do
  (cd /tmp && "$BPY" "$ROOT/scripts/gwanghwamun/gen_streets.py" "$a")
  # The market exporter packs its own 16-bit positions and UVs.
  if [[ "$a" == myeongdong ]]; then continue; fi
  f="$ROOT/public/models/heroes/$a-street.glb"
  (cd "$ROOT" && npx gltfpack -i "$f" -o "$f.tmp.glb" -kn -km -vp 14 -vt 12 -vn 8 && mv "$f.tmp.glb" "$f")
done
cd "$ROOT"
python3 scripts/gwanghwamun/apply_streets_meta.py
node scripts/gwanghwamun/street-trees-to-engine.mjs   # 각진 덩어리 나무를 지우고 엔진 가로수 자리(treePts)로 옮긴다
node scripts/gwanghwamun/fit-plaza-paving.mjs --write
node scripts/fit-seoul-station-lights.mjs --write
node scripts/gwanghwamun/reclass-streets.mjs
node scripts/audit-conflicts.mjs --fix
node scripts/palaces/sync-arch-after-removal.mjs
node scripts/build-playgrounds.mjs
