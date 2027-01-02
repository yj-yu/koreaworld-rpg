---
name: koop-game-input
description: Reproduce KO-OP missed taps, stuck movement and sudden camera turns with touch, keyboard or controller. Verify cancellation, handover and exactly one response per press.
---

# 조작과 카메라 / Input and camera

## 한국어

“가로 모드에서 버튼이 가려짐”이라는 제보가 오면 화면을 돌리기 전후를 비교한다. 가로 화면에서 버스 단추가 주먹 단추와 겹치면 `npm run ui:verify -- --vp sport --lang en`으로 667x375와 844x390에서 정류장을 확인한다. `public/ui/messages.js`의 글자 밖으로 좌우 7px, 위아래 9px 더 뻗는 터치 영역도 비교한다. 사람이 다가와 인사가 나타나면 단추 줄이 돌아간다. 인사가 있을 때와 없을 때 각각 탑승과 주먹을 한 번씩 누른다. 320x568 세로 화면에서는 왼쪽 여백이 5px로 줄어든다. `node tests/activity-phone.mjs`로 정류장 단추의 왼쪽 터치 영역도 화면 안에 있는지 본다.

휴대폰에서 손가락 하나를 뗄 때 카메라가 돌아가면 떼는 순서를 바꿔 본다. 모바일 비행 중 두 손가락으로 가속 버튼을 누르면 시점이 튄다. `public/mobile/mobile.js`의 이 동작은 `node tests/mobile-gestures.mjs`에서 먼저 재현한다. 버튼이 눌린 표시와 실제 이동, 회전, 액션 실행 횟수를 따로 본다.

가속 버튼을 누르고 손 떼도 계속 가속하면 `node tests/mobile-gestures.mjs`로 `ShiftLeft` 상태를 확인한다. 두 손가락 중 하나만 취소하면 가속이 유지되고 마지막 손가락을 떼면 끝나야 한다. `blur`나 `pagehide` 뒤에 늦게 도착한 탭이 액션을 실행하는지도 본다.

1. 비행 모드와 기본 감도로 시작한다. 같은 버튼의 두 접점을 가로 100px와 142px에 놓는다. 첫 접점만 102px로 움직이면 수평 회전량은 -0.0092rad다. +0.184rad가 나오면 다른 손가락 위치를 빼고 있다. 이동할 때마다 해당 `pointerId`의 좌표만 갱신한다.
2. 두 번째 손가락에 `pointercancel`과 `lostpointercapture`를 차례로 보낸다. 첫 손가락이 가속을 유지해야 한다. 반대 순서로 손을 떼고, 상승과 하강도 확인한다. 걷기 달리기는 한 번 눌러 켜는 방식이다. `public/mobile/drive.js`의 페달은 손가락을 바꿀 때 현재 압력에서 이어져야 한다.
3. 스틱을 누른 채 다른 손가락으로 액션 버튼을 누른다. 합성 클릭 직후 같은 입력에 브라우저 클릭이 와도 한 번만 실행한다. 새로 누르거나 키보드로 실행하면 즉시 반응해야 한다. 누른 뒤 탭을 바꾸거나 지도를 열고 돌아와 손을 떼면 실행 횟수는 0이다.
4. F 키와 터치 버튼을 번갈아 쓸 때 제기차기가 한 번 빠지면 `node tests/visit-jegi-input.mjs`로 주변 행동 갱신 사이의 공백을 확인한다. 패드만 문제가 있으면 `node tests/gamepad.mjs`와 `public/pad/pad.js`에서 스틱을 놓거나 패드를 뺀 뒤 눌린 키가 남는지 본다.
5. 수정 전후에 같은 입력 순서로 비교한다. 화면에 보이는 버튼은 PC와 터치에서 각각 실제로 누른다. 기록에는 기기, 모드, 접점별 좌표, 취소 순서와 최종 변화량을 남긴다. 다음에 다른 버튼에서 같은 증상이 나오면 그 버튼을 기존 재현 검사에 추가한다.

## English

When bus buttons overlap Punch in landscape, run `npm run ui:verify -- --vp sport --lang en` to check the stop at 667x375 and 844x390. Include the extra 7px on each side and 9px above and below the text in `public/ui/messages.js`. When a pedestrian approaches, Greet turns the column into a row. Tap Board and Punch once each with and without Greet. At 320x568 in portrait the left margin drops to 5px. Check the left edge of the bus tap target with `node tests/activity-phone.mjs`.

If the phone camera turns when you lift one finger, try both release orders. For a camera jump while two fingers hold boost, start by flying straight. Check `public/mobile/mobile.js` with `node tests/mobile-gestures.mjs`. Check the pressed appearance, motion, camera rotation and action count separately.

If boost stays on after release, check `ShiftLeft` in `node tests/mobile-gestures.mjs`. Cancelling one of two touches must keep boost active. Releasing the last one must stop it. A late tap after `blur` or `pagehide` must leave the action count unchanged.

1. Start in flight at default sensitivity. Place contacts on the same button at horizontal positions 100px and 142px. Moving just the first to 102px should change yaw by -0.0092rad. A result of +0.184rad means the drag used the other finger's position. Update only the coordinates for the moving `pointerId`.
2. Send `pointercancel` and then `lostpointercapture` for the second finger. The first must keep boosting. Reverse the release order and check ascent and descent. Running on foot is a toggle. In `public/mobile/drive.js`, handing a pedal to another finger should preserve its current pressure.
3. Hold the stick and tap an action with another finger. A browser click following a synthetic click for that touch must trigger the action once. A fresh tap or keyboard activation should still work immediately. Switch tabs or open the map during a press, then release it on return. Expect zero actions.
4. If alternating F and a tap misses a kick, use `node tests/visit-jegi-input.mjs` to check the gaps between nearby action scans. For controllers, use `node tests/gamepad.mjs` and `public/pad/pad.js` to check for keys still held after centring a stick or disconnecting.
5. Replay identical input before and after. Press the visible controls on desktop and touch screens. Record the device, mode, coordinates for each contact, cancellation order and final change. If another button develops the same symptom, add it to the existing reproduction.

[기법과 출처 / Methods and sources](../../../docs/GAME-SKILLS.md#sources)
