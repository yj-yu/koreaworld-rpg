# 섬 귀항과 당일치기 / Island returns and day trips

## 비교 조건 / Capture conditions

- 변경 전 / Before / 9b61b520a0c03b278bcf0ad58a817c27ffe799e5
- 변경 후 / After / 43722fb050c59638f80c86702a6debe9fea0c815
- PC 1280 × 720, mobile 390 × 844, Korean, DPR 1, Chrome, Asia/Seoul
- 게임 시각 06:00, 우도 천진항에서 도보로 출발, 목적지는 제주 성산항입니다. 저장된 여정과 배송 의뢰는 없습니다.
- The player is on foot at Udo Cheonjin at 06:00 game time with Jeju Seongsan selected, no saved trip and no cargo.

기존 지역 여행 테스트와 같은 휴대폰 모듈을 Playwright에서 열었습니다. 두 기기 크기 모두 콘텐츠의 가로 넘침을 검사했습니다. 실제 휴대폰과 3D 항구에서 촬영한 화면은 아닙니다. 시각과 환승은 게임용 추정입니다.

Playwright opened the phone modules in the regional phone test fixture. Both viewports passed the horizontal overflow check. The captures use a simulated scene and mobile viewport. They do not show a physical device or the 3D harbour. The timetable and transfers are game estimates.

## 변경점 / Changes

1. 출발 화면에서 긴급 복귀 전에 일반 귀항 경로를 찾을 수 있습니다. The new mainland routes action sits above emergency return.
2. 육지로 가는 길에서 성산항과 제주항의 환승, 섬 안 이동과 마지막 출발을 확인하고 경로를 저장합니다. Mainland routes show the transfer at Seongsan, overland travel to Jeju Port and the latest departure that gets back today. Saving a route does not move the player.
3. 당일치기 화면에서 체류 시간에 따른 복귀 가능 여부를 확인합니다. The day trip view shows the return after a 60 minute visit and the longest possible stay.

두 상세 화면은 이전 버전에 없어서 같은 조건에서 기존 출발 안내와 목적지 선택 화면을 비교 대상으로 삼았습니다. 이전 main과의 비교는 PR #2240에 있습니다.

The two detail views are new. Their Before images show the existing departure and destination controls for the same trip. The original comparison against main is in PR #2240.

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 출발 PC / Planner | [Before](planner/pc-before.png) | [After](planner/pc-after.png) | [Diff](planner/pc-diff.png) |
| 출발 모바일 / Planner | [Before](planner/mobile-before.png) | [After](planner/mobile-after.png) | [Diff](planner/mobile-diff.png) |
| 귀항 PC / Mainland | [Before](mainland/pc-before.png) | [After](mainland/pc-after.png) | [Diff](mainland/pc-diff.png) |
| 귀항 모바일 / Mainland | [Before](mainland/mobile-before.png) | [After](mainland/mobile-after.png) | [Diff](mainland/mobile-diff.png) |
| 당일치기 PC / Day trip | [Before](day-trip/pc-before.png) | [After](day-trip/pc-after.png) | [Diff](day-trip/pc-diff.png) |
| 당일치기 모바일 / Day trip | [Before](day-trip/mobile-before.png) | [After](day-trip/mobile-after.png) | [Diff](day-trip/mobile-diff.png) |
