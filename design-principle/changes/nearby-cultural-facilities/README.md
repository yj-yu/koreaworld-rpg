# 읍면 주변 장소 검색 / Nearby rural facilities

Before `0d14b64458556fbce656c43489355fe16696080e`

After `91b277f58e8d9889034b348eae706d74a0fd5e68`

데스크톱 1366x768, 터치 360x740에서 고성, 양구, 양양에서 검색어와 위치를 각각 고정했습니다. 일반 검색에서 공식 시설 이름을 볼 수 있습니다.

The same queries run at the same player position in Chrome at 1366x768 desktop and 360x740 touch. Explicit nearby queries now show local facilities directly in ordinary map search. The queries use Korean and English text in a Korean interface.

실제 검색 모달, 지역 검색 모듈과 자료를 사용하는 독립 비교입니다. 지도 및 일반 검색 목록은 테스트용이며 실제 단말기 화면은 아닙니다.

The isolated npm run ui:visual comparison uses the production search modal, regional modules and data pages with map and ordinary search fixtures. The measurements come from browser emulation.

### 고성군립간성도서관 / Ganseong Library

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![library pc before](library/pc-before.png) | ![library pc after](library/pc-after.png) | ![library pc diff](library/pc-diff.png) |
| mobile | ![library mobile before](library/mobile-before.png) | ![library mobile after](library/mobile-after.png) | ![library mobile diff](library/mobile-diff.png) |

### 양구백자박물관 / Yanggu Porcelain Museum

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![museum pc before](museum/pc-before.png) | ![museum pc after](museum/pc-after.png) | ![museum pc diff](museum/pc-diff.png) |
| mobile | ![museum mobile before](museum/mobile-before.png) | ![museum mobile after](museum/mobile-after.png) | ![museum mobile diff](museum/mobile-diff.png) |

### 양양 관광안내소 / Yangyang visitor information

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![tour pc before](tour/pc-before.png) | ![tour pc after](tour/pc-after.png) | ![tour pc diff](tour/pc-diff.png) |
| mobile | ![tour mobile before](tour/mobile-before.png) | ![tour mobile after](tour/mobile-after.png) | ![tour mobile diff](tour/mobile-diff.png) |
