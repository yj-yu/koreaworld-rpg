# 안산 중앙역 로데오거리 / Rodeo Street, Jungang Station, Ansan

건물 48동과 상가 벽 35면의 147칸을 구분했습니다. 위치는 37.318, 126.837 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다. #3352와 동일한 구역 등록 및 강남과 신촌 분류 수정이 들어갑니다.

카카오맵 로드뷰(December 2025)를 참고해 상가 벽 3면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (December 2025, viewed 2026-12-30) to revise 3 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1204103486  춘리마라탕 건물의 짙은 수평 띠와 긴 창, 아래층의 어두운 금속 프레임.
- 1204103586  아마죤과 보드게임카페가 있는 벽의 갈색 소형 타일, 밝은 띠와 유리 출입구.
- 1204103469  김비뇨기과와 메디칼약국 표지가 있는 벽의 회색 석재와 빽빽한 가로 창, 아래층 출입구는 추정.

### 게임 화면 / In-game comparison

`flowers`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](flowers-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `32df22da1f003e81b04ff9066adcf638703c4f7d`. After = `2b3eeb0e6b`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| bookshop | ![Before](bookshop-before.jpg) | ![After](bookshop-after.jpg) |
| arcade | ![Before](arcade-before.jpg) | ![After](arcade-after.jpg) |
| fashion | ![Before](fashion-before.jpg) | ![After](fashion-after.jpg) |
| flowers | ![Before](flowers-before.jpg) | ![After](flowers-after.jpg) |
| avenue | ![Before](avenue-before.jpg) | ![After](avenue-after.jpg) |

![bookshop, night](bookshop-night.jpg)

![arcade, night](arcade-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.318&lon=126.837&touch=0' VIEWS=scripts/ansan/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
