# 지역 장날과 국가유산 찾기 / Find local markets and heritage

Before `391150709b1747661685371f903c581aa631d9ae` (origin/main)

After `f29f0b582233264e079a98c6173d3c3277a23675`

| 화면 / View | 기기 / Device | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- | --- |
| 도시 도장 / City stamps | PC 1280 x 720 | [Before](quest/pc-before.png) | [After](quest/pc-after.png) | [Diff](quest/pc-diff.png) |
| 도시 도장 / City stamps | Touch 390 x 844 | [Before](quest/mobile-before.png) | [After](quest/mobile-after.png) | [Diff](quest/mobile-diff.png) |
| 장날 찾기 / Directory | PC 1280 x 720 | [Before](directory/pc-before.png) | [After](directory/pc-after.png) | [Diff](directory/pc-diff.png) |
| 장날 찾기 / Directory | Touch 390 x 844 | [Before](directory/mobile-before.png) | [After](directory/mobile-after.png) | [Diff](directory/mobile-diff.png) |
| 오늘의 도시 / Today in town | PC 1280 x 720 | [Before](heritage/pc-before.png) | [After](heritage/pc-after.png) | [Diff](heritage/pc-diff.png) |
| 오늘의 도시 / Today in town | Touch 390 x 844 | [Before](heritage/mobile-before.png) | [After](heritage/mobile-after.png) | [Diff](heritage/mobile-diff.png) |
| 국가유산 / Heritage | PC 1280 x 720 | [Before](heritage-directory/pc-before.png) | [After](heritage-directory/pc-after.png) | [Diff](heritage-directory/pc-diff.png) |
| 국가유산 / Heritage | Touch 390 x 844 | [Before](heritage-directory/mobile-before.png) | [After](heritage-directory/mobile-after.png) | [Diff](heritage-directory/mobile-diff.png) |

## 한국어

제주 표선오일시장 좌표에서 2026년 12월 12일 오전 10시(한국 시간), 한국어, 새 저장 상태로 비교했다. 도시 도장 탭의 장날 카드는 오늘 장이 서는 곳을 가까운 순서로 네 곳까지 보여 준다. 나머지는 펼쳐서 볼 수 있다. 새 버튼을 누르고 표선면을 검색하면 장날, 주차장과 공중화장실 정보, 지도 표시와 이동 버튼을 볼 수 있다. 기존 버전에는 검색 창이 없어 그 자리에 장날 카드를 그대로 담았다. 이웃한 철도 카드도 같은 브랜치의 노선 변경을 반영한다.

오늘의 도시 카드에서는 지역 국가유산 찾기를 열었다. 기존 화면에는 이 버튼이 없어 카드 목록을 그대로 비교했다. 처음 열면 가장 가까운 지역 한 곳의 자료만 읽는다. 이 화면은 제주 자료다. 발견 지점은 게임의 기존 도장 위치에 해당하고, 나머지는 길 안내용이다.

게임의 퀘스트 목록에서 오늘의 도시와 장날 카드 주변을 각각 분리해 촬영했다. 실제 CSS, 퀘스트 카드 함수, 도시 탐험 모듈, 지역 장날 자료를 썼다. 두 버전 모두 앞쪽 퀘스트, 3D 배경, 실제 이동 처리는 제외했다. 터치 화면은 브라우저 에뮬레이션이다.

## English

Both captures start at the Pyoseon market coordinates on Jeju, 12 December 2026 at 10:00 KST, in Korean with a fresh save. The City stamps card now lists the four nearest markets for the day, with more available on expansion. Opening the directory and searching for 표선면 shows the market date, parking and restroom flags, map marker and travel actions. The baseline keeps the quest list visible because there was no directory. The adjacent train cards also reflect route updates on this branch.

The regional heritage button opens from Today in town. The earlier version remains on the quest list. Opening the directory requests only the nearest region, Jeju in this example. Discovery sites correspond to existing stamp locations. Other entries are for navigation.

The comparison isolates the sections around Today in town and the market card in the quest list. It runs the real styles, quest card functions, city discovery modules and local market data. Earlier cards, 3D rendering and in-world movement are outside the fixture. The touch viewport uses browser emulation.

## 재현 / Reproduce

시나리오는 로컬 주소 두 개의 요청을 가로채 위에 명시한 변경 전후 커밋의 파일로 응답한다. 두 커밋이 모두 로컬에 있어야 한다.

The scenario intercepts both local URLs and serves the two revisions recorded above. Both commits must be available locally.

```sh
npm run ui:visual -- --before http://localhost:4400/ --after http://localhost:4401/ --scenario design-principle/changes/regional-market/compare.mjs --out design-principle/changes/regional-market
```
