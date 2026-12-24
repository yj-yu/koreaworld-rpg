# 아티움 앞 광장 / The Artium forecourt

삼성역 5, 6번 출구와 아티움을 잇는 광장이다. 타원 바닥과 조형물의 중심,
화단, 낮은 벽의 위치는 지도 기준이다. 사진 속 은빛 타원체와 기둥, 돌기둥의
금속 고리, 황동색 테두리와 푸른 보행선은 사진을 참고해 직접 모델링했다.
기둥 간격, 높이와 재료, 야간 빛은 추정했다. 새로운 상호나 광고를 넣지 않았다.

실제 밀레니엄 플라자는 아래층에 있다. 지하를 파지 않고 기존 경사면에
하부 상가의 밝은 벽과 통행로를 축약했다. 사진의 하얀 석주는 광장 네 방향
이음부를 기준으로 투영한 위치에서 약 2.7m 북쪽으로 옮겨 게임의 보도 경계를
보존했다. 지하 설비 용도와 운영 시간은 확인하지 못했다. 세 번째 직사각형
외함은 6번 출구 직선 보행로와 겹쳐 제외했다.

OpenStreetMap locates the oval paving, sculpture, three strips of planting
and the lower plaza. The silver ovoid, open ring, globe inlay, joints and
blue path are original reconstructions from photographs. Materials,
dimensions, individual uprights and night lighting are visual estimates.
The pale marker sits about 2.7 game metres north of the position estimated
from the four radial crossings, clear of the pavement boundary.

The game keeps the existing walking grade. The recessed facade represents
the edge of the underground mall without cutting a basement into the
terrain. A third mapped rectangular enclosure would obstruct the direct
approach from exit 6 and is omitted. The function of these structures is
unverified. Individual posts are collidable and leave gaps. The curved
crowns have approximate collision heights. The narrow arch is decorative.

## 근거 / Sources

- Overture Maps 2026-11-18.0, © OpenStreetMap contributors, ODbL.
  `data/gwanghwamun/overture-coex.json` / World Trade Center Seoul parcel
  `9f94189c-de14-3810-9820-88fd253f0b2d`, Yeongdong-daero
  `ed61119d-686d-4d28-8a0a-0e6687c6366b`, two rectangles tagged wall
  `fb5b12e9-48ed-3790-b33b-c9dbea70cc27` and
  `ff3255bb-f16b-3f40-b3d7-0dfe82cf66fd`, two patches tagged grass
  `ea3a2c16-8fbf-397d-8b11-7f20aee61fbd` and
  `ca366010-699a-390e-b89d-fd9484ef888c`.
