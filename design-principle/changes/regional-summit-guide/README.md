# 명산 등정 검색 / Summit search

Before `272d602d902514a0f06df258e78230b3124ab486`

After `855444d2f1cf5d2be70175053cf4c3b9d2ebeb7c`

데스크톱 1366x768, 터치 360x740에서 서울 중심 위치를 기준으로 세 가지 명산 검색어를 비교했습니다.

The same queries run at the same player position in Chrome at 1366x768 desktop and 360x740 touch. Explicit summit searches offer the climbing reference pins. The queries use Korean and English text in a Korean interface.

실제 검색 모달, 명산 검색 모듈과 자료를 사용하는 독립 비교입니다. 지도 및 일반 검색 목록은 테스트용이며 실제 단말기 화면은 아닙니다.

The isolated npm run ui:visual comparison uses the production search modal, summit module and peak list with map and ordinary search fixtures. The measurements come from browser emulation.

### 가야산 / Gayasan

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![gaya pc before](gaya/pc-before.png) | ![gaya pc after](gaya/pc-after.png) | ![gaya pc diff](gaya/pc-diff.png) |
| mobile | ![gaya mobile before](gaya/mobile-before.png) | ![gaya mobile after](gaya/mobile-after.png) | ![gaya mobile diff](gaya/mobile-diff.png) |

### 비로봉 / Birobong

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![biro pc before](biro/pc-before.png) | ![biro pc after](biro/pc-after.png) | ![biro pc diff](biro/pc-diff.png) |
| mobile | ![biro mobile before](biro/mobile-before.png) | ![biro mobile after](biro/mobile-after.png) | ![biro mobile diff](biro/mobile-diff.png) |

### 지리산 / Jirisan

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![jiri pc before](jiri/pc-before.png) | ![jiri pc after](jiri/pc-after.png) | ![jiri pc diff](jiri/pc-diff.png) |
| mobile | ![jiri mobile before](jiri/mobile-before.png) | ![jiri mobile after](jiri/mobile-after.png) | ![jiri mobile diff](jiri/mobile-diff.png) |
