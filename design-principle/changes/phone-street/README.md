# Street actions and route distance

Before `9c034f99f2206b4bd0410976a8b5a9a97d243ff4`

After `89a92e92cebe9c55604d3868e90b7e7bc2ff1a9b`

The comparisons use `npm run ui:visual` with Chromium 124, system fonts and the same street controls at 14:04 in Banpo-dong. The two folders contain Korean and English. The scene uses the repository styles and icon paths on a flat background so the moving world cannot change the result. The visible View control has an extra inline `user-select:none` to exercise the old substring selector. A physical phone may serialize its styles differently.

| File | CSS pixels | Setup |
| --- | --- | --- |
| pc | 1280 x 720 | Follow on the current route, keyboard and mouse |
| mobile | 402 x 874 | Walking home, top inset 62, bottom inset 34 |
| narrow | 320 x 568 | Next trip at 08:30, controls at 130% |
| landscape | 568 x 320 | Same next trip, 130%, clock, wish and camera |
| wide | 844 x 390 | Current route, 46 px reserved on both sides |

The gap between Home and View went from a 34 px overlap to 8 px on the 402 px screen. The center of View now reaches View. Follow clears the time and distance without CSS anchors. In short landscape the wish and camera fit under the clock. No game action has been removed. The regression is in `tests/citizen-drawer.mjs`.

## 거리 행동과 길 안내

서울 반포동 14시 4분의 같은 화면을 한국어와 영어로 비교했습니다. 화면 이름과 크기는 위 표에 있습니다. Chromium 124와 시스템 글꼴에서 게임의 스타일과 아이콘을 사용하고, 움직이는 도시 배경은 단색으로 고정했습니다. 보이는 시점 버튼에 `user-select:none`을 넣어 과거 선택자 오류를 재현했습니다. 실제 기기마다 스타일이 기록되는 방식은 다를 수 있습니다.

너비 402의 화면에서 집과 시점 버튼이 34픽셀 겹치던 부분에 8픽셀 여유가 생겼습니다. 시점 버튼 가운데를 누르면 시점이 선택됩니다. CSS 앵커를 지원하지 않는 브라우저에서도 따라가기 버튼이 다음 일정을 가리지 않습니다. 좁은 가로 화면에서는 시계 아래에 소원과 사진 버튼을 두었습니다. 08시 30분 출발 예정인 두 화면은 조작부를 130%로 확대했습니다.
