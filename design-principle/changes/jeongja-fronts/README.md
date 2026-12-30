# 성남 분당 정자동 카페거리 / Jeongja Cafe Street, Seongnam

건물 16동과 상가 벽 33면의 99칸을 구분했습니다. 위치는 37.37, 127.106 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다.

카카오맵 로드뷰(August 2026)를 참고해 상가 벽 4면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (August 2026, viewed 2026-12-30) to revise 4 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1213826134  테라스의 연속된 회색 천 차양과 접이창, 의자. 칸별 배치는 추정.
- 1213826128  모서리의 검은 돌출 띠와 통유리, 따뜻한 조명. 칸별 배치는 추정.
- 1213826114  서점 북관 쪽 적갈색 수평 띠와 넓은 창, 어두운 하부. 점포 구분은 추정.
- 1213826114  남쪽 상가의 회색 띠와 청록빛 유리창을 참고해 추정.

### 게임 화면 / In-game comparison

`terrace`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](terrace-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

상호를 확인한 27칸과 상호가 따로 없는 72칸을 구분했습니다. 계단 통로는 게임의 기존 판정으로 비워 둡니다.

27 bays have named signs. The other 72 use the existing generic signs. The game leaves stair entrances open.

Desktop, Korean, 1120 × 630, 13:00. Before = `485ad61eca11d1803f77b58b7db704af997d9e29`. After = `b04e443ee9`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| terrace | ![Before](terrace-before.jpg) | ![After](terrace-after.jpg) |
| corner | ![Before](corner-before.jpg) | ![After](corner-after.jpg) |
| bookshop | ![Before](bookshop-before.jpg) | ![After](bookshop-after.jpg) |
| station | ![Before](station-before.jpg) | ![After](station-after.jpg) |

![terrace, night](terrace-night.jpg)

![corner, night](corner-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.37&lon=127.106&touch=0' VIEWS=scripts/jeongja/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
