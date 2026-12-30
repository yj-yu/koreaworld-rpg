# 파주 운정역과 소리천 / Unjeong Station and Soricheon, Paju

소리천을 따라 걸으면 일곱 동의 낮은 상가가 물길에 맞춰 꺾인다. 106동과 108동의 푸른 지붕선 사이로 내다보이는 곳이 107동 앞 상업시설이다. 운정역 쪽에서는 녹색 유리 돌출부와 구릿빛 세로 핀을 볼 수 있다. 110동 현관은 상가 뒤 안뜰을 향한다.

The seven shop fronts follow the bend of Soricheon. Look between the two blue rooflines of 106 and 108 for the shopping centre beside 107. Its projecting green glass bays and copper fins face the station approach. The entrance to tower 110 opens onto the court behind the shops.

| 동 / Tower | KR 타일과 번호 / Tile and feature | OSM way | 지상층 / Floors | 지붕 높이 / Model roof |
| --- | --- | ---: | ---: | ---: |
| 101 | -38,-37 #33 | 1525521450 | 41 | 133 m |
| 102 | -38,-37 #35 | 1525521451 | 44 | 145 m |
| 103 | -38,-37 #34 | 1525521453 | 49 | 157 m |
| 104 | -38,-36 #3 | 1525521452 | 49 | 172 m |
| 105 | -38,-36 #4 | 1525521454 | 49 | 172 m |
| 106 | -38,-36 #7 | 1525521455 | 49 | 172 m |
| 107 | -38,-36 #6 | 1525521456 | 49 | 172 m |
| 108 | -38,-36 #14 | 1525521457 | 49 | 172 m |
| 109 | -38,-36 #21 | 1525521458 | 49 | 172 m |
| 110 | -38,-36 #26 | 1525521459 | 49 | 172 m |
| 111 | -38,-36 #37 | 1525521460 | 48 | 167 m |
| 112 | -38,-36 #24 | 1525521461 | 49 | 172 m |
| 113 | -38,-36 #16 | 1525521462 | 49 | 172 m |

## 근거와 한계 / Sources and limits

