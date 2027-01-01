# 빌리브 스카이 / VILLIV Sky

[게임의 낮과 밤 40쌍 / Forty pairs of day and night views](daegu-gamsam-sky.jpg)

[위쪽은 초안, 아래쪽은 같은 시점의 수정본 / Initial views above the revised pairs](daegu-gamsam-sky-review.jpg)

## 규모와 배치 / Scale and placement

건축물대장을 인용한 SkyscraperPage의 동별 위치와 지붕 높이를 참고했다. 북쪽 [101동](https://skyscraperpage.com/b125501/daegu/villiv-sky-101)은 172.1m, 남서쪽 [102동](https://skyscraperpage.com/b125502/daegu/villiv-sky-102)과 남동쪽 [103동](https://skyscraperpage.com/b125503/daegu/villiv-sky-103)은 169.7m다. [층별 용도](https://ko.wikipedia.org/wiki/빌리브_스카이)에 따라 48층 중 1층부터 4층까지는 상가, 5층은 공용부, 25층은 피난안전구역으로 구분했다. 101동의 오피스텔 구간에는 세로 창틀을 더 넣었다.

The footprint sits inside [OpenStreetMap way 1350856670](https://www.openstreetmap.org/way/1350856670) by [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). The three rotated buildings follow the existing map and the location pins above. The podium is stepped back from the southern street. The eastern edge leaves the two low neighbours in place. [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) informed the proportions of the roof gardens, pale vertical bays and service roofs. No imagery is embedded.

## 검토 / Review

처음에는 세 동 사이가 넓은 콘크리트 평면이어서 도로 위에서도 사진에 보이는 녹지가 빠진 것이 눈에 띄었다. 남쪽 두 동 사이로 잔디를 이어 붙이고 공용부에서 각 동으로 통하는 길을 남겼다. 지붕에 태양광 패널과 기계실을 분리하고 착륙장 옆에 86cm 이상의 틈을 뒀다. 밤에는 상가 천장과 파고라 조명, 보행등과 주거창을 나눴다. 동별 층고 배분과 외장, 패널, 조경과 야경은 추정이다. 지하층과 실내는 포함하지 않는다.

The bare concrete in the first pass missed the green roof between the southern towers. The revision extends a planted deck toward the street, with two open shelters and a clear central path. Pairs of apartment windows share occupancy. Shops, garden paths and pergolas have separate lighting. Floor spacing, cladding, solar equipment, garden furnishings and night lighting are estimates. Interiors and basements are outside the model.

## 검사 / Verification

Run `node scripts/gen-daegu-gamsam-sky.mjs` and `node tests/daegu-gamsam-sky.mjs`. These check exactly three replacement footprints, the neighbouring buildings, near and distant roof heights, solar panels, glazing, canopy undersides, the garden, 165 points along the entrances, unloading and time of day. A separate 20 cm grid sampled 3,658 points on the three sloping approaches. None was in the road.

세 출입구의 포장면은 실제 게임 지형보다 약 5.8cm에서 9.1cm 높다. 본체와 보존한 건물 사이의 가장 짧은 거리는 2.42m다. 근거리 모델은 삼각형 18,286개로 구성되며 한 번에 그린다.

The three entrance surfaces are 5.8 to 9.1 cm above the game terrain. The closest retained building is 2.42 m away. The near mesh uses 18,286 triangles and one draw.
