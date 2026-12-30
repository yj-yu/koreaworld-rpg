# 삼례시외버스터미널 환승 / Changing buses at Samnye

전주대학교에서 삼례터미널까지 가는 경로를 오전 7시 11분에 검색했다.
전주 355번이 삼례시외버스터미널에 도착하는 시각은 두 경로 모두 07:59다.
기존 안내는 71m를 걸어 08:14 버스에 타도록 했다. 이제 같은 승강장에서
2분 뒤 완주 원이문 방면 버스에 탈 수 있다. 도착 예정 시각은 08:15에서
08:02로 앞당겨졌다. 이 예시의 정류장 순서와 이동 시간은 게임 내 추정치다.

A 07:11 search from Jeonju University to Samnye Terminal puts the player on
Jeonju bus 355. Both plans reach Samnye Intercity Bus Terminal at 07:59.
The previous plan required a 71 m walk to catch the 08:14 bus. The new plan
uses the same platform for the 08:01 Wanju bus toward Wonimun, arriving
at 08:02 instead of 08:15. The stop order and travel times are game estimates.

## 연결 지역 / Connecting areas

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 터치 / Touch (0.95%) | ![연결 지역 변경 전](areas/mobile-before.png) | ![연결 지역 변경 후](areas/mobile-after.png) | ![Connecting areas on touch](areas/mobile-diff.png) |
| PC (0.28%) | ![Connecting areas before](areas/pc-before.png) | ![Connecting areas after](areas/pc-after.png) | ![Connecting areas on desktop](areas/pc-diff.png) |

## 경로 요약 / Journey summary

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 터치 / Touch (0.07%) | ![경로 요약 변경 전](plan/mobile-before.png) | ![경로 요약 변경 후](plan/mobile-after.png) | ![Journey summary on touch](plan/mobile-diff.png) |
| PC (0.02%) | ![Journey summary before](plan/pc-before.png) | ![Journey summary after](plan/pc-after.png) | ![Journey summary on desktop](plan/pc-diff.png) |

## 환승 구간 / Journey details

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 터치 / Touch (20.62%) | ![환승 구간 변경 전](steps/mobile-before.png) | ![환승 구간 변경 후](steps/mobile-after.png) | ![Journey details on touch](steps/mobile-diff.png) |
| PC (5.95%) | ![Journey details before](steps/pc-before.png) | ![Journey details after](steps/pc-after.png) | ![Journey details on desktop](steps/pc-diff.png) |

## 하차 직후 / After alighting

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 터치 / Touch (11.13%) | ![하차 직후 변경 전](transfer/mobile-before.png) | ![하차 직후 변경 후](transfer/mobile-after.png) | ![After alighting on touch](transfer/mobile-diff.png) |
| PC (3.19%) | ![After alighting before](transfer/pc-before.png) | ![After alighting after](transfer/pc-after.png) | ![After alighting on desktop](transfer/pc-diff.png) |

## 비교 조건 / Capture conditions

지역 버스 화면이 없는 `origin/main`의 `7dcfcd0d93` 대신 같은 기능을 갖춘
수정 전 `7fc8dc00a7`과 변경 후 `4cd03c566c`를 비교했다.
[휴대폰 단독 테스트](../../../tests/regional-phone.py)와
[화면 비교 도구](../../visual-review.mjs)를 사용했다.
한국어 Chromium, 2026년 12월 28일 월요일 07:11 KST, 터치 360 × 740과
PC 1280 × 720, 화면 배율 1, 동작 줄이기 조건이다. 주황색은 달라진 픽셀이다.
환승 구간은 양쪽 모두 목록 맨 아래에서 21픽셀 위로 올려 촬영했다.

지역 버스와 환승에서 전주를 열고 `jeonju-JUB305100651`을 검색한다.
목적지 찾기에서 다른 지역을 선택하고 완주에서 `wanju-JUB312101673`을 검색한다.
대기 후 승차, 하차 지점까지 이동, 하차 순으로 누른다. 이전에는 다음 승차 버튼이
비활성화됐다. 변경 후에는 이동 없이 승차할 수 있고 새로고침 뒤에도 환승을
이어 삼례터미널에서 내릴 수 있었다. 실제 기기와 3D 월드 주행은 검사하지 않았다.

The regional bus screen was absent from `origin/main` at `7dcfcd0d93`.
The standalone phone harness compared `7fc8dc00a7` with `4cd03c566c` using
the visual review tool in Korean Chromium. Both runs used Monday, December 28,
2026 at 07:11 KST, 360 × 740 touch and 1280 × 720 desktop, scale 1 and reduced
motion. Orange marks changed pixels. The details view is 21 pixels above
the bottom of each list.

In Regional buses, select Jeonju and search for `jeonju-JUB305100651`.
Choose a destination in another region, select Wanju and search for
`wanju-JUB312101673`. Board, skip to the exit and alight. The old plan
disabled boarding until the player walked closer. With the update, boarding
is enabled immediately. Reloading and resuming the transfer also reached
Samnye Terminal on both devices. The harness verified that the saved
arrival and boarding IDs were `jeonju-GGB312500010` and `wanju-GGB312500010`.
This comparison excludes physical devices and 3D driving.
