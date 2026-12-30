# 부천역 북부 로데오거리 / Rodeo Street, Bucheon Station

건물 76동과 상가 벽 85면의 161칸을 구분했습니다. 위치는 37.4857, 126.782 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다. #3258과 동일한 구역 등록 코드를 포함합니다.

카카오맵 로드뷰(December 2025)를 참고해 상가 벽 3면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (December 2025, viewed 2026-12-30) to revise 3 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1203656062  린생사진관 쪽 흰 띠와 검은 창틀, 착한필름의 파란 간판과 노란 차양.
- 1203727468  이디야 쪽 붉은 벽돌과 남색 띠, 더진국의 붉은 간판.
- 1203656029  토이스토리의 주황색 차양과 전구 테두리, 밝은 유리 입구.

### 게임 화면 / In-game comparison

`photo`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](photo-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `a4c0ab151511a2736cf0e9ca553da4b967bf04c3`. After = `ebf31e3811`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| rodeo | ![Before](rodeo-before.jpg) | ![After](rodeo-after.jpg) |
| toys | ![Before](toys-before.jpg) | ![After](toys-after.jpg) |
| photo | ![Before](photo-before.jpg) | ![After](photo-after.jpg) |
| cafe | ![Before](cafe-before.jpg) | ![After](cafe-after.jpg) |

![rodeo, night](rodeo-night.jpg)

![photo, night](photo-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.4857&lon=126.782&touch=0' VIEWS=scripts/bucheon/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
