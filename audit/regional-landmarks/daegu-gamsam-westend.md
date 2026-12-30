# 월드마크 웨스트엔드 / Worldmark Westend

[대구 감삼동의 게임 지형에서 본 낮과 밤 56쌍 / Day and night from 56 cameras in Gamsam-dong](daegu-gamsam-westend.jpg)

[초안과 수정본 8쌍씩 / Eight matching pairs per version, first pass above the revision](daegu-gamsam-westend-review.jpg)

## 배치와 근거 / Plans and scale

[대우건설 시공 실적](https://www.prugio.com/brand/record.aspx?page=1&gbn=&srchText=웨스트엔드)에 따르면 지하 3층, 최고 45층, 7개 동 994세대다. [단지 구성 자료](https://ko.wikipedia.org/wiki/월드마크_웨스트엔드)의 층수에 따라 101동부터 40, 43, 42, 35, 45, 33, 38층으로 나눴다. 높이는 건축물별 자료가 있는 [101동](https://www.skyscrapercenter.com/building/worldmark-westend-101/8858) 143m, [102동](https://www.skyscrapercenter.com/building/worldmark-westend-102/8861) 152m, [103동](https://www.skyscrapercenter.com/building/worldmark-westend-103/8862) 149m, [105동](https://www.skyscrapercenter.com/building/worldmark-westend-105/8860) 153.7m를 우선했다. 나머지 세 동은 단지 구성 자료의 126m, 119m, 137m를 사용했다.

The seven wings follow [OpenStreetMap contributors](https://www.openstreetmap.org/way/1413830058) under [ODbL](https://www.openstreetmap.org/copyright), ways 1413830058, 1413830056, 1413830057, 1413867196, 1413867195, 1413867194 and 1413867193 in model order. Tower numbers are inferred from the floor profiles. A 2.62 m setback at the north end of 101 keeps its wall clear of an existing shop. Narrow joins in the replacement boundary preserve the smaller buildings between towers. [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) informed the proportions of the roof pads, the square paving grid and dark ring beside Waryong-ro. No aerial textures are included.

## 화면을 보고 고친 곳 / Review and changes

처음에는 멀리서 동마다 다른 높이는 보였지만 가까이에서 창틀이 뭉개지고 옥상 가장자리가 비었다. 세로 핀과 석재 띠, 기계실 루버, 팬, 항공등을 추가했다. 보행자 시점으로 보니 차양이 동 번호를 가렸고 숫자가 거꾸로 보였다. 번호판을 차양 앞으로 옮기고 획의 방향을 바로잡았다. 같은 집의 두 창은 함께 켜되 블라인드와 빛깔을 달리했다. 동 배정과 외장, 야간 조명, 출입구, 벤치와 조경은 추정이다. 지하층과 실내는 구현 범위에서 제외했다.

The first pass lost the window rhythm at close range and left the roof wings bare. Added projecting fins, stone courses, louvres, paired fans and obstruction lights. Walking views exposed mirrored numbers hidden by the awnings. The revised digits face the street on the front edge. Paired openings share occupancy with varied blinds and colour temperature. The exterior, entrances, lighting, seating and planting are estimates. Interiors and basements are outside this model.

## 검사 / Checks

Run `node scripts/gen-daegu-gamsam-westend.mjs` and `node tests/daegu-gamsam-westend.mjs`. The test checks both render distances, reload, paired lights, the first digit, all seven roof pads, 294 points on the entrance paths and 207 on the plaza. Each road and building check uses the actual map. The near mesh has 18,162 triangles in one draw. The far view uses 28 boxes.

별도 지형 검사에서는 출입로와 광장의 27,541개 지점을 20cm 간격으로 확인했다. 포장면은 지면보다 약 2.5cm에서 11.1cm 높고 차도에 걸친 지점은 없었다. 기존 건물 중 주거동 일곱 개만 교체한다.

A separate 20 cm terrain sweep sampled 27,541 points. The walking surfaces stayed 2.5 to 11.1 cm above the terrain, with zero road samples. Only the seven residential proxies are replaced.
