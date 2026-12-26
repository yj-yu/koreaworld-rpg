# Site models that replace shared ones

One JSON file per place, named after its landmark id. The catalogs in `../reusable` give many places one shared building. When a place gets its own model, add a file here and leave the catalog row as it is: the catalog tests then skip that place and `tests/bespoke-landmarks.mjs` checks it instead.

공용 모델을 쓰던 자리에 그 장소만의 모델을 만들면 여기에 파일을 하나 추가합니다. 공용 목록은 고치지 않습니다.

```json
{
  "hero": { "id": "place-id", "name": "한국어 이름", "gu": "인천 연수구", "lat": 37.4, "lon": 126.6, "h": 40, "exclusionRadius": 60, "exclusionOutline": [[-30, -20], [30, -20], [30, 20], [-30, 20]], "kr": 1, "est": 1 },
  "demY": 5.2,
  "meta": { "id": "place-id", "r": 36, "far": true, "near": 1800, "pre": 300, "ev": 600, "approxFacade": true, "approxDims": true, "emissiveNight": 1.2, "glb": "models/heroes/place-id.glb", "ry": 0.3, "coll": [[-30, 30, -20, 20, 40]], "yOff": 0 },
  "farShapes": [["b", 0, 0, 0, 60, 40, 40, 0, 12963548]],
  "treeClear": [37.4, 126.6, 62, "한국어 이름"],
  "i18n": { "한국어 이름": "English name", "인천 연수구": "Yeonsu-gu, Incheon" }
}
```

`exclusionOutline` is in world metres from the centre (x east, z south) and is not turned by `ry`. `coll` is in the frame of the model. `farShapes` is needed when `far` is true.

1. `node scripts/regional-landmarks/build-bespoke.mjs place-id` runs `scripts/blender/gen_hero_place_id.py`, packs the GLB and checks its budget. `--pack-only` packs the GLB already in place. `PYTHON_BPY` may name a Python that has the `bpy` module, otherwise `blender` must be on PATH.
2. `node scripts/regional-landmarks/register-bespoke.mjs` writes every file of this folder into the game tables. Run it again after a merge conflict in those tables: take the version from `main`, then run it.

`yards` (optional) lists outlines in world metres where the game sets no car park stalls, such as the paved walks of a theme park. Unlike `lawn` it leaves the paving as it is.
