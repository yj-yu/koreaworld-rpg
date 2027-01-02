# 물수제비 한 번의 궤적 / One throw at the water

Before `567cc57d7cce8a361602ab06898da8ba6c9a5379`

After `503db27ff0247409cf341ab664c3ec7230b941aa`

- [한국어 / 손을 떠날 때](ko/throw-arc) / [첫 물결](ko/throw-land)
- [English / At release](en/throw-arc) / [First ripple](en/throw-land)

PC 1280 x 720, Shift+K. Mobile 390 x 844, touch. Chromium WebGL, pixel ratio 1. Each directory pairs before, after and pixel difference images from `npm run ui:visual`.

**한국어**

주변 활동이 다섯 개인 물가에서 600ms 동안 힘을 모으고 놓은 뒤 100ms 만에 다시 누른다. 놓고 250ms, 710ms 뒤에 각각 같은 시점에서 촬영했다. 기존에는 추가 입력이 새 돌을 꺼내 첫 시도의 점수만 남았다. 이제 첫 돌이 손에서 날아가 수면을 만난다. 710ms 시점에 실제 물결 인스턴스는 0개에서 1개로 바뀌고 두 경우 모두 점수는 한 번만 기록됐다. 첫 물결부터 다시 던질 수 있다.

세로 화면에서는 목록의 아래쪽이 601px에서 239px로 올라갔다. 던지기와 결과를 보는 동안에는 선택한 활동만 보인다. 접었다가 다시 열면 다른 활동도 곧바로 고를 수 있다. PC 목록은 유지한다.

**English**

With five nearby activities, charge for 600 ms, release and press again 100 ms later. Each pair uses the same view at 250 or 710 ms after release. The extra press used to start another windup while keeping the original score. The same pebble now reaches the water. At 710 ms, the count of live ripple instances changed from zero to one. Both versions recorded one throw. The first contact enables the next throw.

On the phone, the bottom of the open list moves from 601 px to 239 px during the throw and its result. Close and reopen to browse the other games immediately. The desktop list stays open.

**검사 조건 / Scope**

게임의 인물 모델과 물수제비 판정, 손동작, 활동 메뉴를 사용했다. 물가는 고정한 시험용 수면이며 실제 해변의 지형과 조명을 비교하지 않는다.

The game supplies the avatar, hand motion, scoring and activity tray. A flat test shore, fixed seed and 10 ms animation steps isolate the interaction. This comparison does not measure a real beach or device frame rate.
