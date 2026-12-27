# 천안 펜타포트 / Cheonan Pentaport

[일곱 방향의 낮과 밤 / Seven paired day and night views](cheonan-pentaport.jpg)

![초안 위, 수정본 아래 / Draft above, revision below](cheonan-pentaport-review.jpg)

## 사진과 비교 / Visual review

[남쪽 원경](https://commons.wikimedia.org/wiki/File:펜타포트-20200607_163427x1800.jpg)과 [다른 각도의 전경](https://commons.wikimedia.org/wiki/File:펜타포트-20200607_163538x1800.jpg)을 보면, 높은 날개에 층마다 흰 수평 띠가 있다. 뒤쪽 날개는 더 어둡고 두 층 단위로 선이 보인다. 세 동의 꼭대기에는 하늘이 비치는 철골이 있고 상가 유리벽에는 위아래 곡선이 만나 타원을 이룬다.

처음에는 옥탑 안쪽이 비고 밤에 상단 윤곽이 사라졌다. 철골 가로대를 늘리고 지지대와 통풍구가 있는 기계실을 넣었다. 상가에는 타원형 장식과 세로 핀을 세우고 현관 옆 기둥, 손잡이와 차양을 분리했다. 바닥 높이가 다른 다섯 곳의 문과 차양은 지형을 따로 표본 추출해 맞췄다. 야간에는 저층 상가와 주거부의 점등 패턴이 다르다. 상부의 약한 청색 반사광과 창별 색온도, 점등률은 추정했다.

The first pass lost the open crown at night, left the roof empty and flattened the shop entrance. The revision adds braced rails, a ventilated lift housing, a paired arc on the green glass and recessed door panels. A second pass joins the stepped light along each arc. The daytime references show the contrasting cadence of horizontal bands. They do not establish the night lighting. Window occupancy and blinds use a fixed seed. The comparison isolates both buildings in the web loader with a level reference plane. The game uses the shared terrain.

## 위치와 높이 / Siting and height

| 동 / Block | 지도 외곽선 / OSM way | 지상 층수 / Storeys | 지붕 높이 / Roof |
| --- | --- | ---: | ---: |
| 101 | [481828605](https://www.openstreetmap.org/way/481828605) | 45 | [151.6 m](https://skyscraperpage.com/cities/?buildingID=84531) |
| 102 | [481828606](https://www.openstreetmap.org/way/481828606) | 41 | [139.6 m](https://skyscraperpage.com/cities/?buildingID=84530) |
| 103 | [481828603](https://www.openstreetmap.org/way/481828603) | 66 | [239.7 m](https://skyscraperpage.com/cities/?buildingID=84529) |

공원로 양쪽의 [북쪽 저층부](https://www.openstreetmap.org/way/481828607)와 [남쪽 상가](https://www.openstreetmap.org/way/481828604)는 각자 기존 건물 하나만 교체한다. 103동의 지도 높이 215 m와 자료가 달라 건축물대장을 출처로 기재한 위 표의 높이를 적용했다. [층수와 동별 구성](https://ko.wikipedia.org/wiki/펜타포트_(아파트))을 참고했다. 저층부 두 곳의 높이, 층간 간격, 옥상 설비, 문과 장식의 세부 위치는 추정값이다. 부지와 동별 외곽을 각각 충돌에 사용한다. 얇은 철골, 설비와 차양은 장식으로만 보인다.

Footprints from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). Each parcel replaces one proxy on tile 21,170. Gongwon-ro remains open. The cited SkyscraperPage entries attribute roof heights to the Korean building register. For 103 we use 239.7 m in place of the 215 m map tag. Heights of the two bases, floor spacing, plant layouts, glazing and placement of the doors and ornaments are estimates. The podium, shafts and stepped roof decks carry collision. Roof equipment, open steelwork and canopies are visual details. No tenant marks or photographs are in the assets.

## 재현 / Reproduction

`node scripts/gen-cheonan-pentaport.mjs` and `node tests/cheonan-pentaport.mjs`. The two GLBs use 15,395 triangles, two draws and 891,368 bytes together. The test checks ground access before and after loading, ray hits at all three tops, road clearance, replacement boundaries, day and night lighting changes, departure during load and repeat visits.
