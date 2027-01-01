# 고양 일산 라페스타 / La Festa, Ilsan, Goyang

건물 32동과 상가 벽 31면의 148칸을 구분했습니다. 위치는 37.661, 126.770 부근입니다. 기존 간판, 건물 높이, 출입구와 충돌 도형을 유지합니다. #3258의 구역 등록 코드와 함께 구역 삽입 시 잘못 분류되던 신촌과 강남을 순번 대신 이름으로 찾습니다.

카카오맵 로드뷰(December 2025)를 참고해 상가 벽 4면을 손봤습니다. 상호가 다르거나 가려진 곳은 같은 거리의 외관을 참고해 추정했습니다. 나머지 벽과 정확한 색, 층수, 창 간격은 추정입니다.

We used Kakao Map Road View (December 2025, viewed 2026-12-30) to revise 4 storefront walls. Nearby finishes informed uncertain matches. Other walls, exact colours, dimensions and floor counts remain estimates. The original signs, entrances and collision geometry are unchanged.

### 파노라마별 관찰 / Panorama notes

- 1203808329  파스쿠찌의 검은 간판과 얕은 베이지 차양, 검은 창틀과 유리 상층.
- 1203808144  알라딘 건물의 황토색 외벽과 넓은 유리창, 할리스의 붉은 입구. 곡면은 기존 윤곽 유지.
- 1203808144  알라딘 건물 아래 석재 띠와 갈색 출입문을 참고해 추정.
- 1203808553  라페스타 외곽의 회색 판재와 돌출된 유리 구획, 후퇴한 점포를 참고해 추정.

### 게임 화면 / In-game comparison

`books`, 13:00, Korean desktop, nine regional branches tested together. The screenshots are from the game.

| 기존 PR / Previous | 수정 후 / Revised |
| --- | --- |
| ![Previous](books-after.jpg) | ![Revised](roadview-pass.jpg) |

### 첫 작업 기록 / Initial pass

Desktop, Korean, 1120 × 630, 13:00. Before = `d33914485f3cb6aceb923c2fed3c5ce2aa91a011`. After = `c6b07209f9`. The night views are mobile emulation at 844 × 390, 21:00. Traffic, people and streaming vary.

| View | Before | After |
| --- | --- | --- |
| gallery | ![Before](gallery-before.jpg) | ![After](gallery-after.jpg) |
| cinema | ![Before](cinema-before.jpg) | ![After](cinema-after.jpg) |
| lens | ![Before](lens-before.jpg) | ![After](lens-after.jpg) |
| books | ![Before](books-before.jpg) | ![After](books-after.jpg) |
| plaza | ![Before](plaza-before.jpg) | ![After](plaza-after.jpg) |

![gallery, night](gallery-night.jpg)

![lens, night](lens-night.jpg)

## Reproduce

Start Vite on port 5199. Run the capture on the base and the feature branch separately.

```sh
URL='http://127.0.0.1:5199/?lang=ko&lat=37.661&lon=126.770&touch=0' VIEWS=scripts/goyang/views.json node scripts/snu-station/look.mjs OUT
```

Keep a copy of the views file outside the tree for the base. For mobile use touch=1, PHONE=1 and HOUR=21.
