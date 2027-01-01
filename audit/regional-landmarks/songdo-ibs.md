# 송도 IBS타워 / Songdo IBS Tower

[낮과 밤 다섯 시점 / Five paired views](songdo-ibs.jpg)

![초안 위, 수정 아래 / Draft above and revision below](songdo-ibs-review.jpg)

## 검토 / Review

첫 시안에서 저층부 전체가 밝아 출입구를 찾기 어려웠고 옥상에는 설비만 보였다. 두 번째 시안에서는 출입구 뒤로 조명을 모으고 회전문과 차양을 만들었다. 옥상에는 설비와 구분되는 식재 공간과 그늘막을 넣었다. 상층 사무실에는 청록색 빛이 이어지고 나머지 층은 네 칸씩 묶어 점등한다.

The draft had a continuous glowing base and an empty terrace around the plant. The revision concentrates warm light behind revolving doors, adds canopies and separates the planting beds from the equipment. Tenant lighting follows groups of four bays with a brighter upper floor. The game loader shows the isolated tower at matched camera positions. Blender checks cover two opposing views.

## 근거와 추정 / Sources and estimates

- [건물 자료 / Building data](https://ko.wikipedia.org/wiki/송도_IBS타워). 업무동 35층, 높이 155 m. 두 층 높이 로비와 옥상정원을 반영했다. The office tower has 35 storeys, a two-storey lobby and a roof garden.
- [주간 / Day](https://commons.wikimedia.org/wiki/File:Songdo_International_Business_District_11.JPG), [공원 쪽 / From the park](https://commons.wikimedia.org/wiki/File:Songdo_International_Business_District_24.JPG), [야경 일부 / Partial night view](https://commons.wikimedia.org/wiki/File:도시의탄생.jpg). 어두운 유리, 좁아지는 은색 프레임, 경사진 옥상 가림벽을 참고했다. The taper, glass colours and sloping roof screens follow the views. No photo textures or signs were copied.
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. KR -61,37 #6. 지면 높이는 3 m로 측정했다. 회전문, 옥상 배치, 창 간격과 점등은 추정했다. 북서쪽 별동은 그대로 뒀다. The mapped footprint has ten corners. The northwestern low block remains separate. Door design, garden layout, bay spacing and night occupancy are estimates.

## 재생성 / Rebuild

Run `node scripts/gen-songdo-ibs.mjs` and `node tests/songdo-twin-towers.mjs`. The two office generators share GLB export and registration.
