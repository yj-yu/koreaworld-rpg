# 첫 화면에서 어떤 게임인지 알리기 / Say what the game is on the start screen

처음 온 사람이 지도와 단추만 보고 무슨 게임인지 알기 어려웠다. 휴대폰에서는 준비가 끝나면 소개 문구도 사라졌다. 제목 아래에 게임이 무엇인지 한 줄, 할 수 있는 일 한 줄을 넣었다. PC에서는 두 줄이 늘 보이고, 휴대폰에서는 준비가 끝나면 첫 줄만 남겨 시민 고르기와 시작 단추가 스크롤 없이 함께 보이게 했다(영어 375 x 667은 전처럼 스크롤이 필요하다). 바탕에는 브라우저판에서 찍은 잠실 비행 장면을 어둡게 깔았다. 대동여지도 문구와 앞으로의 계획은 PC에서 그 아래 작게 남는다. 시민 고르기, 단추, 지도, 시작 위치 고르기는 그대로다.

First-time visitors saw a map and a button without learning what the game was. On phones the introduction also disappeared once the game was ready. Two lines under the title now say what it is and what you can do. Desktop always shows both. Phones keep only the first once the game is ready, so the citizen picker and the start button stay visible together without scrolling (375 x 667 in English still needs a scroll, as before). A dimmed flight over Jamsil, captured in the browser version, sits behind them. On desktop the Daedongyeojido line and the future plan remain below in smaller type. The citizen picker, buttons, map and starting point work as before.

변경 전 / Before: `origin/main` 15cee3e50. 변경 후 / After: 이 변경 / this change. Chromium, `npm run ui:visual -- --scenario design-principle/first-look.mjs`. 모바일은 터치 에뮬레이션 / Mobile uses touch emulation.

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 1280 x 720, 한국어 | ![PC before](start-ko/pc-before.png) | ![PC after](start-ko/pc-after.png) | ![PC diff](start-ko/pc-diff.png) |
| PC 1280 x 720, English | ![PC before](start-en/pc-before.png) | ![PC after](start-en/pc-after.png) | ![PC diff](start-en/pc-diff.png) |
| 390 x 844, 한국어 | ![Touch before](start-ko/mobile-before.png) | ![Touch after](start-ko/mobile-after.png) | ![Touch diff](start-ko/mobile-diff.png) |
| 390 x 844, English | ![Touch before](start-en/mobile-before.png) | ![Touch after](start-en/mobile-after.png) | ![Touch diff](start-en/mobile-diff.png) |
