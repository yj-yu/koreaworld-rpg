# 평택 송탄 신장쇼핑몰 / Sinjang Shopping Mall, Songtan, Pyeongtaek

건물 158동과 상가 벽 221면의 401칸을 구분했습니다. 위치는 37.0807, 127.052 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다. #3352와 동일한 구역 등록 및 강남과 신촌 분류 수정이 들어갑니다.

카카오맵 로드뷰(July 2025)를 참고해 상가 벽 3면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (July 2025, viewed 2026-12-30) to revise 3 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1198288709  월리샵팩토리의 흰 타일과 밝은 창틀, 황토색 셔터 색조.
- 1198288709  토니모리 쪽의 벽돌 기둥과 짙은 청록 띠, 흰 타일 상층.
- 1198288343  보스양복점의 회색 타일과 짙은 나무 창틀, 옆 점포까지 이어지는 붉은 차양.

### 게임 화면 / In-game comparison

`stew`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](stew-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `73911ff9cb4114d0019c85d59162831286623ec1`. After = `6d729d6fe3`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| burger | ![Before](burger-before.jpg) | ![After](burger-after.jpg) |
| patch | ![Before](patch-before.jpg) | ![After](patch-after.jpg) |
| suits | ![Before](suits-before.jpg) | ![After](suits-after.jpg) |
| stew | ![Before](stew-before.jpg) | ![After](stew-after.jpg) |
| tacos | ![Before](tacos-before.jpg) | ![After](tacos-after.jpg) |
| market | ![Before](market-before.jpg) | ![After](market-after.jpg) |

![burger, night](burger-night.jpg)

![suits, night](suits-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.0807&lon=127.052&touch=0' VIEWS=scripts/pyeongtaek/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
