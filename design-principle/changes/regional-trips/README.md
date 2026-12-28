# 지방 당일 여행과 지역 탐방 / Day trips outside Seoul

Before `76849f9b457a993c359a817e8c8077e12c14fac3` (#2212)

After `4a836b79dce881256651e927f8a0fb72e5378281`

| 화면 / View | 기기 / Device | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- | --- |
| 도시 도장 / City stamps | pc | [Before](quest/pc-before.png) | [After](quest/pc-after.png) | [Diff](quest/pc-diff.png) |
| 도시 도장 / City stamps | mobile | [Before](quest/mobile-before.png) | [After](quest/mobile-after.png) | [Diff](quest/mobile-diff.png) |
| 당일 여행 / Itinerary | pc | [Before](itinerary/pc-before.png) | [After](itinerary/pc-after.png) | [Diff](itinerary/pc-diff.png) |
| 당일 여행 / Itinerary | mobile | [Before](itinerary/mobile-before.png) | [After](itinerary/mobile-after.png) | [Diff](itinerary/mobile-diff.png) |
| 보호수 / Protected trees | pc | [Before](tree/pc-before.png) | [After](tree/pc-after.png) | [Diff](tree/pc-diff.png) |
| 보호수 / Protected trees | mobile | [Before](tree/mobile-before.png) | [After](tree/mobile-after.png) | [Diff](tree/mobile-diff.png) |
| 연계 버스 / Local buses | pc | [Before](connection/pc-before.png) | [After](connection/pc-after.png) | [Diff](connection/pc-diff.png) |
| 연계 버스 / Local buses | mobile | [Before](connection/mobile-before.png) | [After](connection/mobile-after.png) | [Diff](connection/mobile-diff.png) |
| 사진 명소 / Photo spots | pc | [Before](album/pc-before.png) | [After](album/pc-after.png) | [Diff](album/pc-diff.png) |
| 사진 명소 / Photo spots | mobile | [Before](album/mobile-before.png) | [After](album/mobile-after.png) | [Diff](album/mobile-diff.png) |

## 확인한 내용 / Review

제주 표선에서 2026년 12월 12일 오전 10시를 기준으로 도시 도장 탭을 비교했습니다.
기존 화면에는 네 가지 탐방 창이 없어 열기 전 모습을 왼쪽에 실었습니다.
첫 카드에서 일정과 교통, 보호수를 열고 엽서 앨범에서 사진 명소를 찾습니다.
모바일에서 긴 이름이 줄바꿈되고 화면이 옆으로 밀리지 않는지 확인했습니다.
표시 거리는 직선거리입니다. 추정한 정류장 순서를 검색에서 제외할 수 있습니다.

The fixture uses Pyoseon, Jeju at 10 am KST on December 12, 2026.
Before each new dialog the comparison shows the existing City stamps panel.
The first card opens the itinerary, transit and tree guides. Photo search is on the album card.
The scenario checks horizontal overflow and counts regional requests.
Only the tree and transit guides request a regional file, one each on open.
These are UI captures with real discovery data and a fixed player position. No world rendering is involved.

```sh
npm run ui:visual -- --before http://localhost:4400/ --after http://localhost:4401/ --scenario design-principle/changes/regional-trips/compare.mjs --out design-principle/changes/regional-trips
```
