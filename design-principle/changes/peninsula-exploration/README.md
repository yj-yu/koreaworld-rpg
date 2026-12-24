# 한반도에서 명소 찾기 / Exploring the peninsula

[Before 553366debb8c79902213a7866a319c4e87f935a9](https://github.com/yj-yu/koreaworld-rpg/commit/553366debb8c79902213a7866a319c4e87f935a9) / [After ba6e5a75592fd699522ab203dd9c46a0fdfc8118](https://github.com/yj-yu/koreaworld-rpg/commit/ba6e5a75592fd699522ab203dd9c46a0fdfc8118)

## 지도와 그래프 / Map and figures

PC 1440 x 900, touch 390 x 844, touch 844 x 390. Chrome, DPR 1, ko, #peninsula.

한반도 전체는 2km 격자로, 도시 안쪽은 100m 격자로 건물 중심의 분포를 보여 줍니다. 선택한 명소와 유형을 확인하고, 높이 그래프에서 같은 장소로 이동하거나 거리 기준을 바꿀 수 있습니다. 건물 높이에는 추정치가 포함됩니다. 검색창에는 한국어와 영어를 모두 쓸 수 있습니다. 한글 화면에서는 지도와 그래프, 접근성 안내와 검색 결과도 한글로 읽을 수 있습니다. 주소에 한글이나 영어 이름을 넣어도 같은 지점이 선택됩니다. 실패한 지도 요청은 같은 페이지에서 다시 시도할 수 있습니다.

The overview aggregates building centers in 2 km cells. City views load 100 m cells on demand. A selected site has a label, type and model height. Locate a site from the skyline or change the radius of the distance figure. Some model heights are estimates. Map labels, charts, accessibility labels and feedback follow the selected language. A link in either language picks the same site. A failed map request can be retried here.

## 비교 조건 / Comparison

같은 기기와 입력 순서로 지도를 조작합니다. 모바일은 실제 기기 대신 터치 에뮬레이션을 사용합니다. 기존 화면에 없는 조작은 직전 상태를 담았습니다. 명소와 거리 통계는 각 버전에 포함된 자료를 사용합니다.

Each pair uses the same viewport, interaction sequence and scroll anchor. Phones use emulated touch. When the original has no equivalent control, Before shows the previous step. Each revision uses its published snapshot of the catalogue and distances.

* [한반도 전경 / Peninsula](overview/), 지도를 처음 열었을 때 / Initial view.
* [평양 류경호텔 / Pyongyang](match/), 한글로 류경호텔 검색 / Search for Ryugyong Hotel in Korean.
* [서울로 전환 / Switch to Seoul](switch/), 평양을 찾은 뒤 서울 탭 선택 / Select Seoul after finding a site in Pyongyang.
* [부산의 문화 시설 / Culture in Busan](culture/), 부산과 문화 유형 선택 / Busan with the culture filter.
* [여러 지점 찾기 / Several matches](lookup/), 역을 검색하고 두 번째 결과 선택 / Search for stations and advance one result.
* [확대 / Detail](zoom/), 같은 검색 결과에서 한 번 확대 / Zoom once. Before retains the same result without zoom controls.
* [건물 높이 / Model heights](skyline/), 남쪽에서 북쪽으로 본 높이 분포 / South to north by latitude.
* [높이 선택 / Skyline selection](tower/), 잠실의 555 m 모형 선택 / Select the 555 m model in Jamsil.
* [그래프에서 지도 열기 / From chart to map](sky-map/), 선택한 명소로 이동 / Locate the selection. Before retains the earlier search.
* [가까운 명소까지 거리 / Nearest landmark](reach/), 첫 거리 기준은 5km / Default 5 km threshold.
* [1km 안의 비율 / Within 1 km](reach-1km/), 같은 그래프에서 1km 위치 선택 / Select 1 km on the same figure.
* [지도 다시 불러오기 / Retry map request](reload/), 류경호텔 직접 링크에서 지도 자료 요청이 503으로 실패한 경우 / A 503 response for the map on the Ryugyong Hotel link.

## 재현 / Reproduction

두 버전의 public 폴더를 각각 서비스한 뒤 변경 브랜치에서 실행합니다. 주소는 서버에 맞춰 바꿀 수 있습니다.

Serve each public directory and run these commands on the proposed branch. Adjust the URLs to your servers.

```sh
npm run ui:visual -- --before http://127.0.0.1:5331/koreaworld-rpg/project/ --after http://127.0.0.1:5346/koreaworld-rpg/project/ --scenario design-principle/changes/peninsula-exploration/review.mjs --out design-principle/changes/peninsula-exploration
node design-principle/changes/peninsula-exploration/interaction.mjs http://127.0.0.1:5346/koreaworld-rpg/project/ chromium firefox webkit
```
