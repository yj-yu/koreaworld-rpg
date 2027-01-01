# 송도 포스코 E&C 타워 / Songdo POSCO E&C Tower

[공원 쪽과 뒤쪽, 옥상과 입구의 낮과 밤 / Day and night views](songdo-twin-towers.jpg)

![초안 위, 수정 아래 / Draft above and revision below](songdo-twin-towers-review.jpg)

## 검토와 수정 / Review

첫 시안에서 저층부 불빛이 규칙적으로 반복돼 사무실과 로비가 구분되지 않았다. 실제 사진에서는 주황빛 로비 위로 두 동의 청록색 불빛이 서로 다른 층에 모여 있다. 로비와 지상층 조명을 연결하고 출입구 차양, 경사 기둥, 옥상 철골을 추가했다. 두 동 안쪽의 수평 띠는 위로 갈수록 길어진다.

In the first pass the podium looked like a checkerboard and the roof screens were empty. The revision groups the warm lights behind the lobby frame and varies office occupancy by floor and tower. The two inner service strips widen towards the inclined roof screens. Steelwork over the plant, raked supports and canopies give the pair a more legible base and crown. The images use matched cameras in the game landmark loader, isolated from surrounding buildings. A Blender check covered both directions.

## 근거와 한계 / Sources and estimates

- [건물 자료 / Building data](https://ko.wikipedia.org/wiki/포스코E%26C타워). 39층, 185 m인 업무동 두 동이다. 동북아무역타워로 알려진 포스코타워 송도와 다른 건물이다. Two 39-storey, 185 m offices share a base. The separate POSCO Tower Songdo remains in place.
- [주간 / Day](https://commons.wikimedia.org/wiki/File:Songdo_International_Business_District_24.JPG), [야경 / Night](https://commons.wikimedia.org/wiki/File:도시의탄생.jpg). 유리 외벽, 경사 지붕, 사선 조명과 저층부를 참고했다. Photos informed the glazing, diagonal lights, roof pitch and podium. No logos or photographic textures are included.
- [V-World](https://www.vworld.kr/), [Overture Maps](https://overturemaps.org/), [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. KR -61,38 #14. 15개 꼭짓점으로 된 하나의 지상 윤곽과 게임 지형 높이 3 m를 사용했다. 두 동의 위치, 옥상 설비, 저층부 높이, 창 간격과 점등은 추정했다. The KR feature records one 15-point footprint. Tower offsets, roof equipment, the five-storey base, facade spacing and evening lights are estimates. The offices have distinct collision surfaces and distance models.

북쪽 업무동이 저층부 바깥으로 5.1m까지 돌출되는 곳은 아래쪽을 마감하고 지상 보행 공간을 남겼다. 돌출 길이는 게임 모델에서 측정했다.

The north office projects up to 5.1 m beyond the podium in the model. The slab has a finished underside and the space below it remains open at street level.

## 재생성 / Rebuild

Run `node scripts/gen-songdo-twin-towers.mjs` and `node tests/songdo-twin-towers.mjs`.
