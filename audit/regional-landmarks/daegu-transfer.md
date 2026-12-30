# 동대구 복합환승센터 / Dongdaegu transfer centre

[낮과 밤 22개 시점 / Twenty-two day and night pairs](daegu-transfer.jpg)

![위 네 줄은 초안, 아래 네 줄은 수정본 / The first four rows are the study, the last four are the revision](daegu-transfer-review.jpg)

## 환승 동선 / Connections

[대구신세계](https://www.shinsegae.com/store/main.do?storeCd=SC00013)와 [층별 안내](https://www.shinsegae.com/store/floor.do?storeCd=SC00013)의 1층 버스 하차장, 3층 승차장, 6층 연결통로와 무빙워크, 9층 주라지와 아쿠아리움, 파미에타운 3층 야외주차장과 7층을 확인했다. 지도 평면은 OpenStreetMap contributors (ODbL)의 [본관](https://www.openstreetmap.org/way/404517246), [연결통로](https://www.openstreetmap.org/way/803382833), [파미에타운](https://www.openstreetmap.org/way/472262363), [버스터미널](https://www.openstreetmap.org/way/468581498)을 기준으로 삼았다.

The store uses a 40-point plan. The ground-floor shop wall steps back 2 m from the coach hall. The game renders the buses on one level. Removing the generic building lets its existing bus generator place both islands and 43 bays. This is the game's layout, not a count of real departure bays. The 16-point link belongs to the store. Its floor is 28.45 m above the store anchor and 27.66 m above the annex anchor. Both reach the same 83.67 m elevation. The collision edge meets the western landing while the map replacement area stops inside it. The road below stays open. The railway station remains a separate model.

## 외관 검토 / Visual review

- [남서쪽](https://commons.wikimedia.org/wiki/File:Dongdaegu_Intermodal_Centre.jpg)과 [건너편](https://commons.wikimedia.org/wiki/File:Dongdaegu_Bus_Center.JPG) 사진에서 세 면이 같은 깊이에 놓이지 않는 것을 확인했다. 윗부분을 내밀고 그 밑의 유리 띠는 뒤로 물렸다. [야간 출입구](https://commons.wikimedia.org/wiki/File:Dongdagu_transfer_complex.jpg)의 따뜻한 천장등과 어두운 유리벽을 따로 표현했다. 대형 액자는 직접 만든 도형으로 채웠다.
- The [ninth floor](https://www.shinsegae.com/cms12/SC00013/guide/floor/__icsFiles/afieldfile/2026/12/18/9F-20261218030513-20261218030516.png) and the [outdoor play area](https://www.shinsegae.com/store/entertainment/zooraji-theme-park.do?storeCd=SC00013) show a garden, a reclining elephant and two timber lattice towers. The first roof study put the open court too far east. Checking the orientation against [World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) put it on the railway side, with the tall part of the annex to the west of the parking area. No photographs or map imagery are in the models.
- 코끼리의 눈이 옆으로 튀어나와 보이던 초안을 바꿔 얼굴 면을 따라 동심원으로 새겼다. 귀는 접힌 부채꼴로 다듬고 등과 다리의 목재 무늬를 구분했다. 정원의 바닥등과 난간등은 밤에만 켜진다. [야외 충전 안내](https://www.shinsegae.com/cms12/SC00013/guide/floor/__icsFiles/afieldfile/2025/07/03/gehpoThhgXbe.jpg)의 50면은 두 줄로 나누고 가로등 주변에 빛이 번지도록 했다.
- The estimates include overall heights of 57.89 and 40.44 m, the storey and soffit levels, finishes, individual chargers, artwork, plants, rooftop equipment and night illumination. The exterior includes the enclosed moving walk. There is no indoor ride, separate upper bus route, shop interior, aquarium interior or underground garage.

## 검사 / Checks

Run `node scripts/gen-daegu-transfer.mjs` and `node tests/daegu-transfer.mjs`. Also run `node tests/regional-terminal-platforms.mjs` for the shared terminal logic. The new test checks both islands, reversing clearances, column and pier positions, the roof garden, all 50 chargers, repeated visits, the transition from day to night and anchor heights. The game loader renders the existing KTX station and coach platforms in the review images.

| Model | Draws | Triangles | GLB bytes |
|---|---:|---:|---:|
| 대구신세계 | 1 | 19,082 | 1,127,180 |
| 파미에타운 | 1 | 12,122 | 735,932 |
