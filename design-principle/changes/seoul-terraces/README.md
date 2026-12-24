# 남산과 강남역 서초동 / Namsan and Seocho near Gangnam Station

[Before b68e2dddf](https://github.com/yj-yu/koreaworld-rpg/commit/b68e2dddf8862705f7ce1f196caba1c4d4154a79) / [After 8c552c623](https://github.com/yj-yu/koreaworld-rpg/commit/8c552c623d18e0cd3c71ad32c5107e6d00afc7fa) / [시점 / Camera positions](review.mjs)

남산서울타워 동쪽에 유리 출입구와 계단을 놓고 북쪽 광장에서 옥상으로 걸어갈 수 있게 했습니다. 두 광장의 돌바닥은 지형을 따릅니다. 강남역 서쪽의 서초 사옥에는 채광창과 옥상 정원 여섯 곳, 나무 열한 그루와 벤치를 더하고 화강석 포장의 줄눈을 새겼습니다. 계단 치수, 나무, 재질, 조명과 정원 배치는 추정입니다.

The north stairs lead from the plaza to the roof at N Seoul Tower. The east entrance has glass doors and a short stair. Both paved approaches follow the terrain. The Seocho office complex west of Gangnam Station has a skylight, six planting beds, eleven trees, benches and recessed joints in the granite paving. Stair dimensions, vegetation, materials, lighting and garden layout are estimates.

## 촬영 조건 / Conditions

Chrome, PC 1280 x 720, mobile 390 x 844, DPR 1, ko, summer, cinematic, npc=0.

동일한 장소와 방향, 기기별 시야각으로 게임 장면만 비교합니다. 남산에서는 지면에서 1.65m, 서초에서는 건물 기준점을 따라 카메라를 둡니다. 휴대폰은 터치 에뮬레이션이며 차량, 식생과 그림자 일부는 달라질 수 있습니다.

Only the rendered scene is captured. Both versions use the same location, direction and per-device lens. The camera is 1.65 m above ground at Namsan and relative to the building anchor in Seocho. Mobile uses touch emulation. Vehicles, vegetation and some shadows may vary.

* [남산, 동쪽 입구 / Namsan east portal](east/), 유리 현관, 외부 계단과 포장 / Glazed entrance, exterior steps and paving. noon, 260°, FOV 65° / 83°.
* [남산, 북쪽 계단 / Namsan north stair](stair/), 옥상까지 이어지는 30단과 양쪽 난간 / Thirty steps and handrails up to the terrace. noon, 164°, FOV 54° / 74°.
* [남산, 야간 / Namsan at night](gate/), 입구와 조명 / Portal and lighting. night, 260°, FOV 52° / 78°.
* [서초, 정원 전경 / Seocho garden](garden/), 중정 위에서 본 옥상과 채광창 / Roof and skylight seen from above the court. noon, 150.0476°, FOV 46° / 62°.
* [서초, 나무 옆 / Seocho planting](tree/), 옥상 나무와 산책로 / Trees beside the garden walk. noon, 183.3148°, FOV 56° / 71°.
* [서초, 야간 / Seocho at night](terrace/), 정원과 벤치 / Garden and benches. night, 158.6058°, FOV 63° / 78°.

## 재현 / Reproduction

두 버전에서 각각 셰이더를 만들고 개발 서버를 시작합니다. 변경한 버전에서 다음 명령을 실행합니다.

Build shaders and start the two development servers, then run the following command on the proposed version.

```sh
npm run ui:visual -- --before http://127.0.0.1:5317/ --after http://127.0.0.1:5323/ --scenario design-principle/changes/seoul-terraces/review.mjs --out design-principle/changes/seoul-terraces
```
