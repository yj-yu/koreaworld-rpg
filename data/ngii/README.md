# Shared road survey layers (agent readable)

[한국어](#한국어) | [English](#english)

## English

The owner keeps the original public road datasets in a Google Drive folder (`antigravity project/road`). Cloud agents cannot read every file there: the Drive connector refuses any file over 10 MB, and SHP/XLSX needs GIS tools. This folder holds the same data converted to plain gzipped GeoJSON so any agent (Claude, Codex, scripts) can use it with `zcat` and a JSON parser.

Every file is a `FeatureCollection` with:

- `source`: original file name, SHA-256 of the file that was converted, licence note.
- `crs_note`: coordinates are WGS84 `[lon, lat]`, rounded to 1e-6 degree (about 0.1 m). The rounding is not a statement of survey accuracy.
- `layers`: original SHP or sheet, its CRS, shape count and kept fields.
- `features`: one per source record. Every attribute is kept except internal admin columns listed below. Empty values are left out.

Read in Node:

```js
import zlib from 'node:zlib'; import fs from 'node:fs';
const fc = JSON.parse(zlib.gunzipSync(fs.readFileSync('data/ngii/seoul-a055-turn-arrows.geojson.gz')));
```

Game coordinates: use `wgs84ToLocal(lat, lon)` in `scripts/lib/ngii-hdmap.js`.

### Files

| File | Source | Features | Geometry | Used in the game now |
| --- | --- | ---: | --- | --- |
| `tunnels-n3a-a0110020.geojson.gz` | NGII continuous digital topographic map, tunnel layer N3A_A0110020 (nationwide) | 3,647 | Polygon (tunnel footprint) | No. Tunnels come from OSM. |
| `seoul-a055-turn-arrows.geojson.gz` | Seoul traffic safety facilities A055_P 방향표시 (road arrows), 2026-09-10 | 158,373 | Point | Yes, through `scripts/build-seoul-turn-arrows.mjs` |
| `seoul-a058-bus-lanes-20260213.geojson.gz` | Seoul A058_L 선규제차선, 2026-02-13 extract (bus lane lines only) | 3,249 | LineString | Yes, bus lanes |
| `seoul-crosswalks-20260824.geojson.gz` | Seoul Open Data Plaza, 교차로 및 횡단보도 시설 위치정보, 2026-08-24 | 21,775 | Point | Yes, `scripts/build-seoul-signals.mjs` |

Licence: Korea Open Government Licence Type 1 (공공누리 제1유형) for NGII and Seoul data. Credit the original publisher.

### Field codes

Tunnels (`SCLS`): `A0110020` road tunnel, `A0071213` railway tunnel. `LENG` length m, `WIDT` width m, `HEIG` height m, `NAME` name (may be missing).

A055_P road arrows (`A055_KND_C`, kind):
001 no right turn, 002 no straight, 003 no left or right turn, 004 no U-turn, 005 left, 006 right, 007 straight, 008 straight and left, 009 straight and right, 010 U-turn, 011 left and U-turn, 012 no left turn, 013 left and right, 014 straight, left and right, 015 straight and U-turn, 016 no straight or U-turn, 017 no straight or right, 018 no straight or left, 019 uphill, 020 U-turn (to the right), 021 yield, 022 bicycle only road, 023 bicycle priority road, 024 no left turn or U-turn.
`DRN` heading in degrees as stored by the source (check against the lane before relying on it), `LENX` length m.

A058_L lines (`A058_KND_C` main, `A058_KND2_` sub):
001 centre line (sub 001 yellow solid, 002 yellow dashed, 003 yellow double, 004 solid/dashed, 005 dashed/solid), 002 reversible lane (001 yellow double solid, 002 yellow double dashed), 003 U-turn zone (white dashed), 004 stop line (white solid), 005 bus lane, kerbside (001 blue solid, 002 blue dashed, 003 blue double solid, 004 blue double dashed), 006 lane line (001 white solid, 002 white dashed), 007 edge line, 008 no lane change (001 solid, 002 solid/dashed, 003 dashed/solid), 009 no parking (yellow dashed), 010 no stopping or parking, 011 variable parking, 012 guide line (white dashed), 013 bicycle crossing, 014 no stopping box, 015 bus stop box, 016 road obstacle (001 yellow, 002 white), 017 bus lane, median (as 005), 018 bicycle priority road (as 005).

Shared codes: `STAT_CDE` 001 good, 002 damaged, 003 painted, 004 worn. `EVE_CDE` 001 ground, 002 elevated, 003 underground. `ROD_GBN_CD` 001 city road (시도), 002 district road (구도). `GU_CDE` district code of the source system. `ESB_YMD` install date. `MGRNU` facility id.

Dropped admin columns (not road facts): police station codes, work and approval state, view flag, office, history ids, construction ids, managing agency, replacement date.

### NGII HD road map (정밀도로지도)

The surveyed lane map is too large for main. It lives on the branch `data-hdmap` (do not delete it):

- `hd-tiles/`: lanes, lane links, stop lines, signals, crosswalks and speed bumps decoded from the game's tiles (`public/data/hd`) by `scripts/export-hd-tiles-geojson.mjs`. No heights, only the kinds the game keeps.
- `raw/`: the full 8 V-World layers with heights, being fetched again (the old `data-hdmap-raw` branch was deleted).

```sh
git fetch origin data-hdmap --depth=1
git show FETCH_HEAD:hd-tiles/lanes.geojson.gz > lanes.geojson.gz
```

### What is still only on Drive

| Drive file | Size | Content | Status |
| --- | ---: | --- | --- |
| `A054_P(노면표시).zip` | 26.6 MB | Seoul road text markings (문자표시, e.g. 천천히, 어린이보호구역) | Not converted: over the 10 MB connector limit |
| `차선시설물현황_0724.xlsx` | 20.7 MB | Seoul lane facility points by district (2023-07-24), kind and colour | Not converted: over the limit |
| `A058_L_차선.zip` | 27.2 MB | Full Seoul A058_L lines | Used by `build-seoul-lines.mjs` from a local copy; not shared here |
| `C_UQ151.zip` | 290 MB | Urban planning road facilities (도시계획시설 도로, UPIS), road function and plan state | Not converted |
| `N3A_A0070000.zip` | 18.6 MB | NGII bridges (nationwide) | Used by `build-korea-roads.mjs` from a local copy |
| `전자지도/*.zip` | 27 to 689 MB | Road name address maps per province (TL_SPRD_*) | Used by the national road build from local copies |
| `AL_D162_*`, `AL_D164_*` | up to 154 MB | Building registers per province | Used by `build-korea-buildings.mjs` |

### Rebuild

```sh
node scripts/share-ngii-layer.mjs <zip or xlsx> --out=data/ngii/<name>.geojson.gz --drop=<cols> --source="..."
```

Exact arguments per file are in `data/ngii/sources.json`. Add `--check` to compare with the committed file.

## 한국어

소유자는 원본 공공 도로 자료를 Google Drive `antigravity project/road` 폴더에 둡니다. 클라우드 에이전트는 이 폴더를 다 읽지 못합니다. Drive 커넥터는 10 MB를 넘는 파일을 내려받지 않고, SHP와 XLSX는 GIS 도구가 필요합니다. 이 폴더는 같은 자료를 gzip GeoJSON으로 바꿔 어떤 에이전트든 `zcat`과 JSON 파서로 쓸 수 있게 합니다.

- 좌표는 WGS84 `[경도, 위도]`이고 1e-6도(약 0.1 m)로 반올림했습니다. 반올림 단위는 측량 정확도가 아닙니다.
- 원본 속성은 모두 남기고 경찰서 코드, 작업 상태 같은 관리 열만 뺐습니다. 코드 뜻은 위 영어 표와 같습니다.
- 출처: 국토지리정보원, 서울특별시 (공공누리 제1유형). 원 출처를 밝혀 씁니다.
- 터널 자료는 아직 게임에 쓰지 않았습니다. 방향표시, 버스차로, 횡단보도는 기존 빌드 스크립트가 이미 씁니다.
- 정밀도로지도(차선, 링크, 정지선, 신호, 횡단보도, 과속방지턱)는 용량 때문에 `data-hdmap` 브랜치에 있습니다. 이 브랜치는 지우지 않습니다.
- 10 MB를 넘는 A054_P 노면 문자표시, 차선시설물현황, C_UQ151 도시계획도로는 아직 Drive에만 있습니다.
