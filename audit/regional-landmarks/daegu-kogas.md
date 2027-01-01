# 대구 한국가스공사 본사 / Korea Gas Corporation Headquarters, Daegu

![같은 위치에서 본 교체 전과 후 / Southern approach before and after replacement](daegu-kogas-review.jpg)

## 지붕과 입면 / Roof and facade

대구 동구 첨단로 120의 본관을 만들었다. [디지털대구문화대전의 준공 후 사진](https://www.grandculture.net/daegu/toc/GC40020692)과 [한국가스공사 건설 담당자 인터뷰](https://www.kogaswebzine.com/html/vol69/sub/insite.php)에서 서쪽 끝이 바깥으로 기울어진 모습, 위층을 받치는 V자 기둥, 동쪽에서 지붕이 낮아지며 마당 쪽으로 휘는 모습을 확인했다.

사무실의 유리창은 위쪽으로 갈수록 남쪽으로 기울어진다. 지붕을 따라 창의 윗부분을 잘라 낮은 날개까지 창 크기를 일정하게 유지했다. [시공사 코오롱글로벌의 야경](https://www.kolonglobal.com/sub/construction_view.php?gc_ix=163)을 보며 흰 수평 차양과 보랏빛 처마 조명을 분리했다. 지붕 위 배수로와 이음매, 아래쪽 금속판과 조명을 각각 모델링했다.

The building stands at 120 Cheomdan-ro, Dong-gu. [The local history archive](https://www.grandculture.net/daegu/toc/GC40020692) and an [interview with the construction team](https://www.kogaswebzine.com/html/vol69/sub/insite.php) show the raked western end, the V-shaped supports and the way the roof bends down and towards the court at the east.

The office glass leans towards the court. Glazing is clipped at the curved roof so the windows keep their size. [The builder's night photograph](https://www.kolonglobal.com/sub/construction_view.php?gc_ix=163) informed the horizontal sun shades and the violet edge light. The drainage channels, roof seams, soffit and lights have separate geometry.

![경사로 조명과 현관 수정 전후, 문턱, 난간과 마당 / Approach lights and doors before and after, threshold, rails and courtyard](daegu-kogas-garden.jpg)

## 지형과 보행 / Ground and access

- [OpenStreetMap 기여자, ODbL, way 960121300](https://www.openstreetmap.org/way/960121300)의 본관 윤곽을 기준으로 14개 모서리의 건물 한 동을 교체했다. 경비실과 인근 두 동은 남겼다.
- 시공사의 단지 설명은 11층에서 13층이며 지도에는 본관이 10층으로 기록돼 있다. 저층부 세 층 위에 업무용 유리창 여덟 줄을 배치했다. 최고점 50.18m, 층수와 층별 높이, 뒷면, 조경, 설비, 야간 조명은 추정이다. 실내는 구현하지 않았다.
- 자동으로 심는 나무의 제외 구역을 중앙 현관 앞으로 옮겼다. 진입로가 가장 넓어지는 곳과 좁아진 끝의 양 모서리에서 나무가 길을 가리지 않는지 검사한다.
- 중앙 현관을 지면에 맞췄다. 상세 지형은 98.03m, 오프라인 지형은 123.49m다. 충돌선은 차도 가장자리에서 약 9.5m, 보행로는 약 9.6m 떨어져 있다.
- 경사로 끝의 조명이 땅에 잠겨 등 윗부분만 보였다. 조명은 포장이 보이는 구간에만 놓았다.
- 서쪽 문틀 아래 지형은 중앙보다 약 76cm 높다. 현관 바닥을 45cm에서 91.4cm로 올리고, 29m에 걸쳐 6.2% 경사로 원래 높이에 연결했다. 손잡이와 유리문의 띠도 함께 올렸다. 여섯 문설주 앞에서 차양 아래로 짧은 광선을 내려 딛는 높이와 포장면을 대조한다.
- 세 출입구를 왕복하는 상세 지형 검사에서 858개 지점 모두 통과했다. 0.5m 이하 간격에서 높이 차는 최대 0.049m였다. 게임의 보행 코드를 상세, 빠른 로딩, 오프라인 지형 위에서 초당 15회 이상 실행했다. 지형별로 4,512번 이동하는 동안 경로에서 벗어나거나 발이 뜨는 현상은 없었다.

- The model follows [OpenStreetMap contributors, ODbL, way 960121300](https://www.openstreetmap.org/way/960121300). It replaces one fourteen-corner footprint. The guardhouse and two other neighbours remain.
- The builder lists 11 to 13 floors for the complex. The map records 10 for this building. The model uses three lower levels and eight rows of office glazing. The 50.18 m peak, storey count and dimensions, rear elevation, planting, mechanical plant and lighting are estimates. Only the exterior is modelled.
- The tree exclusion follows the entrance forecourt. The check includes the wide section and both corners of the narrow end of the walk.
- The central door follows terrain at 98.03 m in detail and 123.49 m offline. The nearest carriageway is about 9.5 m from the collision edges and 9.6 m from the walking surface.
- The last pair of bollards disappeared into the hillside, leaving only the tops exposed. The revised lights stay on the visible paving.
- Terrain beneath the western jamb stands about 76 cm above the central reference. The forecourt now starts at 91.4 cm instead of 45 cm. A 6.2% slope over 29 m brings it back to the previous grade. The handles and safety bands rise with the doors. Short downward rays below the canopy compare the mesh with the walkable surface at all six jambs.
- On detailed terrain all 858 samples along three approaches cleared the obstacles in both directions. The greatest change in height over half a metre or less was 0.049 m. With the game walker running at 15 or more updates per second, all 4,512 updates on each of the detailed, fast and offline tiles kept the walker on course and on the ground.

서쪽 태양광 지붕은 짙은 윗판과 은색 아랫판이 맞닿아 시점에 따라 색이 바뀔 수 있었다. 두 면의 간격을 14cm로 벌리고 기울기를 따라 네 가장자리를 막았다. 옆 동의 유리도 돌출부 아래에서 끝나도록 17cm 줄였다. 동쪽 굽은 벽과 진입로, 지붕 아래에 자동 조명이 들어오지 않게 경계를 조정했다.

The dark panel backing and the silver underside of the western shelter initially shared one plane. Four edge strips now enclose a 14 cm gap. Rays at four points on the slope check both surfaces. The glass under the projecting hall stops at its soffit, 17 cm lower than before. The curved wall, the drive and the panel rows are protected from automatic lamp placement.

![게임에서의 낮과 밤 / Day and night in the game](daegu-kogas.jpg)

| 재현 / Reproduce | 명령 / Command |
| --- | --- |
| 건물과 배치 / Model and placement | `node scripts/gen-daegu-kogas.mjs` |
| 지면, 통행과 재방문 / Grade, approach and return | `node tests/daegu-kogas.mjs` |