- [단지 배치도 / Site plan](https://xn--9i1b2bt70a5on58ko0f.com/wp-content/uploads/2023/12/11-36-55_105884.jpg), [조감도 / Architectural perspective](https://xn--9i1b2bt70a5on58ko0f.com/hillstatetheuj/), [소리천 쪽 입면 / Stream elevation](https://ebyw.co.kr/wp-content/uploads/2024/01/힐스테이트더운정323.jpg)
- [동별 층수와 최고 높이 / Floor counts and maximum height](https://ko.wikipedia.org/wiki/힐스테이트_더_운정), [아파트동 / Apartment wing](https://www.openstreetmap.org/way/1525521453), [111동 / Tower 111](https://www.openstreetmap.org/way/1525521460)
- [스타필드 빌리지 운정 외관 / Shopping centre facade](https://cdn.cashfeed.co.kr/post/16568859/thumbnail/11743585d9.jpg), [단지 전경 / Site overview](https://cdn.econovill.com/news/thumbnail/202508/708848_671200_4813_v150.jpg)
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. 동별 윤곽은 게임의 KR 타일에서 읽는다. Each tower uses its own outline in the game's KR tile.

103동은 49층이지만 지도 높이 157 m가 같은 층수의 오피스텔보다 낮다. 101~103동과 111동은 지도에 기록된 개별 높이를, 나머지 동에는 공개된 최고 높이 172 m를 썼다. 112동과 113동은 층별 시설 표에 48층까지만 나온다. 두 동은 지도와 건물 개요가 일치하는 49층으로 표현했다. 실측한 수치는 아니다.

Although 103 has 49 floors, the mapped elevation of 157 m is lower than that of the 49-storey officetels. The model uses individual mapped heights for 101 to 103 and 111, and the reported maximum of 172 m elsewhere. For 112 and 113 the room schedule ends at 48. The map and building summary agree on 49. The heights are estimates.

스타필드 빌리지의 꺾인 외곽은 배치도의 13개 동 중심점을 게임 좌표에 맞춰 추정했다. 첫 배치에서 107동과 겹치던 곳은 벽을 안으로 들여 보행로를 남겼다. 상가 지붕 28.2 m, 현관 위치와 폭, 금속 핀과 창의 간격, 창 안쪽 빛은 추정했다. 상가와 주거동 모두 외관만 구현했다. 원본 사진이나 상표 이미지를 쓰지 않았다.

The positions of the 13 towers align the shopping centre plan to the map. The first fit intersected 107, so the wall steps back to leave a footpath. The shopping centre's 28.2 m roof, entrance positions and widths, spacing of fins and windows, and lighting are approximate. The models show the exteriors only. All surfaces are generated without photographic pixels or logos.

## 제작과 확인 / Reproduction

```sh
node scripts/gen-regional-highrises.mjs paju-unjeong-rise-a paju-unjeong-rise-b paju-unjeong-rise-c paju-unjeong-north paju-unjeong-104 paju-unjeong-village paju-unjeong-stream paju-unjeong-west
node tests/regional-highrises.mjs
node tests/unjeong.mjs
```

## 거리에서 본 모습 / In the game

여름 오후 1시와 밤 10시에 같은 구도에서 촬영했다. 중간 화질 1280 x 720으로 30곳을 비교했다. 이 가운데 16곳은 지면 위 1.72 m에서 봤다. 각 행 왼쪽이 이전 모습, 오른쪽이 바뀐 모습이다.

The 60 pairs use matched cameras in summer at 13:00 and 22:00. The original game runs at medium detail at 1280 x 720. Of the 30 views, 16 stand 1.72 m above the ground. Each row shows the previous scene on the left and the revised scene on the right. Moving objects may differ between frames.

- [운정역과 소리천 / Unjeong Station and Soricheon](unjeong-skyline.jpg)
- [단지와 옥상 설비실 / The site and its screened roof enclosures](unjeong-roof.jpg)
- [개천을 따라 꺾이는 상가 / Shops along the stream](unjeong-shops.jpg)
- [스타필드 빌리지 외벽 / The shopping centre facade](unjeong-village.jpg)
- [모서리 유리와 입구 간판 / Glass corner and entrance lettering](unjeong-corner.jpg)
- [현관과 안뜰 / Entrances and inner court](unjeong-entries.jpg)
- [기여 화면에서 본 낮과 밤 / Day and night in the contribution viewer](unjeong-viewer.jpg)

## 설계 검토 / Design review

[초안과 수정안 / Earlier and revised models](unjeong-review.jpg)

처음에는 상업시설이 주거동의 바닥에 눌려 보였다. 층과 층 사이를 밝은 판으로 구분하고 유리 면을 돌출시켰다. 역 쪽에서 보면 106동과 108동의 옥상에 푸른 조명이 보인다. 나머지 동은 지붕 일부에만 따뜻한 빛을 썼다. 지붕 장식을 모두 같은 밝기로 두었을 때보다 단지가 쉽게 구별된다.

In the first study the shops hardly stood out from the base of the towers. Light bands now separate the floors and the glass projects over the pavement. From the station, 106 and 108 carry cool blue strips. On the other roofs the shorter warm accents follow the equipment screens and their corners. The change breaks up a repeated line of equally bright roofs.

처음에는 녹색 유리 모서리 앞에 서면 다른 상가와 구별하기 어려웠다. [외벽 사진](https://cdn.cashfeed.co.kr/post/16568859/thumbnail/11743585d9.jpg)에서 두 줄로 보이는 상가 이름을 금속 받침 앞에 새로 그렸다. 대문자 글자 모양과 크기는 추정했다. 가느다란 유리창 틀 사이로 층 경계가 보이게 하고 출입구 차양 위까지 빛을 들였다. 글자와 상부 창은 기존 재료와 야간 조명 색상을 함께 쓴다.

In the first street view the green glass corner looked like any shop window. The [facade photograph](https://cdn.cashfeed.co.kr/post/16568859/thumbnail/11743585d9.jpg) shows two lines of lettering above the entrance. We drew the name in plain capitals on slender rails, added horizontal floors behind the fins and brought the light up into the transoms. Letterforms and spacing are estimates. The lettering and upper windows share the existing materials and light palette.

기존 세 모델에 다섯 모델을 더했다. 모두 가깝게 불러오면 그리기는 6회에서 8회로 늘고 버퍼와 텍스처는 약 2.44 MB 줄어든다. 24개 경로를 걷고 달려 단지 안쪽과 외부 상가 사이를 오갈 수 있는지 확인했다.

The three original models and five new ones use eight draws together, up from six. Near detail totals 53,233 triangles and standard detail 18,201. Buffers and textures including mip levels fall from 9,175,366 to 6,731,407 bytes. The 24 walking paths have 36 ground profiles. At 20 and 60 fps they cover 288 passes in both directions, 1,800 surface probes and 900 pedestrian checks.
