# 기내 착석 / Cabin seating

`eae14fc1f` (main) → `db9c4942d` (feature), ICN, Korean, summer noon, low settings. PC 1280 × 720, touch 844 × 390. The UI comparison keeps the game canvas and seat prompt. Row 16 faces the A/B/C side during boarding and cruise. Window scenery, screen loading and passing objects can also appear in the pixel diff.

인천공항에서 같은 항공편에 탑승해 16열 왼쪽을 바라봤습니다. 출발 전에는 착석 안내가 없었고 비행 중에는 한 자리만 제시했습니다. 이제 두 상황에서 같은 쪽 좌석 번호를 누르거나 E로 가까운 빈자리에 앉습니다. 창밖 풍경과 모니터의 로딩 시점 차이도 픽셀 비교에 포함됩니다.

| View | Before | After | Diff |
| --- | --- | --- | --- |
| 탑승 / PC boarding | ![](boarding/pc-before.png) | ![](boarding/pc-after.png) | ![](boarding/pc-diff.png) |
| 탑승 / Touch boarding | ![](boarding/mobile-before.png) | ![](boarding/mobile-after.png) | ![](boarding/mobile-diff.png) |
| 순항 / PC cruise | ![](aisle/pc-before.png) | ![](aisle/pc-after.png) | ![](aisle/pc-diff.png) |
| 순항 / Touch cruise | ![](aisle/mobile-before.png) | ![](aisle/mobile-after.png) | ![](aisle/mobile-diff.png) |

Walk to the row and look to the desired side. Press E for a nearby free seat or tap a seat number. Stand with E or a movement key when the seat belt sign is off. The separate three-client capture shows 15D and 16D from 16C.

![16C에서 본 동승자 / Passengers from 16C](passengers.jpg)
