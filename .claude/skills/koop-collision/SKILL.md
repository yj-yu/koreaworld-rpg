---
name: koop-collision
description: Diagnose KO-OP walking, jumping, landing, shelter clearance, handholds, terrain and streamed collision bugs. 보행, 점프, 착지, 천장, 난간, 경사로와 다시 배치된 소품의 충돌을 점검합니다.
---

# KO-OP walking and contact / 보행과 충돌

[한국어](#한국어) | [English](#english)

## 한국어

먼저 평지에서 같은 물체의 옆면과 윗면을 따로 확인한다. 지붕이 있으면 아랫면도 확인한다. 통과가 성공해도 이동 경로를 모형과 대조한다. 예를 들어 `scripts/lib/park-props/furniture.mjs`의 비가림막에서는 앞쪽 통로를 따라 걷고, 뒤쪽 긴 의자에 걸어가면 멈추며, 뛰면 좌판 위에 올라서야 한다.

1. 실제 배치가 끝난 뒤 물체 이름, 인스턴스 행렬, 발 좌표, 수직 속도, 지면 접촉 상태를 기록한다. 멈춘 채로 몇 프레임 더 본다. 처음에만 밀리면 주변 물체와 몸 반경이 겹치는지, 나중에 떨어지면 소품의 위치나 표시 상태가 바뀌었는지 본다.
2. `src/walking.js`에서 입력과 수직 이동을 따라간다. `src/streamer.js`에서 옆으로 미는 `push`, 바닥 후보, 머리 위의 `roadCeilAt`을 따로 살핀다. 기존 경기장, 실내, 도로, 터널, 경사로 진입 경로를 보존한다.
3. 소품은 `public/app-ext/rooftops.js`의 배치와 `public/data/rooftop-props-meta.json`의 충돌 범위를 비교한다. 넓은 사각형은 주변 후보를 찾는 데 쓴다. 최종 판정은 물체의 실제 회전, 가로와 세로 배율, 높이를 반영한다. 등받이와 좌판, 기둥과 지붕, 서로 떨어진 돌을 구분한다.
4. 옆으로 접근해 멈추기, 앞으로 걸으며 점프하기, 위에서 빠르게 내려오기, 가장자리로 걸어 나가기를 검사한다. `Shift`를 누른 채 뛰어넘는 동작도 따로 본다. 고정된 한 프레임 외에 10, 20, 60fps 중 문제에 맞는 간격을 비교한다.
5. 한 번 치우거나 접고 같은 위치를 다시 검사한다. 예를 들어 겨울 덮개가 있는 그늘막에서는 장식 위에 서고, 치운 뒤에는 원래 그늘막 높이가 남아야 한다. 통로는 열리고 각 기둥은 막혀야 한다. 거리 소품에서 건물 옥상 보상을 받으면 안 된다.

아래에서 해당하는 한 줄부터 실행한다. 모형을 바꿨다면 모형 표면을 수직으로 쏜 광선과 발 높이도 비교한다.

## English

Probe the side and top on level ground first. Test the underside separately on a roof. Compare a successful route with the model. In the shelter from `scripts/lib/park-props/furniture.mjs`, walk along the front aisle, turn towards the back bench and stop against it, then jump onto the seat.

1. Let placement settle. Record the instance transform, feet, vertical speed and grounded state, then watch several idle frames. An immediate horizontal correction can be a neighbouring collider. A delayed fall can be a replacement instance or visibility change.
2. Trace input and vertical movement in `src/walking.js`. Separate lateral pushes, support selection and `roadCeilAt` in `src/streamer.js`. Preserve the stadium, interior, road, tunnel and bank routes.
3. Compare placement in `public/app-ext/rooftops.js` with `public/data/rooftop-props-meta.json`. Use broad bounds to select candidates. Resolve contact in the rotated, independently scaled model. Separate seat and back, posts and roof, stones and gaps.
4. Walk into a side, jump towards it, descend fast, stand still, then walk off. Test a running vault separately. Compare time steps relevant to the bug, including 10, 20 or 60 fps.
5. Remove or fold the item, then revisit. A decorated shade carries a walker at the decoration height. Removing it leaves only the shade. Pass through a shelter between its solid posts. Check that a prop grants no building roof reward.

Start with the closest row. When changing geometry, compare the predicted height with vertical ray hits on the actual model.

| Symptom / 증상 | Focused check / 검사 |
| --- | --- |
| Tunnelling, falling, stairs / 통과, 낙하, 계단 | `node tests/walking-bike-rail.mjs` |
| Grip, seat, model height / 손잡이, 좌판, 모델 높이 | `node tests/street-tops.mjs` |
| Posts and roofs / 기둥과 지붕 | `node tests/bollards-docks-solid.mjs` |
| Park fixtures and aisles / 공원 시설과 통로 | `node tests/promote-local-assets.mjs` |
| Streamed and seasonal props / 재배치와 계절 | `node scripts/ci-tests.mjs only regress-push-props.mjs shade-trees.mjs` |
| Moved parcels / 옮긴 상자 | `node tests/loose-things.mjs` |
| Landmark slopes / 명소 경사로 | `node tests/landmark-slopes.mjs` |

[Routing, sources and updates / 선택, 출처와 갱신](../../../docs/GAME-SKILLS.md)
