# 선릉역 버스 안내 · Seolleung bus actions

세로 보행 화면에서 승차 버튼이 오른쪽 조작 버튼을 가리지 않도록 다음 줄로 보낸다. 시점, 인사, 주먹을 함께 표시하고 장소 카드 높이를 102px로 고정해 #3779의 17×6px 겹침을 재현했다. 당시 로그에는 겹친 조작 버튼 이름이 없다.

The last bus action wraps clear of the right-hand controls in portrait. This isolated HUD fixture uses a 102px place card and the View, Greet and Punch buttons. It reproduces the reported dimensions. The original log did not identify the control.

Chrome · touch · 1× · 390×664 → 844×390 → 667×375 → 844×390 → 390×664 · `npm run ui:visual` · 8ee7d0d436 → 040f2382f8

| 언어 / Language | 전 / Before | 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 한국어 | ![한국어 수정 전](ko/mobile-before.png) | ![한국어 수정 후](ko/mobile-after.png) | ![한국어 차이](ko/mobile-diff.png) |
| English | ![English before](en/mobile-before.png) | ![English after](en/mobile-after.png) | ![English diff](en/mobile-diff.png) |
