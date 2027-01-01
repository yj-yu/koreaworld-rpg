# 영어 시작 화면 / English start screen

PC와 터치 화면에서 같은 위치 선택 안내를 사용합니다. 모바일에서 GPS 버튼이 다음 줄로 밀리지 않게 위치와 권한 문구를 줄였습니다. 한국어와 GPS 동작은 그대로입니다.

The English start screen uses the same map instructions for touch and mouse input. Shorter labels keep GPS on the same line as the location. Korean text and GPS behavior are unchanged.

Before `c56049c2fdacd6845a014d73380ac353ce1a2887` → After `6ee6637e20b44d3bd584fd1ebfa13b8e978b50d6`

Chrome, en, #loading, 1 CSS px per pixel, fresh session, default location, no saved position. PC 1280 × 720, mobile 390 × 844, compact 360 × 800. Both mobile views use touch and low graphics.

권한 거절과 미지원 상태는 브라우저 위치 API를 모의해 확인했습니다. 실제 위치와 운영체제 권한 창은 사용하지 않았습니다.

The GPS button was pressed with a simulated permission denial or an unavailable geolocation API. No real location or OS permission dialog was used.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| pc 준비 / Ready | ![pc ready before](pc-before.png) | ![pc ready after](pc-after.png) | ![pc ready diff](pc-diff.png) |
| mobile 준비 / Ready | ![mobile ready before](mobile-before.png) | ![mobile ready after](mobile-after.png) | ![mobile ready diff](mobile-diff.png) |
| compact 준비 / Ready | ![compact ready before](compact-before.png) | ![compact ready after](compact-after.png) | ![compact ready diff](compact-diff.png) |
| pc 권한 거절 / Denied | ![pc denied before](denied/pc-before.png) | ![pc denied after](denied/pc-after.png) | ![pc denied diff](denied/pc-diff.png) |
| mobile 권한 거절 / Denied | ![mobile denied before](denied/mobile-before.png) | ![mobile denied after](denied/mobile-after.png) | ![mobile denied diff](denied/mobile-diff.png) |
| compact 권한 거절 / Denied | ![compact denied before](denied/compact-before.png) | ![compact denied after](denied/compact-after.png) | ![compact denied diff](denied/compact-diff.png) |
| pc 미지원 / Unavailable | ![pc unavailable before](unavailable/pc-before.png) | ![pc unavailable after](unavailable/pc-after.png) | ![pc unavailable diff](unavailable/pc-diff.png) |
| mobile 미지원 / Unavailable | ![mobile unavailable before](unavailable/mobile-before.png) | ![mobile unavailable after](unavailable/mobile-after.png) | ![mobile unavailable diff](unavailable/mobile-diff.png) |
| compact 미지원 / Unavailable | ![compact unavailable before](unavailable/compact-before.png) | ![compact unavailable after](unavailable/compact-after.png) | ![compact unavailable diff](unavailable/compact-diff.png) |
