# 안양일번가 / Anyang First Street

건물 161동과 상가 벽 211면의 429칸을 구분했습니다. 위치는 37.4, 126.922 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다. #3211, #3233과 별도로 적용할 수 있습니다.

카카오맵 로드뷰(November 2025)를 참고해 상가 벽 3면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (November 2025, viewed 2026-12-30) to revise 3 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1202874995  컴포즈커피의 노란 차양과 검은 주문창, 써브웨이의 어두운 돌출 차양과 계단.
- 1202874797  역전우동의 주황색 띠와 작은 차양, 상층 유리창.
- 1202874876  사진관 쪽의 검은 세로 창틀과 크림색 하부, 벽돌 구획. 임대 점포 경계는 추정.

### 게임 화면 / In-game comparison

`station`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](station-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `9a532fff647c773e551cf14616210250ad245eb5`. After = `2d024f304e`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| arcade | ![Before](arcade-before.jpg) | ![After](arcade-after.jpg) |
| photo | ![Before](photo-before.jpg) | ![After](photo-after.jpg) |
| grill | ![Before](grill-before.jpg) | ![After](grill-after.jpg) |
| station | ![Before](station-before.jpg) | ![After](station-after.jpg) |

![arcade, night](arcade-night.jpg)

![photo, night](photo-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.4&lon=126.922&touch=0' VIEWS=scripts/anyang/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
