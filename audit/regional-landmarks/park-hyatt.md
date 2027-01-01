# 마린시티 파크 하얏트 부산

아이파크 두 동 사이의 호텔을 150 m, 지상 34층으로 구현했다. [건물 정보](https://ko.wikipedia.org/wiki/파크_하얏트_부산)와 프로젝트의 국내 건물 타일 381,534에 있는 일곱 번째 인덱스의 외곽선 13점을 사용했다. 원자료는 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)에게서 왔다. 타일에 기록된 높이 170 m는 호텔 자료와 달라 150 m를 적용했다. 기단 아래 지형에 묻히는 부분은 높이에 포함하지 않는다.

[마린시티 전경](https://commons.wikimedia.org/wiki/File:Marine_City_skyline_in_Busan,_South_Korea.jpg)과 [공사 중의 호텔](https://commons.wikimedia.org/wiki/File:Haeundae-ipark-2012_Cropped.jpg)로 유리면과 지붕선의 관계를 살폈다. [야경](https://commons.wikimedia.org/wiki/File:Marine_City_Night_2022_03.jpg)은 마린시티의 전체적인 색온도 참고용이다. 사진을 텍스처로 쓰지 않았다. 곡면, 설비, 캐노피 위치와 상층 조명은 추정했다.

## 비교

![위는 첫 모델, 아래는 수정본](park-hyatt-review.jpg)

처음에는 옥상이 하나의 평평한 경사로 이어졌고 저층부의 환한 직사각형이 객실과 동떨어져 보였다. 곡선을 따라 솟은 유리 날개 안으로 설비를 낮추고 로비 창을 나눴다. 캐노피 아래는 기둥 두 곳만 보행을 막는다. 밤에는 객실의 불규칙한 조명과 상층 두 줄의 연속 조명이 구별된다.

![게임 로더에서 본 낮과 밤](busan-park-hyatt.jpg)
![주변 여섯 동을 함께 배치한 화면](park-hyatt-skyline.jpg)

## Park Hyatt Busan

The first row shows the draft. The revision separates the roof screen from the service deck, divides the lobby glazing and varies room occupancy below two warm upper levels. The group views use seven landmark models at relative map positions in a browser scene with a plain ground plane. The surrounding streets and sea are omitted. The 150 m height follows the building reference. Glazing, lighting, equipment and entrance details are estimates.

Run `node scripts/gen-marine-city.mjs --hotel` and `node tests/marine-city.mjs`. The near model uses 3,152 triangles and three draws. The skyline proxy also tops out at 150 m.
