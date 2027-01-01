# 청주 두산위브지웰시티 / Doosan We've Gwell City, Cheongju

[지형 위의 낮과 밤 36쌍 / 36 pairs on game terrain](cheongju-bokdae-east.jpg)

![수정 전 여섯 쌍과 같은 카메라에서 본 수정 후 여섯 쌍 / Six earlier pairs followed by six views after revision](cheongju-bokdae-east-review.jpg)

## 배치와 비율 / Footprints and heights

- [OpenStreetMap contributors](https://www.openstreetmap.org/way/475572656) (ODbL), ways 475572656 through 475572662 and [475572730](https://www.openstreetmap.org/way/475572730). The eight independent plans retain the setbacks between the diagonal wings. Each entrance follows a different wall and its own terrain height. The map in the game used short blocks here.
- [청주시의 마천루 목록](https://ko.wikipedia.org/wiki/청주시의_마천루_목록)의 45층 세 동(141 m), 42층 두 동(132 m), 39층 세 동(123 m)을 북쪽부터 배치했다. [신영의 단지 사진](https://www.shinyoung21.com/bp/details.aspx?per_seq=343)과 [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)로 동쪽 단지의 밝은 벽체와 진한 창, 옥탑과 원형 정원의 위치를 대조했다. 동별 높이 배정과 입구 방향, 식재, 창호와 점등 분포는 추정이다. 각 동의 높이는 주변 지면부터 옥탑 끝까지다.
- The paired views in the review use the game's day and night lighting on the same DEM. No site photos are embedded. The exterior has no playable interiors. Individual lamps do not animate.

## 수정 과정 / Review

1. 첫 야경에서 일부 황색 등이 초록색이었다. 흰 블라인드의 밝기를 곱한 뒤 빨강이 255를 넘었다. 초안의 야간 텍스처에서 (18,129) 픽셀은 RGB (1,207,135)였다. 밝기의 상한을 두고 최종 GLB에서 직접 야간 이미지를 읽어 창마다 색을 검사한다.
2. The first boundary also removed a 64 m neighbour on the east. The recess now stops at local x = 166.85 m and leaves the neighbour in place. Two crossed wings and a raised frame per tower retain all eight peaks at distance. The near frame has a stepped cap, slats, a red beacon and warm and blue light strips.
3. 지상에서는 돌출 차양 밑의 이중문, 손잡이, 출입 장치와 낮은 조명이 보인다. 중앙 정원은 지형에 맞춰 기울이고 벤치 사이로 보행로를 뒀다. 네모난 화단 사이에도 남북으로 통하는 길이 있다.

## 검사 / Checks

Run `node scripts/gen-cheongju-bokdae-east.mjs` and `node tests/cheongju-bokdae-east.mjs`. The checks cover the eight replacements, 24 distant boxes, local roof and canopy heights, door and path clearance, and 97 positions across the court diameter. Both the early and final meshes were inspected in Blender and the game viewer. The final exterior uses one material and 19,366 triangles.
