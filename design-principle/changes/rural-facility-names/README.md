# 지역 탐색의 영문 시설명 검색 / English regional facility names

Before `ce5352cc49f3c0de5b3d472ee71bf7746bdd2c1c`

After `a46456fd7953ee1d35b96fb13d22b4e3c9ff140d`

데스크톱 1366x768, 터치 360x740에서 같은 위치와 영문 검색어를 사용했습니다. 한국어 지역 탐색 화면에서 빈 목록이 실제 시설명과 시군을 담은 결과로 바뀝니다.

The same queries run at the same player position in Chrome at 1366x768 desktop and 360x740 touch. The Korean regional guide now shows named destinations and districts for English input that previously returned no rows.

실제 검색 모달, 지역 검색 모듈과 자료를 사용하는 독립 비교입니다. 지도 및 일반 검색 목록은 테스트용이며 실제 단말기 화면은 아닙니다.

The isolated npm run ui:visual comparison uses the production search modal, regional modules and data pages with map and ordinary search fixtures. The measurements come from browser emulation.

### 강화 교동약국 / Gyodong Pharmacy

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![pharmacy pc before](pharmacy/pc-before.png) | ![pharmacy pc after](pharmacy/pc-after.png) | ![pharmacy pc diff](pharmacy/pc-diff.png) |
| mobile | ![pharmacy mobile before](pharmacy/mobile-before.png) | ![pharmacy mobile after](pharmacy/mobile-after.png) | ![pharmacy mobile diff](pharmacy/mobile-diff.png) |

### 태안 만리포주유소 / Mallipo Gas Station

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![fuel pc before](fuel/pc-before.png) | ![fuel pc after](fuel/pc-after.png) | ![fuel pc diff](fuel/pc-diff.png) |
| mobile | ![fuel mobile before](fuel/mobile-before.png) | ![fuel mobile after](fuel/mobile-after.png) | ![fuel mobile diff](fuel/mobile-diff.png) |

### 성주읍 농기계 임대소 / Seongju-eup Farm Machinery Rental

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![machinery pc before](machinery/pc-before.png) | ![machinery pc after](machinery/pc-after.png) | ![machinery pc diff](machinery/pc-diff.png) |
| mobile | ![machinery mobile before](machinery/mobile-before.png) | ![machinery mobile after](machinery/mobile-after.png) | ![machinery mobile diff](machinery/mobile-diff.png) |
