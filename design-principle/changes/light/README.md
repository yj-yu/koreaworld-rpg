# 빛 작업실 / Light workshop

퀘스트의 놀이 목록에서 빛 작업실을 연다. 첫 실험에서는 거울을 돌려 빛을 표적에 보낸다. 각 전시실에는 실험대 세 곳과 자유롭게 조작할 수 있는 작업대가 있다. 관람 코스로 순서를 정하거나 야간 개장 이야기에서 네 팀의 장치를 조립해 마지막 상영을 연다. 가상의 과학관이며 광학 현상을 단순화했다.

Open Light workshop in the play section of the quest menu. Turn mirrors to steer the beam to its target. Each hall offers three benches and an open studio. Build a tour or help four crews prepare the premiere on opening night. The museum is fictional and uses simplified models of light.

## 비교 방법 / Reproduction

- Before `881c3f5875c9c79404c0d8019e8c5788b7f247bd`
- After `01a57126f738107bc87ffa7901e69cb216adb2b7`

두 체크아웃의 퀘스트 메뉴를 같은 조건에서 열었다. 기존 메뉴에 작업실이 없으므로 이전 화면은 진입 지점이다. 같은 이미지가 반복되면 한 번만 저장했다. 아래 표에서 각 장면의 원본을 확인할 수 있다. 세로 화면은 왼쪽부터, 나머지는 위에서 아래로 읽는다. 스크롤로 이어지는 내용은 첫 화면까지만 담았다.

Use the same quest fixture with both checkouts. Before shows the original launch menu because the workshop is new. Identical baseline pixels are stored once. Read portrait sheets left to right and other sheets top to bottom. Images show the viewport, including scrollable panels at their captured position. The fixture exercises the quest UI independently of the 3D world.

Run from the reviewed branch with dependencies and Chromium installed. Use an empty output directory. The capture script runs the repository visual review and joins the original pixels without scaling.

```sh
D=design-principle/changes/light
node tests/light.mjs
node "$D/play.mjs" "$AFTER"
node "$D/night.mjs" "$AFTER"
node "$D/visit.mjs" "$AFTER"
for device in mobile pc landscape
do
  for lang in ko en
  do
    for group in lobby,mirror,shadow color,camera,water sun,waves,motion night,record
    do
      LIGHT_VIEWS="$group" node "$D/capture.mjs" "$BEFORE" "$AFTER" "$OUT" "$device" "$lang"
    done
    LIGHT_ASSEMBLE_ONLY=1 node "$D/capture.mjs" "$BEFORE" "$AFTER" "$OUT" "$device" "$lang"
  done
done
```

## 화면 순서 / Frames

- mobile 390 x 844, pc 1280 x 720, landscape 844 x 390
- lobby / directory, home, ticket, notes
- mirror, shadow, color, camera, water, sun, waves, motion / hall, bench 0, bench 1, bench 2, studio
- night / programme, terrace, canal, screen, finale
- record / exposure, complete, return

## 이전 화면 대응표 / Baseline mapping

- pc-ko-before.png directory, color, sun, programme
- pc-ko-1-before.png home, shadow, camera0, water2, sun2, complete
- pc-ko-2-before.png ticket, notes, mirror, mirror0, mirror1, color0, color1, water1, water-studio, sun0, waves0, waves-studio, motion, motion0, motion1, terrace, canal, screen, finale, exposure
- pc-ko-3-before.png mirror2, mirror-studio, shadow0, shadow1, shadow2, shadow-studio, color2, color-studio, camera, camera1, camera2, camera-studio, water, water0, sun1, sun-studio, waves, waves1, waves2, motion2, motion-studio, return
- pc-en-before.png directory, color, sun, programme
- pc-en-1-before.png home, color2, water0, sun2, terrace
- pc-en-2-before.png ticket, notes, mirror-studio, shadow1, shadow2, color-studio, camera2, camera-studio, water, water1, water2, sun-studio, waves, waves0, waves1, waves2, motion1, motion2, motion-studio, screen, finale, exposure, complete
- pc-en-3-before.png mirror, mirror0, mirror1, mirror2, shadow, shadow0, shadow-studio, color0, color1, camera, camera0, camera1, water-studio, sun0, sun1, waves-studio, motion, motion0, canal, return
- mobile-ko-before.png directory, mirror0, color, camera-studio, sun, waves0, motion-studio, programme, canal
- mobile-ko-1-before.png home, ticket, notes, mirror, mirror1, mirror2, mirror-studio, shadow, shadow0, shadow1, shadow2, shadow-studio, color0, color1, color2, color-studio, camera, camera0, camera1, camera2, water, water0, water1, water2, water-studio, sun0, sun1, sun2, sun-studio, waves, waves1, waves2, waves-studio, motion, motion0, motion1, motion2, terrace, screen, finale, exposure, complete, return
- mobile-en-before.png directory, mirror0, color, sun, motion-studio, programme
- mobile-en-1-before.png home, ticket, notes, mirror, mirror1, mirror2, mirror-studio, shadow, shadow0, shadow1, shadow2, shadow-studio, color0, color1, color2, color-studio, camera, camera0, camera1, camera2, camera-studio, water, water0, water1, water2, water-studio, sun0, sun1, sun2, sun-studio, waves, waves0, waves1, waves2, waves-studio, motion, motion0, motion1, motion2, terrace, canal, screen, finale, exposure, complete, return
- landscape-ko-before.png directory, home, color, sun, programme, screen
- landscape-ko-1-before.png ticket, notes, mirror, mirror0, mirror1, mirror2, mirror-studio, shadow, shadow2, shadow-studio, color0, color1, color2, color-studio, camera, camera0, camera1, camera2, camera-studio, water, water0, water1, water2, water-studio, sun0, sun1, sun2, sun-studio, waves, waves0, waves1, waves2, waves-studio, motion, motion0, motion1, motion2, motion-studio, terrace, canal, finale, exposure, complete, return
- landscape-ko-2-before.png shadow0, shadow1
- landscape-en-before.png directory, ticket, color, sun, motion2, programme
- landscape-en-1-before.png home, notes, mirror, mirror2, mirror-studio, shadow, shadow0, shadow1, shadow2, shadow-studio, color0, color1, color2, color-studio, camera, camera0, camera1, camera2, camera-studio, water, water0, water1, water2, water-studio, sun0, sun1, sun2, sun-studio, waves, waves0, waves1, waves2, waves-studio, motion, motion0, motion1, motion-studio, terrace, canal, screen, finale, exposure, complete, return
- landscape-en-2-before.png mirror0, mirror1
