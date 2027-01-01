# 더샵 센텀파크 1차 / The Sharp Centum Park I

[11개 동의 낮과 밤 / Five paired views](centum-park-one.jpg)

![초안 위, 수정안 아래 / First pass above, revision below](centum-park-one-review.jpg)

## 검토 / Review

초안은 지상층 유리창이 밝게 이어져 현관이 묻혔다. 점등 비율과 밝기를 낮추고, 지붕의 간접 조명 띠를 넓혔다. 긴 입면에는 수직 기둥과 낮은 층의 수평 띠를 더했다. 옥상에는 난간과 환기 설비를 추가했다. 109동은 연결부 양쪽으로 지붕과 출입구를 나눴다.

The revision dims the lobby windows to distinguish the entrances, widens the lit rim, and adds piers, a lower horizontal band, parapets and rooftop vents. The game loader shows eleven buildings on level ground for comparison. Blender views cover both sides of 109. Its two entrances and both canopies have separate collision or ray checks.

## 근거와 추정 / Sources and estimates

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. 지도 외곽선과 높이, 층수를 기준으로 제작했다. The following map records supply outlines, heights and floor counts.

- 128 m, 41층 / floors. [101](https://www.openstreetmap.org/way/779898630), [103](https://www.openstreetmap.org/way/779898631), [105](https://www.openstreetmap.org/way/779898632).
- 134 m, 43층 / floors. [109](https://www.openstreetmap.org/way/779898642).
- 157 m, 51층 / floors. [102](https://www.openstreetmap.org/way/779898636), [104](https://www.openstreetmap.org/way/779898633), [106](https://www.openstreetmap.org/way/779898634), [107](https://www.openstreetmap.org/way/779898635), [108](https://www.openstreetmap.org/way/779898637), [110](https://www.openstreetmap.org/way/779898638), [114](https://www.openstreetmap.org/way/779898639).

[강변 외관 / River view](https://commons.wikimedia.org/wiki/File:Busan,_Korea_-_panoramio_-_gary4now.jpg), [부산 야경 / Regional night reference](https://commons.wikimedia.org/wiki/File:Gwangandaegyo_Bridge_in_Busan,_South_Korea_(iau2207b).jpg). 지반은 게임 지형을 따랐다. 입면과 지붕의 세부 치수, 설비 위치, 현관, 조명은 추정이다. 111~113동은 센텀테크노파크와 250 m 이내라 이번 대상에서 제외했다.

Exterior only. Terrain follows game elevations. Window spacing, canopy profiles, vents, entrances and night lighting are estimates. No photographic textures or logos. Buildings 111 to 113 fall within the existing 250 m clearance around the Centum Technopark site.

## 재생성 / Rebuild

Run `node scripts/gen-centum-park-one.mjs` and `node tests/centum-park-two.mjs`. The latter covers both phases.
