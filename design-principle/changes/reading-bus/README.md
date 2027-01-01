## 화면 비교 / Visual comparison

Before `3947a9480d56cf69789a9706d71f7b26e6e6f788`

After `98610999c50594e4a39c03712fd1e7829afdcdca`

순천시 그림책도서관을 찾은 뒤 연계 버스 필터를 켭니다. 해당 도서관으로 이어지는 환승 지점과 노선, 승차 위치를 확인합니다.

Ran `npm run ui:visual` in Chrome desktop 1280x720 and touch 320x640. The reading room catalog is the baseline for the new optional directory in both languages.

연계 버스가 있는 도서관만 표시하도록 전환하고 지도 버튼 옆의 버스 버튼을 누르면 노선별 승차 위치와 반대 방향을 확인할 수 있습니다. 320px 화면에서 목록을 스크롤해도 닫기 버튼이 가려지지 않도록 확인했습니다.

Use the linked bus filter to narrow the library list. Choose the bus button next to the map action to compare boarding stops and the return direction. The sticky title and Close button stay above disabled pagination controls on a 320px screen.

### 목록 / Entry

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![entry-ko/pc before](entry-ko/pc-before.png) | ![entry-ko/pc after](entry-ko/pc-after.png) | ![entry-ko/pc diff](entry-ko/pc-diff.png) |
| ko mobile | ![entry-ko/mobile before](entry-ko/mobile-before.png) | ![entry-ko/mobile after](entry-ko/mobile-after.png) | ![entry-ko/mobile diff](entry-ko/mobile-diff.png) |
| en pc | ![entry-en/pc before](entry-en/pc-before.png) | ![entry-en/pc after](entry-en/pc-after.png) | ![entry-en/pc diff](entry-en/pc-diff.png) |
| en mobile | ![entry-en/mobile before](entry-en/mobile-before.png) | ![entry-en/mobile after](entry-en/mobile-after.png) | ![entry-en/mobile diff](entry-en/mobile-diff.png) |

### 연계 버스 / Linked libraries

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![filtered-ko/pc before](filtered-ko/pc-before.png) | ![filtered-ko/pc after](filtered-ko/pc-after.png) | ![filtered-ko/pc diff](filtered-ko/pc-diff.png) |
| ko mobile | ![filtered-ko/mobile before](filtered-ko/mobile-before.png) | ![filtered-ko/mobile after](filtered-ko/mobile-after.png) | ![filtered-ko/mobile diff](filtered-ko/mobile-diff.png) |
| en pc | ![filtered-en/pc before](filtered-en/pc-before.png) | ![filtered-en/pc after](filtered-en/pc-after.png) | ![filtered-en/pc diff](filtered-en/pc-diff.png) |
| en mobile | ![filtered-en/mobile before](filtered-en/mobile-before.png) | ![filtered-en/mobile after](filtered-en/mobile-after.png) | ![filtered-en/mobile diff](filtered-en/mobile-diff.png) |

### 환승 지점 / Interchanges

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![options-ko/pc before](options-ko/pc-before.png) | ![options-ko/pc after](options-ko/pc-after.png) | ![options-ko/pc diff](options-ko/pc-diff.png) |
| ko mobile | ![options-ko/mobile before](options-ko/mobile-before.png) | ![options-ko/mobile after](options-ko/mobile-after.png) | ![options-ko/mobile diff](options-ko/mobile-diff.png) |
| en pc | ![options-en/pc before](options-en/pc-before.png) | ![options-en/pc after](options-en/pc-after.png) | ![options-en/pc diff](options-en/pc-diff.png) |
| en mobile | ![options-en/mobile before](options-en/mobile-before.png) | ![options-en/mobile after](options-en/mobile-after.png) | ![options-en/mobile diff](options-en/mobile-diff.png) |

### 노선 / Directions

| 기기 / Device | Before | After | Diff |
|---|---|---|---|
| ko pc | ![directions-ko/pc before](directions-ko/pc-before.png) | ![directions-ko/pc after](directions-ko/pc-after.png) | ![directions-ko/pc diff](directions-ko/pc-diff.png) |
| ko mobile | ![directions-ko/mobile before](directions-ko/mobile-before.png) | ![directions-ko/mobile after](directions-ko/mobile-after.png) | ![directions-ko/mobile diff](directions-ko/mobile-diff.png) |
| en pc | ![directions-en/pc before](directions-en/pc-before.png) | ![directions-en/pc after](directions-en/pc-after.png) | ![directions-en/pc diff](directions-en/pc-diff.png) |
| en mobile | ![directions-en/mobile before](directions-en/mobile-before.png) | ![directions-en/mobile after](directions-en/mobile-after.png) | ![directions-en/mobile diff](directions-en/mobile-diff.png) |
