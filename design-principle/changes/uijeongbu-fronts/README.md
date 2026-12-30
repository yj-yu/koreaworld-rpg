# 의정부 부대찌개거리 / Budae Jjigae Street, Uijeongbu

건물 149동과 상가 벽 178면의 282칸을 구분했습니다. 위치는 37.7446, 127.0495 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다. #3258과 같은 사각형 구역 등록 방식을 포함해 독립 적용 가능합니다.

카카오맵 로드뷰(June 2026)를 참고해 상가 벽 5면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (June 2026, viewed 2026-12-30) to revise 5 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1211666380  형네식당의 적갈색 상층과 긴 창, 붉은 기둥과 검은 간판 띠.
- 1211666382  경원식당의 황토색 간판과 회색 타일, 가로 창살.
- 1211666382  한양식당의 크림색 간판과 청록색 하단, 바깥 의자.
- 1211666374  장흥식당의 분홍빛 상층과 밝은 창틀, 흰 간판. 옆 차양은 추정.
- 1211666384  준주네슈퍼의 작은 사각 타일, 바랜 붉은 차양과 녹색 하단.

### 게임 화면 / In-game comparison

`odeng`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](odeng-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `ed7a1a11f4ca3757a82f3d469f722cd53572be8b`. After = `2358a033ee`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| odeng | ![Before](odeng-before.jpg) | ![After](odeng-after.jpg) |
| stew | ![Before](stew-before.jpg) | ![After](stew-after.jpg) |
| east | ![Before](east-before.jpg) | ![After](east-after.jpg) |
| north | ![Before](north-before.jpg) | ![After](north-after.jpg) |

![odeng, night](odeng-night.jpg)

![stew, night](stew-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.7446&lon=127.0495&touch=0' VIEWS=scripts/uijeongbu/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
