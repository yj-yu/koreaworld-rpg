# 대전신세계와 엑스포타워 / Daejeon Shinsegae and Expo Tower

[낮과 밤 22개 시점 / Twenty-two daylight and night pairs](daejeon-expo-store.jpg)

![위 여섯 줄은 초안, 아래 여섯 줄은 수정본 / Six studies followed by the same six views after revision](daejeon-expo-store-review.jpg)

## 갑천 쪽 외관 / River frontage

[백화점](https://www.openstreetmap.org/way/923326999)과 [엑스포타워](https://www.openstreetmap.org/way/923326998)의 평면은 OpenStreetMap contributors (ODbL)를 따랐다. [점포 소개](https://www.shinsegae.com/store/main.do?storeCd=SC00060)와 [층별 안내](https://www.shinsegae.com/store/floor.do?storeCd=SC00060)를 기준으로 네 출입구와 타워로 이어지는 7층 연결통로를 배치했다. 타워의 초기 지면 높이를 43.50 m에서 지형을 불러온 뒤의 49.75 m로 맞췄다. 백화점 기준점은 50.10 m다. 연결통로는 이 기준에서 33.12 m부터 39.66 m까지를 차지한다. 아래로 지나다닐 수 있다.

The [opening overview](https://www.shinsegaegroupnewsroom.com/shinsegae-deajeon-shopping-landmark/) gives a 193 m, 43-storey tower, a store from B1 to 7F and a two-level roof park of about 4,500 pyeong. The [day view](https://images.shinsegaegroupnewsroom.com/wp-content/uploads/2025/12/shinsegae_9003.png) shows the silver screen projecting beyond the stone, especially at the west corner. At [night](https://images.shinsegaegroupnewsroom.com/wp-content/uploads/2025/12/shinsegae_9002.png) the fins read as separate white lines. The shop front, full-height entrance and two original astronomical prints have their own lighting. No photos, logos or advertisements are embedded.

- 초안은 호텔 창문이 너무 밝아 실제 야경의 수평선이 사라졌다. 창의 밝기를 낮추고 현관은 밝게 유지했다. 턱 앞에 얇은 면을 한 겹 더 붙인 시안에서는 거리가 멀어질수록 선이 깜박였다. 턱 자체를 아래 35층은 호박색, 위 8층은 하늘색으로 빛나게 바꿨다.
- Both tower index ranges keep the same four edges per level. The palette changes at night without adding a mesh, a material or a draw. The distribution of occupied rooms and the exact split of the colours are estimates from the reference view.

## 하늘공원 / Sky park

[옥상 안내도](https://www.shinsegae.com/cms12/SC00060/guide/floor/__icsFiles/afieldfile/2025/07/03/jC2sBbBzRPJB.jpg)의 서쪽 티라노 파크에서 미로정원, 대나무숲, 동쪽 오픈필드까지 이어지도록 구성했다. 남쪽에는 패밀리 포레스트 사이의 데크와 미러 폰드, 그린아고라를 뒀다. [개장 당시 사진](https://www.shinsegaegroupnewsroom.com/artistic-scientific-collaboration-daejeon-shinsegae/)에서 미끄럼틀과 공룡의 크기, 낮은 정원등과 연못 가장자리를 비교했다. 나무마다 수관과 가지 방향을 달리하고, 떠 보이던 공룡의 이빨을 위턱에 맞췄다. 어둡던 나무 데크에는 난간 안쪽 조명을 더했다.

The garden rises from 50.70 to 53.94 m over 18 steps. Two 14-step flights lead to the 53.08 m timber deck. The planting below the deck originally raised the ground by 33 cm. Moving it clear left a 2.14 m passage beneath the structure. The exterior height of the store including the garden house (57.28 m), individual levels, foliage, play equipment, paving and lighting are estimates. The garden models the routes, with stairs for the level changes. There are no shop, hotel or aquarium interiors, working rides or lifts.

## 검증 / Verification

Run `node scripts/regional-landmarks/chungcheong/big-buildings.mjs daejeon-expo-tower`, `node scripts/gen-daejeon-expo-store.mjs` and `node tests/daejeon-expo-store.mjs`. The test compares the loaded mesh and foot height at 368 points on all three flights, checks clearance under the deck and the hotel connection, and checks both tower light palettes at near and far range.

| Model | Draws | Near triangles | GLB bytes |
|---|---:|---:|---:|
| 대전신세계 | 1 | 18,945 | 1,128,520 |
| 엑스포타워 | 1 | 3,632 | 177,240 |
