# 상황별 단축키 안내 / Contextual keyboard suggestions

PC에서는 단축키 막대를 접어도 지금 쓸 수 있는 동작 하나와 키가 보인다. 버튼을 누르면 해당 키를 누른 것처럼 실행한다. 목록을 펼치면 추천을 목록 안에서만 보여 준다. 설정의 추천 단축키로 끄거나 다시 켤 수 있다. 첫 가이드, 대화창, 큰 지도, 터치 조작, 실내, 레이스 중에는 표시하지 않는다.

On desktop the collapsed controls show one action and its key. Select the action to use the same command as the keyboard. Expanding the list moves recommendations into the panel. Settings lets players disable or restore them. The first guide, dialogs, full map, touch controls, interiors and races suppress the suggestion.

| 상황 / View | 변경 전 / Before | 변경 후 / After | 차이 / Difference |
| --- | --- | --- | --- |
| 걷기 / Walking | ![Before](walk/pc-before.png) | ![After](walk/pc-after.png) | ![Diff](walk/pc-diff.png) |
| 역 주변 / Near a station | ![Before](station/pc-before.png) | ![After](station/pc-after.png) | ![Diff](station/pc-diff.png) |
| 펼친 목록 / Expanded | ![Before](expanded/pc-before.png) | ![After](expanded/pc-after.png) | ![Diff](expanded/pc-diff.png) |
| 운전 / Driving | ![Before](drive/pc-before.png) | ![After](drive/pc-after.png) | ![Diff](drive/pc-diff.png) |
| 설정 / Settings | ![Before](settings/pc-before.png) | ![After](settings/pc-after.png) | ![Diff](settings/pc-diff.png) |

## 왼쪽 아래 상세 / Lower-left detail

| 상황 / View | 변경 전 / Before | 변경 후 / After |
| --- | --- | --- |
| 걷기 / Walking | ![Before](walk/detail-before.png) | ![After](walk/detail-after.png) |
| 역 주변 / Station | ![Before](station/detail-before.png) | ![After](station/detail-after.png) |
| 운전 / Driving | ![Before](drive/detail-before.png) | ![After](drive/detail-after.png) |

## 비교 조건 / Comparison

기준 `0fbb1e037`, 변경 `3e372adee`. Chromium, 한국어, PC 1280 x 720, 배율 1. [비교 시나리오](../../shortcut-guide.mjs)에서 이동 모드와 역 안내 표시 상태를 같은 순서로 고정한다. 월드와 주변 알림은 가려서 단축키 막대와 설정만 비교한다. 하단 왼쪽의 빈 자리에 추천 한 개를 추가했다. 오른쪽 기본 조작 안내와 터치 조작은 유지한다.

Baseline `0fbb1e037`, change `3e372adee`. Chromium, Korean, desktop 1280 x 720 at 1x. The [scenario](../../shortcut-guide.mjs) supplies the same movement modes and station prompt states to both views. The world and notifications are masked to isolate the controls and settings. The suggestion occupies the previously empty space beside Shortcuts. Movement hints and touch controls are unchanged.

탐색 HUD를 불러와 실제 공통 버튼 크기를 적용했다. 상세 이미지는 같은 조건에서 왼쪽 아래 410 x 68 영역을 촬영했다. 설정의 시점과 조작에서 추천을 끄고 다시 켠 뒤 장소 검색이 열리는지도 확인했다.

The scenario mounts the exploration HUD to use the shared button sizes. Detail views show the bottom-left 410 x 68 pixels under the same conditions. It also disables and restores suggestions in Settings, then opens place search from the button.
