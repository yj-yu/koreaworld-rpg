# 공원 놀이시설 검색 / Recorded play equipment in municipal parks

Before `5f87417e2be9f51c4d7b39aa55f9dc21f20470c1`

After `915391f8d4fc54b9012377f21ef261375c072ee7`

데스크톱 1366x768, 터치 360x740에서 강화군, 강진군, 청양군에서 세 검색어를 비교했습니다.

The same queries run at the same player position in Chrome at 1366x768 desktop and 360x740 touch. The queries ask for swings, playground slides and rocking play equipment listed by parks. The queries use Korean and English text in a Korean interface.

실제 검색 모달, 지역 검색 모듈과 자료를 사용하는 독립 비교입니다. 지도 및 일반 검색 목록은 테스트용이며 실제 단말기 화면은 아닙니다.

The isolated npm run ui:visual comparison uses the production search modal, regional search module and public data with map and ordinary search fixtures. The measurements come from browser emulation.

### 강화 길상공원 / Ganghwa

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![ganghwa pc before](ganghwa/pc-before.png) | ![ganghwa pc after](ganghwa/pc-after.png) | ![ganghwa pc diff](ganghwa/pc-diff.png) |
| mobile | ![ganghwa mobile before](ganghwa/mobile-before.png) | ![ganghwa mobile after](ganghwa/mobile-after.png) | ![ganghwa mobile diff](ganghwa/mobile-diff.png) |

### 강진 보은산공원 / Gangjin

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![gangjin pc before](gangjin/pc-before.png) | ![gangjin pc after](gangjin/pc-after.png) | ![gangjin pc diff](gangjin/pc-diff.png) |
| mobile | ![gangjin mobile before](gangjin/mobile-before.png) | ![gangjin mobile after](gangjin/mobile-after.png) | ![gangjin mobile diff](gangjin/mobile-diff.png) |

### 청양 정산 어린이공원 / Cheongyang

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc | ![cheongyang pc before](cheongyang/pc-before.png) | ![cheongyang pc after](cheongyang/pc-after.png) | ![cheongyang pc diff](cheongyang/pc-diff.png) |
| mobile | ![cheongyang mobile before](cheongyang/mobile-before.png) | ![cheongyang mobile after](cheongyang/mobile-after.png) | ![cheongyang mobile diff](cheongyang/mobile-diff.png) |
