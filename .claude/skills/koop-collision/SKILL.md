---
name: koop-collision
description: Diagnose KO-OP walking, jumping, landing, shelter clearance, handholds, terrain and streamed collision bugs. 보행, 점프, 착지, 천장, 난간, 경사로와 다시 배치된 소품의 충돌을 점검합니다.
---

# KO-OP walking and contact / 보행과 충돌

[한국어](#한국어) | [English](#english)

## 한국어

먼저 평지에서 같은 물체의 옆면과 윗면을 따로 확인한다. 지붕이 있으면 아랫면도 확인한다. 통과가 성공해도 이동 경로를 모형과 대조한다. 예를 들어 `scripts/lib/park-props/furniture.mjs`의 비가림막에서는 앞쪽 통로를 따라 걷고, 뒤쪽 긴 의자에 걸어가면 멈추며, 뛰면 좌판 위에 올라서야 한다.

거리의 물체 위에 못 올라가면 `node tests/street-tops.mjs`로 고체 판정을 확인한다. `src/streamer.js`에서 옆면이 몸을 막는지, `public/carjack/street-tops.js`에서 착지한 발이 실제 윗면 높이에 머무는지 따로 본다. 벤치의 좌판과 등받이처럼 높이가 다른 곳도 짚는다.

1. 실제 배치가 끝난 뒤 물체 이름, 인스턴스 행렬, 발 좌표, 수직 속도, 지면 접촉 상태를 기록한다. 멈춘 채로 몇 프레임 더 본다. 처음에만 밀리면 주변 물체와 몸 반경이 겹치는지, 나중에 떨어지면 소품의 위치나 표시 상태가 바뀌었는지 본다.
2. `src/walking.js`에서 입력과 수직 이동을 따라간다. `src/streamer.js`에서 옆으로 미는 `push`, 바닥 후보, 머리 위의 `roadCeilAt`을 따로 살핀다. 기존 경기장, 실내, 도로, 터널, 경사로 진입 경로를 보존한다.
3. 소품은 `public/app-ext/rooftops.js`의 배치와 `public/data/rooftop-props-meta.json`의 충돌 범위를 비교한다. 넓은 사각형은 주변 후보를 찾는 데 쓴다. 최종 판정은 물체의 실제 회전, 가로와 세로 배율, 높이를 반영한다. 등받이와 좌판, 기둥과 지붕, 서로 떨어진 돌을 구분한다.
4. 옆으로 접근해 멈추기, 앞으로 걸으며 점프하기, 위에서 빠르게 내려오기, 가장자리로 걸어 나가기를 검사한다. `Shift`를 누른 채 뛰어넘는 동작도 따로 본다. 고정된 한 프레임 외에 10, 20, 60fps 중 문제에 맞는 간격을 비교한다.
5. 한 번 치우거나 접고 같은 위치를 다시 검사한다. 예를 들어 겨울 덮개가 있는 그늘막에서는 장식 위에 서고, 치운 뒤에는 원래 그늘막 높이가 남아야 한다. 통로는 열리고 각 기둥은 막혀야 한다. 거리 소품에서 건물 옥상 보상을 받으면 안 된다.

출렁다리 난간에서 미끄러지면 `node tests/skywalks-build.mjs`로 여주 남한강과 대둔산의 난간에 수직으로 광선을 쏜다. `public/skywalks/deck.js`의 두 기둥 사이에서 윗면의 양쪽 가장자리에서 각각 7 mm 안쪽을 짚어 발 높이와 비교한다. `public/skywalks/solids.js`는 흔들리는 두 끝점 사이를 보간한다. 이음새에서 한 구간만 발을 옮겨야 한다. 계단은 `public/skywalks/works.js`의 1.07 m 난간을 따로 확인한다. 모든 다리 양쪽을 걸을 때만 `node tests/skywalks-build.mjs --rails`를 쓴다.

발판 아래에 보이지 않는 벽이 있으면 `node tests/places.mjs`로 높이를 확인한다. `public/places/places.js`의 `K.solid`는 아랫면 `bottom`을 충돌에 쓰는 `low`로 옮긴다. 둘 다 월드 좌표다. 아랫면 3.5m, 윗면 4.2m인 발판 아래를 걸어서 통과하고 옆면에 닿아 멈추며, 위에서 내려오면 4.2m에 선다. 치운 뒤에는 같은 자리의 두 판정이 모두 사라진다.

경암동 철길 옆 벤치는 걸어서 다가가면 멈추고 점프하면 좌판에 내려서야 한다. `public/visit/west/gyeongam/build.js`에서 철길과 탁자의 회전, 옆으로 떨어진 거리, 윗면 높이를 그릴 때와 같은 좌표계로 계산한다. `node tests/visit-west-gyeongam.mjs`로 양쪽 레일을 가로지른 뒤 달고나를 만들 자리가 의자와 겹치지 않는지 확인한다.

그네 아래가 막히면 `public/visit/west/kit/stage.js`의 `stage.wall`에 가로대 아랫면 `low`가 있는지 본다. `node tests/visit-west-gwanghallu.mjs`로 아래 통과, 위 착지, 양옆 낙하를 나눠 확인한다. 장면을 나간 뒤에도 벽이 남으면 `public/visit/market-table.js`의 `solids`가 등록할 때의 충돌 관리자에서 한 번만 제거하는지 `node tests/visit-west-actions.mjs`로 확인한다.

난간 위로 못 올라가면 `node tests/walking-bike-rail.mjs`에서 점프와 착지를 나눠 본다. 바닥에 있는 긴 대각선 난간 한가운데서 `footingAt`이 윗면을 반환하는지 확인한다. 유리 난간이 발을 받치지 못할 때도 부딪히는 옆면과 발이 닿는 윗면을 따로 잰다. 그 옆 빈 공간까지 발판이 되지 않도록 회전한 물체의 바깥 모서리도 찍는다.

난간을 뚫고 지나가면 손으로 짚어 오르는 동작과 일반 점프를 따로 본다. `node tests/walking-bike-rail.mjs`에서 폭 8cm인 비스듬한 경계로 달려가며 점프한다. 일반 점프의 초기 속도 7m/s와 중력 20m/s²에서 발의 최고점은 1.225m다. 1.12m는 넘고 1.35m는 막혀야 한다. 떨어지는 중에는 땅에서 쓰는 26cm 턱 허용치를 더하지 않는다. 이동과 함께 검사해야 한 프레임에 반대편으로 넘어가는 오류를 잡을 수 있다.

자동차 지붕이나 보닛을 뚫고 떨어지면 `node tests/carjack-parked.mjs`로 주차된 차에 착지한다. `src/walking.js`에서 중력 적용 전 발 높이와 땅에 닿기 직전의 속도를 `public/carjack/carjack.js`까지 따라간다. 한 프레임 안에 지붕과 도로를 모두 지나는 경우에도 지붕에서 한 번만 착지해야 한다. `node tests/car-climb.mjs`로 옆에서 부딪힐 때 차 위로 끌려가지 않는지, 차가 180도 경계를 지날 때 발과 시점이 함께 도는지 확인한다.

서강대교 진입로 경사는 차가 달리는 면에서 잰다. `node tests/yeouido-slopes.mjs`가 쓰는 `public/structs/seogang-walk.js`에서 다리 위 차도와 아래 지하차도를 구분한다. 다리 아래 지면을 따라가면 겹쳐 보이는 두 도로 사이의 높이 차까지 오르막에 잡힌다. 양 끝의 접속부와 옆길도 살핀 뒤 `node tests/seogang-deck.mjs`로 버스가 지나는 높이와 보행로 연결을 확인한다.

지형 병합 충돌을 풀 때는 먼저 작업을 커밋한 브랜치에서 `node scripts/merge-main.mjs`를 쓴다. 이미 병합 중이면 남은 파일을 `git diff --name-only --diff-filter=U`로 확인한다. 색인은 공통 조상을 고정하고 `scripts/lib/json-merge.mjs`의 `mergeJsonText`에 두 버전을 순서만 바꿔 넣는다. 양쪽 모두 충돌이 없고 결과가 같은지, 바뀐 구역과 합계가 다 남았는지 본다. `public/chunks/bake.json`에서 높이만 바꾼 작업은 원래 행이 한 번만 나올 때만 옮긴다. 바꾼 높이를 되돌리면 메인의 나머지 행과 순서까지 같아야 한다. 구역 파일은 끝의 이름을 뺀 행과 대조한다. `node tests/baked-ground.mjs`로 뜨거나 묻힌 소품을 찾는다.

여의도에서 재현하려면 로컬 게임 주소 끝에 `?lat=37.526013&lon=126.922064&touch=0&server=off`를 붙인다. 소품이 다 나타나면 긴 의자와 평행하게 걸어 보고, 의자로 돌아서서 앞으로 걸으며 점프한다. 좌판은 모형 원점에서 약 46cm 높이다. 천장을 확인할 때는 빈 통로에 서서 의자를 등지거나 통로를 바라본다. 의자를 보면 제자리 점프도 올라서기로 이어질 수 있다. 점프 전후의 수평 위치, 정점의 머리 높이와 지붕 아랫면을 함께 비교한다. 속도가 0으로 바뀐 프레임에도 머리가 올라갔는지 확인한다.

동굴에서는 `public/caves/room.js`의 조작이 `public/caves/walk.js`로 이어진다. `node tests/caves-build.mjs`로 난간의 위치를 확인한다. 환선굴에서 양쪽 난간으로 점프한 뒤 안쪽으로 0.1초만 눌렀다 놓고, 다음에는 길게 눌러 내려온다. 굽은 계단에서는 `public/caves/trail.js`가 그린 두 기둥 사이의 직선과 발의 세 좌표를 비교한다. 천곡동굴 입구처럼 천장이 낮으면 `public/caves/rock.js`에서 난간 바로 위의 머리 공간까지 확인한다.

담장을 짚을 수 없다면 `node tests/street-tops.mjs`에서 캐릭터를 멈추고 담장 불러오기, 같은 개수로 교체, 울타리 설치와 해제, 구역 이탈을 비교한다. `public/carjack/street-tops.js`가 쓰는 주변 구역 배열은 재사용된다. 배열 길이가 같아도 안쪽 목록은 달라질 수 있다. 물체 48개부터는 구역 경계 밖에서 두세 걸음 다가갈 때도 확인한다.

보도에서 발이 뜨거나 `lost paving before`가 나오면 `node tests/bexco-exhibition-center-2.mjs`로 벡스코 제2전시장 계단을 왕복한다. `tests/helpers/civic-landmark.mjs`가 출력한 좌표는 구간 끝점이다. `discontinuity approaching`이면 접지와 한 프레임의 높이 차를, `obstructed route to`이면 마지막 수평 오차를 본다. 실패한 프레임에서 실제 발 위치와 `platformAt`의 높이를 비교한다. `src/landmarks/palace-grounds.js`가 `underDeck`으로 표시한 받침은 보도보다 20 cm 미만 높으면 `src/walking.js`의 지붕 판정과 `src/streamer.js`의 발판 판정 양쪽에서 제외한다. 경사로는 `node tests/gwangju-science.mjs`, 전주 국민연금공단 입구는 `node tests/jeonju-nps.mjs`로 확인한다.

매표소에서 밀려나면 `src/arrival.js`의 `settleArrival` 전후에 도착 좌표와 발 높이를 잰다. `src/landmarks/palace-grounds.js`는 모형 좌표의 충돌 외곽을 회전한다. `plat`의 꼭짓점은 이미 월드 축에 맞춘 상대 좌표이므로 두 번 돌리지 않는다. 화암동굴처럼 마당이 높으면 `scripts/regional-landmarks/gangwon/r3-caves.json`의 원본과 `public/data/landmarks-meta.json`을 대조한다. 지형이 갱신된 뒤 입구, 인접 마당과 바깥 땅을 다시 확인한다.

도장대나 한복 걸이 위에 못 올라가면 `node tests/journey-visit.mjs`로 회전한 소품의 옆면과 윗면을 확인한다. `public/journey/visit/props.js`에서 모델의 회전과 윗면을 그대로 쓴다. 발자국과 출발선은 비워 둔다. 자기 자리나 손이 닿는지 다시 검사할 때는 도장대 하나의 도형만 `hits`의 네 번째 인자로 건너뛴다. 같은 위치에 다른 장애물을 겹치면 도장이 거절돼야 한다. 지형 보정과 충돌 목록 교체 뒤에 이전 발판이 남지 않아야 한다. `public/journey/visit/stones.js`에서 돌탑이 만료되거나 새로 쌓을 때도 같은 검사를 한다.

강릉단오제 천막은 `public/visit/east/danoje/index.js`에서 기둥과 지붕을 나눠 등록한다. `node tests/visit-east2.mjs`로 지붕 삼각형과 발 높이를 양쪽 경사에서 비교한다. 아래로 걸어 보고 겨울에 안내판만 남는지 확인한다.

월영교 선착장을 고칠 때는 `public/visit/east/moonbridge/index.js`에서 배의 진입 방향과 말뚝 위치를 맞춘다. `node tests/visit-east2.mjs`로 수면과 발판 높이, 하선 자리, 다음 배의 출항을 확인한다. 광안리 드론쇼 안내판은 `public/visit/east/drones/index.js`와 `node tests/visit-east.mjs`로 확인한다. 앞에 서면 시간표가 보여야 한다.

아래에서 해당하는 한 줄부터 실행한다. 모형을 바꿨다면 모형 표면을 수직으로 쏜 광선과 발 높이도 비교한다.

## English

Probe the side and top on level ground first. Test the underside separately on a roof. Compare a successful route with the model. In the shelter from `scripts/lib/park-props/furniture.mjs`, walk along the front aisle, turn towards the back bench and stop against it, then jump onto the seat.

If you cannot jump onto street furniture, use `node tests/street-tops.mjs`. Check side blocking in `src/streamer.js` and compare resting foot height in `public/carjack/street-tops.js` with the visible top. Check the bench seat and the taller back separately.

1. Let placement settle. Record the instance transform, feet, vertical speed and grounded state, then watch several idle frames. An immediate horizontal correction can be a neighbouring collider. A delayed fall can be a replacement instance or visibility change.
2. Trace input and vertical movement in `src/walking.js`. Separate lateral pushes, support selection and `roadCeilAt` in `src/streamer.js`. Preserve the stadium, interior, road, tunnel and bank routes.
3. Compare placement in `public/app-ext/rooftops.js` with `public/data/rooftop-props-meta.json`. Use broad bounds to select candidates. Resolve contact in the rotated, independently scaled model. Separate seat and back, posts and roof, stones and gaps.
4. Walk into a side, jump towards it, descend fast, stand still, then walk off. Test a running vault separately. Compare time steps relevant to the bug, including 10, 20 or 60 fps.
5. Remove or fold the item, then revisit. A decorated shade carries a walker at the decoration height. Removing it leaves only the shade. Pass through a shelter between its solid posts. Check that a prop grants no building roof reward.

For slipping on a suspension bridge rail, use `node tests/skywalks-build.mjs` to cast down onto the Yeoju and Daedun rails. Between the posts in `public/skywalks/deck.js`, compare the foot height with a point 7 mm inside each edge of the bar. `public/skywalks/solids.js` interpolates between the two moving ends. At a joint only one piece should carry the walker. Check the 1.07 m stair rail in `public/skywalks/works.js` separately. For a manual walk along both sides of every bridge use `node tests/skywalks-build.mjs --rails`.

For an invisible wall under a platform, run `node tests/places.mjs`. In `public/places/places.js`, `K.solid` passes the underside (`bottom`) to the collider as `low`. Both are world heights. A slab from 3.5 to 4.2 m allows walking underneath, blocks a side approach and supports a landing at 4.2 m. Remove the slab and check that the side and top are both gone.

On the Gyeongam rails, walk up to a bench and jump onto the seat. In `public/visit/west/gyeongam/build.js` use the same rotation, lateral offset and top height as the rendered track and tables. Run `node tests/visit-west-gyeongam.mjs` to cross both rails and check that the dalgona hand position clears the stools.

If a swing blocks the path below it, check the underside `low` on `stage.wall` in `public/visit/west/kit/stage.js`. Run `node tests/visit-west-gwanghallu.mjs` for clearance, a landing from above and a fall beside the beam. If a wall survives a scene change, use `node tests/visit-west-actions.mjs` to check that `solids` in `public/visit/market-table.js` removes its boxes once from the original collider.

When you cannot stand on a railing, separate the jump from the landing in `node tests/walking-bike-rail.mjs`. Probe `footingAt` at the middle of the long diagonal rail and check the height against its top. On a glass railing check side contact separately from support for the feet. Probe a corner outside the rotated solid to rule out an invisible platform.

If someone passes through a railing, separate the handhold from an ordinary jump. In `node tests/walking-bike-rail.mjs`, sprint at an angled barrier 8 cm thick. A launch at 7 m/s with 20 m/s² gravity peaks at 1.225 m. Clear 1.12 m and stop at 1.35 m. Descending feet have no 26 cm ground step allowance. Check horizontal travel too, since the runner may cross the whole barrier in one frame.

For a fall through a car roof or bonnet, land on a parked sedan in `node tests/carjack-parked.mjs`. Trace the initial foot height and the speed just before ground contact from `src/walking.js` into `public/carjack/carjack.js`. A frame that would pass through both the roof and the street must land once on the roof. Use `node tests/car-climb.mjs` to check that a side impact keeps the player out and that feet and camera follow a turn across 180 degrees.

Measure the Seogang Bridge approach grade on the driving surface. Follow `node tests/yeouido-slopes.mjs` into `public/structs/seogang-walk.js` and separate the raised road from the underpass. Sampling the ground below the deck can count the gap between the two roads as a climb. Inspect both ends and the side roads. Use `node tests/seogang-deck.mjs` for bus clearance and footpath connections.

For a terrain merge conflict, start with `node scripts/merge-main.mjs` on a clean feature branch with the work committed. During a merge, list remaining paths with `git diff --name-only --diff-filter=U`. For the indexes, keep the same common ancestor and pass the two versions to `mergeJsonText` in `scripts/lib/json-merge.mjs` in both orders. Check for zero conflicts, equal results, both sets of districts and the totals. For a height-only edit in `public/chunks/bake.json`, transfer the change only if the original row occurs once. Undoing those heights should recover main in the same order. Compare each affected tile against the rows without their trailing names. Use `node tests/baked-ground.mjs` to catch floating or buried props.

To reproduce in Yeouido, append `?lat=37.526013&lon=126.922064&touch=0&server=off` to the local game URL. After placement, walk parallel to the bench. Turn towards it and jump while walking forward. The seat is about 46 cm above the model origin. For a ceiling check, stand in the aisle and face along it or away from the seat. Facing the seat can trigger a climb even from rest. Compare the horizontal position before and after the jump as well as the peak head height and underside. Check for upward travel on the frame that ends at zero velocity.

In caves trace the controls in `public/caves/room.js` to `public/caves/walk.js`. Check the rail positions with `node tests/caves-build.mjs`. Inside Hwanseon Cave (Hwanseongul), jump onto each railing and check that both feet stay on top. Tap inward for 0.1 s and release, then hold inward to step down. On a bend compare all three foot coordinates with the straight line between posts drawn in `public/caves/trail.js`. Under low arches like the Cheongok entrance, check the headroom above the pipe itself in `public/caves/rock.js`.

For a missing wall grip, use `node tests/street-tops.mjs` to load a wall, replace it at equal count, add and remove pickets, then unload it with the walker still. The collider reuses its outer array in `public/carjack/street-tops.js`. Compare the lists inside it. At 48 boxes also approach from just beyond the tile bounds without leaving the cache radius.

If feet float over paving or a test says `lost paving before`, walk both ways on the stairs at BEXCO Exhibition Center 2 with `node tests/bexco-exhibition-center-2.mjs`. The coordinates from `tests/helpers/civic-landmark.mjs` mark the end of the segment. For `discontinuity approaching`, check ground contact and the rise in one frame. For `obstructed route to`, check the final horizontal miss. Compare the actual feet with `platformAt` on the failing frame. For a support tagged `underDeck` by `src/landmarks/palace-grounds.js` that rises less than 20 cm above the paving, check both exclusions in `src/walking.js` (roof) and `src/streamer.js` (footing). For the ramp try `node tests/gwangju-science.mjs`. For the NPS entrance in Jeonju try `node tests/jeonju-nps.mjs`.

If a visitor gets pushed away from a ticket booth, measure position and foot height before and after `settleArrival` in `src/arrival.js`. The collision outlines in model coordinates are rotated by `src/landmarks/palace-grounds.js`. Vertices in `plat` are already offsets along world axes. Apply the rotation only once. For raised yards like Hwaam compare the source in `scripts/regional-landmarks/gangwon/r3-caves.json` with `public/data/landmarks-meta.json`. Recheck the entrance, neighbouring yard and outside ground after terrain updates.

If a stamp desk or hanbok rack will not support the player, run `node tests/journey-visit.mjs` to check the side and top of a rotated stand. Match the yaw and top in `public/journey/visit/props.js`. Leave footprint marks and shooting lines clear. On placement and hand contact, pass just that stand's shapes as the fourth argument to `hits`. A second obstacle on the same spot must still prevent a stamp. Check that the old supports disappear on terrain correction and collider replacement. Repeat for expiry and restart in `public/journey/visit/stones.js`.

Register the posts and roof of each Dano tent separately in `public/visit/east/danoje/index.js`. Use `node tests/visit-east2.mjs` to compare foot height with the roof triangles on both slopes. Walk underneath and check that only the sign stays in winter.

At the Woryeonggyo landing, align the boat approach and mooring posts in `public/visit/east/moonbridge/index.js`. Check water and deck heights, the disembarkation point and the next departure with `node tests/visit-east2.mjs`. For the Gwangalli drone show board, check `public/visit/east/drones/index.js` and `node tests/visit-east.mjs`. The schedule must be available in front of the sign.

Start with the closest row. When changing geometry, compare the predicted height with vertical ray hits on the actual model.

## 검사 선택 / Choose checks

| Symptom / 증상 | Focused check / 검사 |
| --- | --- |
| Regional stands and stamp reach / 관광지 소품과 도장 찍기 | `node tests/journey-visit.mjs` and `node tests/visit-tour-pins.mjs` |
| Tunnelling, falling, stairs / 통과, 낙하, 계단 | `node tests/walking-bike-rail.mjs` |
| Cave rails, curves and clearance / 환선굴 등 동굴 난간, 굽이와 천장 | `node tests/caves-build.mjs` |
| Touch jump onto a rail / 터치로 난간 오르기 | `node tests/activity-phone.mjs` |
| Grip, seat, model height / 손잡이, 좌판, 모델 높이 | `node tests/street-tops.mjs` |
| Bench, planter and fountain contacts / 벤치, 화단과 분수 발판 | `node scripts/bench-street-tops.mjs` |
| Posts and roofs / 기둥과 지붕 | `node tests/bollards-docks-solid.mjs` |
| Han River plantings / 한강공원 식재 | `node tests/park-planting.mjs` |
| Hajung-dong abutment / 하중동 교대 | `node scripts/fit-hajung.mjs --check` |
| Park fixtures and aisles / 공원 시설과 통로 | `node tests/promote-local-assets.mjs` |
| Nearby roof queries / 근처 지붕 조회 | `node scripts/bench-street-decks.mjs` |
| Streamed and seasonal props / 재배치와 계절 | `node scripts/ci-tests.mjs only regress-push-props.mjs shade-trees.mjs` |
| Moved parcels / 옮긴 상자 | `node tests/loose-things.mjs` |
| Landmark slopes / 명소 경사로 | `node tests/landmark-slopes.mjs` |
| Raised platforms and entrances / 높은 발판과 출입구 | `node tests/landmark-raised-collision.mjs` |

[Routing, sources and updates / 선택, 출처와 갱신](../../../docs/GAME-SKILLS.md)
