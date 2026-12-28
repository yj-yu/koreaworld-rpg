# 지역 탐색의 영문 시설명 검색 / English regional facility names

Before `7096fe2687f0fe53932d2001485fa5b6d2731bbb`

After `f190e0ad08f2487974f0502706d96a0500db6add`

데스크톱 1366x768, 터치 360x740에서 같은 위치와 영문 검색어를 사용했습니다. 한국어 지역 탐색 화면에서 빈 목록이 실제 시설명과 시군을 담은 결과로 바뀝니다.

The same queries run at the same player position in Chrome at 1366x768 desktop and 360x740 touch. The Korean regional guide now shows named destinations and districts for English input that previously returned no rows.

실제 검색 모달, 지역 검색 모듈과 자료를 사용하는 독립 비교입니다. 지도 및 일반 검색 목록은 테스트용이며 실제 단말기 화면은 아닙니다.

The isolated npm run ui:visual comparison uses the production search modal, regional modules and data pages with map and ordinary search fixtures. The measurements come from browser emulation.

### 화천 아리공원 / Ari Park

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![park pc before](park/pc-before.png) | ![park pc after](park/pc-after.png) | ![park pc diff](park/pc-diff.png) |
| mobile | ![park mobile before](park/mobile-before.png) | ![park mobile after](park/mobile-after.png) | ![park mobile diff](park/mobile-diff.png) |

### 완주 고산자연휴양림 / Gosan Recreational Forest

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![forest pc before](forest/pc-before.png) | ![forest pc after](forest/pc-after.png) | ![forest pc diff](forest/pc-diff.png) |
| mobile | ![forest mobile before](forest/mobile-before.png) | ![forest mobile after](forest/mobile-after.png) | ![forest mobile diff](forest/mobile-diff.png) |

### 신안 임자 관광안내소 / Imja Tourist Information Center

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![tour pc before](tour/pc-before.png) | ![tour pc after](tour/pc-after.png) | ![tour pc diff](tour/pc-diff.png) |
| mobile | ![tour mobile before](tour/mobile-before.png) | ![tour mobile after](tour/mobile-after.png) | ![tour mobile diff](tour/mobile-diff.png) |
