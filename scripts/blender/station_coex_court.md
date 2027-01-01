# 봉은사로에서 코엑스 북문으로 / COEX north forecourt

건너편 봉은사에서 보이는 북문의 곡면 차양 아래까지 기존 승하차로를 따라
석재 바닥을 깔았다. 유리문 다섯 곳, 서쪽 호텔 앞 회차 공간, 정류장 쪽
녹지와 동쪽 주차장 보행로는 같은 지형을 공유한다. 가로수 풀의 소나무를
재사용하고 화단과 차양의 빛은 석재와 같은 텍스처에 그렸다.

The forecourt runs from Bongeunsa-ro to the five sliding doorways under
the north canopy. It follows the existing approach to the hotel, with
a curved drop-off, planted banks and a clear path east to
the parking entrance. Pines use the street tree pool. The lobby spill
and garden lights share the paving atlas. Grass follows the terrain grid
so the hotel pavement can reach the curved wall with fewer triangles.

## 근거와 한계 / Sources and limits

- [Overture Maps 2026-11-18.0](../../data/gwanghwamun/overture-coex.json),
  © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  ODbL. The service lanes (`62290999`, `d59aa380`, `9624d7eb`, `fdb22996`),
  hotel (`e300df20`), COEX (`46f52f9b`), stops (`330a1696`, `56eef6c7`,
  `081ab6a0`) and paths (`a19b0d8a`, `64e5e03c`, `4c384fe6`) establish the
  site. The surface uses the road widths and building outlines in the
  game's two adjacent chunks.
- [2019년 전경 / Aerial](https://commons.wikimedia.org/wiki/File:World_Trade_Center_Seoul.jpg)
  shows the light forecourt, the two sides of the planted aisle, curved
  blue-green inset and west turning circle.
- [2005년 호텔에서 본 진입부 / From the hotel](https://commons.wikimedia.org/wiki/File:Bongeunsa-ro_view_from_Intercontinental_Hotel_COEX,_Seoul,_Korea.jpg)
  gives a closer view of the curved rim, dark horizontal reflections,
  rounded planting and warm pavement.
- [2013년 봉은사 야경 / From Bongeunsa at night](https://commons.wikimedia.org/wiki/File:Trade_Tower_seen_from_Bongeunsa_at_night.jpg)
  shows the bright lobby behind a belt of darker trees.

The tiles, trees, flower colours, heights and lighting are original visual
estimates. The blue-green strip is an opaque finish with fixed reflections
on the sloping terrain. Its present construction and the hotel garden
after renovations have not been verified. The turning circle is a paving
motif with planted beds. No hotel facade, signage, event flags or new
traffic lane were added. The doors remain the end of the outdoor route.

교통로와 건물은 게임 지도에 맞추고 포장 무늬, 꽃 색, 수목 배치와 높이,
야간 조도는 사진에서 추정했다. 승하차로 사이의 청록색 띠에는 경사면을
따라 반사를 그렸다. 실제 설비 용도나 호텔 리모델링 이후의 정원은
확인하지 못했다. 호텔 쪽 원형 바닥과 화단을 묘사했으며 호텔 외관, 새 차로,
국기와 광고는 추가하지 않았다. 보행 범위는 유리문 앞까지다.

## 다시 만들기 / Rebuild

Use the [north entrance](station_coex.md) build first. Blender 4.3 with
Pillow and gltfpack cuts each patch at the 10 m terrain boundaries and
their diagonals. The test loads the packed asset, checks walking height
across two tiles, keeps the plants inside the kerbs and tests each
rendered triangle against the mapped lanes. A second walk passes the
hotel and returns along the glass wall to the north entrance.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/station_coex_court.py -- public/models/heroes/coex-north-plaza.glb /tmp/coex-court.json
node scripts/fit-coex-court.mjs /tmp/coex-court.json --write
node scripts/watermark-assets.mjs --file public/models/heroes/coex-north-plaza.glb
node tests/station-coex-court.mjs
node tests/station-coex.mjs
```

After changing the mesh, refresh its entry in
`data/asset-watermark-registry.json` as part of the release check.