- [© OpenStreetMap contributors / ODbL](https://www.openstreetmap.org/copyright).
  [타원 광장 / paving](https://www.openstreetmap.org/way/838309246),
  [조형물 / sculpture](https://www.openstreetmap.org/way/838309247),
  [밀레니엄 플라자 / lower plaza](https://www.openstreetmap.org/way/74056399),
  [경계벽 / perimeter](https://www.openstreetmap.org/way/838309248),
  [화단 / grass](https://www.openstreetmap.org/way/838309245),
  [남쪽 외함 / omitted enclosure](https://www.openstreetmap.org/way/838309242),
  [5번 출구 / exit 5](https://www.openstreetmap.org/node/3404873904),
  [6번 출구 / exit 6](https://www.openstreetmap.org/node/3404873903).
- [선큰 보행로 / Lower mall walkway](https://commons.wikimedia.org/wiki/File:20250613_%EC%BD%94%EC%97%91%EC%8A%A4%EB%AA%B0_%EB%B6%80%EA%B7%BC.jpg)
- [낮의 포장과 북측 화단 / Day view](https://commons.wikimedia.org/wiki/File:Park_Hyatt_Seoul_view.jpg)
- [거리에서 본 측면 / Street view](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_2.jpg)
- [야간 외함과 조경 조명 / Evening view](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_3.jpg)
- [광장과 무역센터 / Forecourt layout](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)

No reference photograph, commercial advertisement or raw survey is included.
The mesh has one material. A second UV channel reads static light pools
from the same image. Vertex tint shades the base of the stone housings and
the lobby even when shadow maps are off. The baked skyline on the ovoid
is static. The tree exclusion is 14 m around the mapped sculpture. The
regression checks that it clears exactly three existing trees and preserves
all other tree transforms, apart from original terrain fitting.

## 밀레니엄 플라자 상가 / Lower mall edge

[삼성역 교차로 사진 4](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_4.jpg),
[사진 5](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_5.jpg)와
사진 7에서 통로 한쪽을 따라 밝은 면이 반복되고 푸른 바닥 가까이로 빛이
번진다. 게임에서는 기존 세 구간의 덮개 아래 유리를 뒤로 물리고 그 앞에
빛을 퍼뜨리는 반투명 유리의 질감을 표현했다. 밝은 면의 수와 깊이, 유리의
재료와 광량은 사진을 바탕으로 추정했다. 기존 통행로 세 곳은 열어 두었다.
가까운 바닥은 12m 격자에 맞춰 줄눈을 반복하고 조명은 길 전체에 걸쳐
이어지도록 했다. 상가와 기존 두 전광판은 더 밝은 빛을 낼 수 있는 범위를
확보하고, 조형물과 화단은 기존 밝기를 유지하도록 조정했다.

Views 4, 5 and 7 of the intersection show a row of bright returns beside
the blue paving. Within each of the three existing lengths of coping,
the shop glazing sits 43 cm behind the luminous faces. The count, depth,
finish and light levels are artistic estimates. The same model coordinates
anchor the lights and their spill in the existing night UVs. The three
crossings and the walking surface retain their previous dimensions.
The blue inlay runs on 12 m tiles at about 7 texels per metre along the
walk, up from 2.6. Its separate lighting coordinates span all four tiles.
The glazing and the two existing displays share a higher light range.
Compensation in linear colour keeps the sculpture and planting close to
their former levels. The plaza still uses one 256 by 512 atlas and one draw.

### 상가 높이와 계단 / Shop height and seating steps

2025년 6월 남쪽을 향한 사진에서 사람이 서 있는 높이와 비교하면 밝은
외장판 아래로 한 층의 유리면이 보인다. 기존 세 벽의 바닥 윤곽을
유지하면서 상단을 각 구간에서 가장 높은 지면 기준 4.08m로 올렸다.
유리를 43cm 안으로 들이고 세로틀과 가로대를 넣었다. 화면 위의 검은
사다리꼴 덮개와 양쪽을 감싸는 빛은 사진에서, 푸른 바탕 위의 곡선은
직접 그린 도안에서 가져왔다. 맞은편 계단과
화단은 [아티움](station_artium.md) 모델에 넣었다. 이 변경에는 추가
지형 조정이 없다.

The June 2025 view shows a full shop floor under a folded light grey
fascia. The tops of the three existing walls sit 4.08 game metres above
the highest ground sample in each section. The glass is recessed 43 cm
behind the light boxes. Thin steel frames and a transom separate the
panes. The dark trapezoids over the six displays follow the June view.
An original abstract drawing turns from the front to both sides of each
display. The [Artium model](station_artium.md) includes the seating steps
and the planted strips opposite. The footprint and terrain stay as they
were after the two fits below.

## 높이와 보행 / Elevation and walking

The fit operates on the processed `height_7_6.bin` only. The two 13.8 m
nodes east of the doorway were below both the sidewalk and the building.
Their source error is unknown. The new levels are estimates for this game.
They are independent of real-world altitude above sea level.

The 10 m lattice retains the road mesh, building and exit samples, prop
bases and 100 m overview nodes. The pilot fit penalized steep faces,
slope changes and local reversals towards the boulevard. The shipped
decimetre controls include final adjustments along the approach. Keep
the existing and fitted rows paired so changes can be tested against
the same tile. A changed local survey should trigger a fresh fit.

The test samples 500 equal intervals along an 85.5 m straight traverse,
starting at local `(77.36,98.76)` and ending at `(24,32)` in the Artium
frame. Extra vertical travel is the sum of absolute height changes less
the absolute end-to-end rise. The sampled route drops from 10.84 to
2.22 m of extra vertical travel. Its steepest downhill and uphill
grades change from −39.2% and +36.9% to −10.7% and +18.2%. These grades
describe the walking direction only. The north shoulder still has a
steep cross-slope where the two existing street levels are close together.

이 수치는 게임 안의 지형을 같은 경로에서 비교한 값이다. 경사가 가장 큰
북측 가장자리는 건물과 도로 높이를 고정했을 때 여전히 약 58%다. 실제 현장의
경사나 접근성 기준을 의미하지 않는다. 광장 모델은 게임과 같은 대각선으로
지형을 나눈 뒤 경계와 포장 이음매에서 절단한다. 보행면과 화단 높이는
겹침을 피하도록 각각 지면에서 4.3cm와 15.3cm 올렸다.

## 5번 출구의 경사 / South approach

5번 출구에서 조형물 옆을 지나는 길은 쇠기둥보다 지형 자체가 문제였다.
남쪽 13개 지점만 다듬어 인위적인 내리막과 오르막을 줄였다. 앞선 6번
출구 작업과 여덟 지점이 겹쳐 두 작업을 합친 격자점 수는 41개다.
게임의 10m 지형 격자가 남긴 경사까지 없앨 수는 없었다. 기존 동서 보도와
건물의 고도 차를 유지하므로 사진 속 평지보다 기울어 보인다.

The earlier fit addresses the approach from exit 6. The south pass
adjusts 13 controls around the sculpture, 8 of which were touched by that
fit. The two passes together adjust 41 original nodes. The test compares
201 equal-distance samples along the straight walk from exit 5
`(48.96,130.56)` to `(24,32)` with and without this south pass. Extra
ascent and descent go from 3.87 to 1.00 game metres. The largest absolute
grade between adjacent samples changes from 32.3% to 19.3%. The exit 6
route retains its previous profile. These values describe a game surface,
not measured gradients at the station. The four tree surrounds follow the
remaining procedural trunks and use the same terrain split as the paving.

광장 포장 영역에 들어간 격자점 (7400, 6350)에는 나무가 자라지 않는다.
네 번째 보호판은 가까운 나무의 밑동 (7406.502, 6345.311)에 맞춘다.
좌표는 게임에서 생성한 나무의 위치이며 실제 식재 위치는 추정이다.

The paved cell at (7400, 6350) no longer grows a tree. The fourth grate
follows the nearest remaining trunk at (7406.502, 6345.311). These are
procedural positions in game coordinates. Real planting positions are estimates.

## 5번 출구 앞 보행로 / Exit 5 paving

지도에서 5번 출구와 약 1.6m 떨어진 (7440,6390) 격자점 하나가 숲으로
분류돼 테헤란로 쪽 보행로 전체가 흙색으로 보였다. 무역센터 부지 윤곽과
[사거리 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)에서
광장을 확인했다. [공사 안내](https://commons.wikimedia.org/wiki/File:20250930_2호선_삼성역_공사안내표지판.jpg)를
고려해 지상 통로 경계는 기존 지도에 따랐다. `paveExitFive`는 이 한 점의
피복만 일반 지면으로 돌리고 기존 높이, 통행로와 식재를 유지한다.

A forest sample at (7440,6390) coloured the path toward Teheran-ro brown.
It lies about 1.6 m from the mapped exit, on the Trade Center parcel. The
[intersection view](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)
shows the forecourt. The [construction notice](https://commons.wikimedia.org/wiki/File:20250930_2호선_삼성역_공사안내표지판.jpg)
leaves the exact outdoor boundary uncertain. `paveExitFive` clears only
this land cover sample. The worker comparison restores it in memory and
checks the paving colour, street geometry, collision and tree transforms.

## 재생성 / Rebuild

Use Blender 4.3 with Pillow and the installed project tools. Run at the
project root. The first command accepts the initial terrain, the previous exit 6 fit
or the complete plaza fit. It refuses a
changed control, a partial edit or a symlink target. The generator prints
`Plaza placement` for the existing inline metadata and terrain reference.
When changing the design, keep those values in sync and refresh the asset
ledger before testing.

```sh
node scripts/fit-artium-plaza.mjs --write
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/station_artium_plaza.py
node scripts/watermark-assets.mjs --file public/models/heroes/samseong-plaza.glb
node scripts/fit-parnas.mjs
node tests/station-artium-plaza.mjs
node tests/station-entrances.mjs
node tests/station-artium.mjs
node tests/station-parnas.mjs
node tests/station-coex.mjs
```
