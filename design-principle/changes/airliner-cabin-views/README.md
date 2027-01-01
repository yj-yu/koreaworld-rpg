# 여객기 기내 시점 / Airliner views

| 기준 / Revision | Commit |
|---|---|
| main | `611d7002beb50283fbb415c1afedc43c94d607a5` |
| feat/airliner-cabin-views | `a59502a85f27687486c85e0b82a6a3fa4046567b` |

[KO101 동시 화면 / Two players on KO101](ko101.gif)

인천공항에서 조종사 하늘과 승객 다온이 같은 비행을 보는 모습입니다. 로컬 방 서버와 Chrome 세 세션으로 비행했습니다. GIF는 활주로부터 시작하고 실제 게임 24초를 12초로 재생합니다. 게임에서는 이륙 전 유도로를 따라 자동으로 이동합니다.

The pilot and one of two passengers share a flight from Incheon in three Chrome sessions with a local room server. The GIF starts on the runway and plays 24 seconds in 12 seconds. Taxiing happens automatically in the game.

`npm run ui:visual`로 한국어, 여름 정오, 최저 화질에서 PC 960x540, 터치 844x390 화면을 비교했습니다. 조종석은 활주로 출발 지점, 승객은 활주 시작 13초 후의 같은 기체 위치입니다. 기본 브랜치에서 승객은 외부만 볼 수 있어 좌석과 좌우 창가의 비교 기준이 같습니다. 메뉴는 여객기 조종 중 이동 항목을 열었습니다. 지형 로딩 시차도 차이 이미지에 포함될 수 있습니다.

The same Korean summer noon scene runs at low quality on desktop (960x540) and touch (844x390). Pilots face the runway at rest. The three passenger comparisons use the same departure pose 13 seconds into the takeoff roll. Main only has the exterior camera. The travel menu is open while piloting. Differences can include terrain streaming timing.

| 화면 / View | PC | Mobile |
|---|---|---|
| 조종석 / Cockpit | [before](pilot/pc-before.png) / [after](pilot/pc-after.png) / [diff](pilot/pc-diff.png) | [before](pilot/mobile-before.png) / [after](pilot/mobile-after.png) / [diff](pilot/mobile-diff.png) |
| 승객 좌석 / Seat | [before](seat/pc-before.png) / [after](seat/pc-after.png) / [diff](seat/pc-diff.png) | [before](seat/mobile-before.png) / [after](seat/mobile-after.png) / [diff](seat/mobile-diff.png) |
| 왼쪽 창가 / Left window | [before](left/pc-before.png) / [after](left/pc-after.png) / [diff](left/pc-diff.png) | [before](left/mobile-before.png) / [after](left/mobile-after.png) / [diff](left/mobile-diff.png) |
| 오른쪽 창가 / Right window | [before](right/pc-before.png) / [after](right/pc-after.png) / [diff](right/pc-diff.png) | [before](right/mobile-before.png) / [after](right/mobile-after.png) / [diff](right/mobile-diff.png) |
| 이동 메뉴 / Travel menu | [before](menu/pc-before.png) / [after](menu/pc-after.png) / [diff](menu/pc-diff.png) | [before](menu/mobile-before.png) / [after](menu/mobile-after.png) / [diff](menu/mobile-diff.png) |
