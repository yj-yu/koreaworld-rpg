# 비행 중 두 손가락 가속 / Two fingers on flight boost

[한국어](#한국어) | [English](#english)

| | Before | After | Diff |
| --- | --- | --- | --- |
| PC 1280x720 | ![Before PC](pc-before.png) | ![After PC](pc-after.png) | ![PC diff](pc-diff.png) |
| Mobile 390x844 | ![Before mobile](mobile-before.png) | ![After mobile](mobile-after.png) | ![Mobile diff](mobile-diff.png) |

| Before | After |
| --- | --- |
| `9f9f3c45f845c7aea137f2a7606cbe8fde446f75` | `af78daba6366ea6b7ad84bc00f7d456f77ab44d3` |

## 한국어

Chromium과 Vite로 두 빌드를 실행하고 `npm run ui:visual`로 `#mb-actions`를 비교했다. 두 화면에서 한국어, 오프라인, 터치, 저사양 모드로 비행을 시작했다. 기본 감도, 세로 반전 끔, 수평과 수직 회전 0으로 맞췄다. 가속을 누른 표시와 버튼 배치가 유지됐다. 두 화면 모두 바뀐 픽셀은 0%다.

가속 버튼에 두 접점을 가로 42px, 세로 25px 간격으로 누른 뒤 첫 접점만 오른쪽 아래로 2px씩 움직였다. 전에는 카메라가 수평 0.184rad, 수직 -0.0874rad 돌았다. 수정 뒤 수평 -0.0092rad, 수직 0.0076rad 돌았다. 둘째 입력을 취소한 뒤 첫 접점으로 계속 가속했고 마지막 손을 떼자 가속이 끝났다.

입력 직전에 게임 진행을 멈추고 브라우저에서 합성한 포인터 이벤트를 실제 버튼에 보냈다. 배경 그리기는 생략했다. 시민, 위치, 날씨는 따로 맞추지 않았으며 촬영 범위 밖이다. 실기기에서의 손가락 추적은 추가로 확인할 수 있다. 재현은 `node tests/mobile-gestures.mjs`로 한다.

## English

Start both Vite builds in Chromium with Korean, offline, touch and low spec settings. Enter flight, set sensitivity to one, leave vertical inversion off and reset both camera angles. Compare `#mb-actions` with `npm run ui:visual`. The pressed state and layout stayed in place. Both views had 0% changed pixels.

Put two contacts on boost 42px apart horizontally and 25px vertically. Move the first two pixels right and two down. Yaw and pitch changed by 0.184 and -0.0874 radians before the fix, then -0.0092 and 0.0076 radians after it. Cancelling the second contact left boost active. Releasing the last contact released boost.

The comparison paused simulation before input and sent synthetic pointer events to the real button. It skipped background rendering. Citizen, location and weather were uncontrolled outside the captured controls. Physical touch hardware remains untested. Reproduce the input sequence with `node tests/mobile-gestures.mjs`.
