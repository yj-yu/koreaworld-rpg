# 용인 보정동 카페거리 / Bojeong Cafe Street, Yongin

건물 86동과 상가 벽 104면의 189칸을 구분했습니다. 위치는 37.3214, 127.11 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다. #3258과 동일한 구역 등록 코드를 포함합니다.

카카오맵 로드뷰(July 2026)를 참고해 상가 벽 4면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (July 2026, viewed 2026-12-30) to revise 4 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1212551978  스시율의 옅은 석판, 검은 격자창과 낮은 회색 벽, 짙은 간판 띠.
- 1212551976  편의점의 밝은 창틀과 통유리, 짙은 수평 띠.
- 1212551894  카페 앞 회색 천 차양과 야외 좌석, 입간판을 참고해 추정.
- 1212551892  골목의 짙은 목재와 붉은 차양을 참고해 추정.

### 게임 화면 / In-game comparison

`roastery`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](roastery-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `890f0daffea5344403e28cee10ea897d94ad8508`. After = `239619728b`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| study | ![Before](study-before.jpg) | ![After](study-after.jpg) |
| roastery | ![Before](roastery-before.jpg) | ![After](roastery-after.jpg) |
| plot | ![Before](plot-before.jpg) | ![After](plot-after.jpg) |
| books | ![Before](books-before.jpg) | ![After](books-after.jpg) |
| milk | ![Before](milk-before.jpg) | ![After](milk-after.jpg) |

![study, night](study-night.jpg)

![roastery, night](roastery-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.3214&lon=127.11&touch=0' VIEWS=scripts/yongin/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
