# 대구 수성 두산위브더제니스 / Suseong Doosan We've the Zenith

[아홉 동 낮과 밤 / Five paired views](daegu-zenith.jpg)

![초안 위, 수정안 아래 / Draft above, revision below](daegu-zenith-review.jpg)

## 검토 / Review

범어역 사진과 비교했을 때 초안은 측벽의 창이 지나치게 넓고 옥상 프레임이 얇았다. 측면의 좁은 창, 돌출된 수평 띠, 이중 프레임과 상층 유리벽을 추가했다. 밤에는 외곽선을 차가운 색으로 두고 안쪽 유리 위를 따뜻한 색으로 밝혔다. 북쪽 두 동은 반복되는 창과 띠를 줄여 각각 7,183개였던 삼각형을 6,299개로 줄였다.

The revised side cores use narrow openings. Projecting ledges, two open rails and inset glazing give the crown depth. Cool light at the perimeter contrasts with warm light above the glazing. Views use the game loader on level ground. Blender comparisons cover 106 from two angles.

## 근거와 추정 / Evidence and estimates

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. 외곽선과 층수는 아래 지도를 따랐다. Each outline replaces a separate building in KR tile 291,378.

| 동 / Tower | 층 / Levels | 모델 최고점 / Model tip (m) | KR |
| --- | ---: | ---: | --- |
| [101](https://www.openstreetmap.org/way/1159129177), [102](https://www.openstreetmap.org/way/1159129189) | 47 | 159 | 57, 67 |
| [103](https://www.openstreetmap.org/way/1159129182) | 49 | 166 | 110 |
| [104](https://www.openstreetmap.org/way/1159129190), [105](https://www.openstreetmap.org/way/1159129180) | 53 | 179 | 109, 108 |
| [106](https://www.openstreetmap.org/way/1159129184), [107](https://www.openstreetmap.org/way/1159129186) | 54 | 182 | 86, 66 |
| [북측 동관 / NE](https://www.openstreetmap.org/way/1159129174), [북측 서관 / NW](https://www.openstreetmap.org/way/1159129176) | 51 | 172 | 35, 45 |

[단지 개요 / Complex](https://ko.wikipedia.org/wiki/수성_두산위브더제니스) 본문의 동별 수치와 개요가 서로 다르다. 개요에 나온 지붕 178 m를 54층 기준으로 삼고 각 동의 층수에 비례해 반올림한 뒤 첨탑 4 m를 더했다. 북측 두 동은 지도에 모두 108동으로 적혀 있어 방향으로 구분했다.

The article's individual heights conflict with its summary. The model estimates roof elevations from the 178 m roof at 54 floors, plus a 4 m mast. Both northern buildings are labelled 108 on the map, so the directional names are descriptive.

[범어역 / Beomeo Station](https://commons.wikimedia.org/wiki/File:Daegu-metropolitan-transit-corporation-233-Beomeo-station-entrance-02-20161011-093002.jpg), [수성못 / District night reference](https://commons.wikimedia.org/wiki/File:5경_수성못.jpg). 야경은 인근 지역 색감만 참고했다. 현관, 창 간격, 지붕 설비와 점등 위치는 추정이다. The lake photo informs the regional palette only. Entrances, bays, equipment and lights are estimates. Exterior only, no photographic textures or logos.

## 재생성 / Rebuild

Run `node scripts/gen-daegu-zenith.mjs`, `node tests/daegu-zenith.mjs` and `node tests/centum-park-two.mjs`.
