# 팔달문 도장 수첩 / Paldalmun stamp book

[한국어](#한국어) | [English](#english)

| | Before | After | Diff |
| --- | --- | --- | --- |
| PC 1280x720 | ![Before PC](pc-before.png) | ![After PC](pc-after.png) | ![PC diff](pc-diff.png) |
| Mobile 390x844 | ![Before mobile](mobile-before.png) | ![After mobile](mobile-after.png) | ![Mobile diff](mobile-diff.png) |

| Before | After |
| --- | --- |
| `9f9f3c45f845c7aea137f2a7606cbe8fde446f75` | `622571a0359408ae4395d56063e74cd9e394cb6f` |

## 한국어

Chromium에서 한국어, 오프라인, 저사양 모드로 수원 팔달문에 갔다. Vite 개발 빌드 두 개에서 같은 도장대를 바라보고 PC는 F키, 휴대폰은 터치로 첫 도장을 찍었다. 손이 닿은 뒤 옆 1.45m에 환경미화원 대화 항목을 하나 배치했다. `npm run ui:visual`로 촬영한 대상은 `#use-action`이다. 다른 시민과 시간, 날씨는 고정하지 않았다. 배경 그리기를 생략했고 버튼은 실제 게임에서 동작했다.

도장대를 바라볼 때 표시되는 문구가 환경미화원과 대화하기에서 도장 수첩 보기로 바뀌었다. 차이는 PC 0.22%, 휴대폰 0.57%였다. 몸을 돌리면 다시 대화 안내가 뜬다. 첫 동작은 도장 하나와 다음 목적지 화성행궁을 남긴다. 재미는 37에서 시작해 게임 안에서 조금씩 줄어든다. 도장을 찍는 순간 두 화면 모두 15가 올랐고 저장값이 바로 일치했다. 수첩을 다시 열어도 지급 횟수는 하나다.

`node tests/journey-visit.mjs`와 `node tests/visit-tour-pins.mjs`로 재현한다. 이후 동해안 체험의 날짜와 선착장 판정을 수정했다. 팔달문 코드는 촬영한 버전과 같다.

## English

Use both Vite development builds in Chromium with Korean, offline and low spec settings at Paldalmun in Suwon. Face the stamp desk, then use F on PC or tap on mobile. After hand contact, add a controlled street cleaner conversation 1.45 m to the side. The `npm run ui:visual` comparison isolates `#use-action`. Other citizens, time and weather were uncontrolled. It skipped background rendering and exercised the live game control.

While facing the desk, the stamp book prompt replaces the nearby conversation. The difference is 0.22% on PC and 0.57% on mobile. Turning away restores the conversation. The first action leaves one stamp and routes to Hwaseong Haenggung. Fun starts at 37 and decays in play. It gained 15 on contact in both views and the saved value matched immediately. Reopening the book left the grant count at one.

Reproduce with `node tests/journey-visit.mjs` and `node tests/visit-tour-pins.mjs`. Later changes to calendar handling and the boat landing left the captured Paldalmun code unchanged.
