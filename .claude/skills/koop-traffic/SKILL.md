---
name: koop-traffic
description: Reproduce KO-OP vehicle collisions, emergency dispatch loops and changes in traffic density. Use for a stuck responder, a taxi clipping through another car or a fleet that shrinks during a test. 기동대 버스 우회, 긴급차량 출동, 택시 충돌과 교통량 변화를 확인한다.
---

# 차량과 배차 / Traffic and dispatch

## 한국어

기동대 버스가 교차로에서 우회만 반복하면 `node tests/riot-bus.mjs --crossings`부터 실행한다. `public/traffic-ext/bypass.js`의 차로 복귀와 하차를 따로 센다. 두 번째 교차로까지 전진해 뒷부분이 우회 시작점을 지나고 차로에 맞춰 멈춘 버스는 한 번 복귀한다. 현장에서 60m 이상 떨어져 있는 동안 문은 닫혀 있어야 한다. 제자리에서 막힌 경우와 보행로가 막힌 경우에는 다시 길을 찾는다.

기동대 버스가 도착하지 않거나 대원이 안 내리면 `node tests/riot-bus.mjs`로 서울 도로의 호출, 도착, 하차와 복귀까지 확인한다. `public/traffic-ext/dispatch.js`의 남은 경로, 속도, 우회 시도와 복귀 횟수를 기록한다.

구급차가 길이 막혀 멈추거나 소방차나 견인차가 맞은편 차에 걸리면 `node tests/emergency-bypass.mjs`로 차체 사이의 간격도 확인한다.

“택시가 안 와요”처럼 승차 전 길 막힘을 제보받으면 `node tests/bullet-taxi.mjs`의 `pickup blocked`부터 확인한다. 호출 위치와 목적지, 차의 상태, 운행 대수를 기록한다. 승차 전에 막힌 구간은 승차 후 속도와 접촉 횟수에서 뺀다. 다음 호출을 시험하기 전에 이전 배차를 취소한다.

“택시가 겹쳐요”라는 제보처럼 택시를 타면 다른 차가 겹쳐 보이거나 앞차와 부딪혀 멈출 때는 `node tests/bullet-taxi.mjs`에서 같은 목적지와 차로를 먼저 찾는다. `public/traffic-ext/rush.js`의 앞차 예측과 실제 이동 뒤의 두 차체를 비교한다. `longest contact`에서 한 차와 연속으로 닿은 프레임, 짧게 여러 차와 닿은 프레임을 구분한다. 승차 전과 하차 뒤에는 일반 속도로 돌아가는지 확인한다.

검사할 때마다 도로의 차가 줄어들면 `node tests/traffic-device-scale.mjs`로 기기 성능에 따른 교통량 조절을 점검한다. `public/traffic-ext/regional.js`에서 화면을 흉내 낸 Node 시험도 자동 조절을 켤 수 있다. 기준 주행에서는 기본 차량 비율과 실제 운행 대수를 기록한다. 교통량 조절 자체를 검사할 때는 느린 프레임과 회복을 모두 재생한다.

재현할 때는 시작 위치, 차량 길이, 주변 차의 간격과 진행 방향, 신호, 시간 간격을 고정한다. 고정 교차로는 초당 20단계, 서울 택시는 초당 30단계다.

비동기 로딩과 우회 탐색에 쓸 수 있는 시간은 달라질 수 있다. 재시도 한 번으로 원인을 단정하지 않는다. 실제로 실패한 배치와 가까운 반례를 같은 검사에 남기고, 첫 명령이 달라지면 한영 제보를 `tests/game-skills.mjs`에서 함께 고친다.

## English

If a riot bus keeps taking detours at a crossing, start with `node tests/riot-bus.mjs --crossings`. In `public/traffic-ext/bypass.js`, count returns to the lane separately from arrivals. After advancing to a second crossing, a coach stopped in line with the lane can return once its rear has passed the start of the detour. Its doors stay shut while it is at least 60 m away. Check that a bus blocked at the start or without a clear walking route still replans.

If the riot bus never arrives or officers stay aboard, use `node tests/riot-bus.mjs` for the Seoul call, arrival, unloading and return. Record remaining distance, speed, detour attempts and returns in `public/traffic-ext/dispatch.js`.

If an ambulance gets stuck at a roadblock or a fire engine or tow truck meets oncoming traffic, check clearances with `node tests/emergency-bypass.mjs`.

If a taxi never arrives or gets stuck in traffic, look for `pickup blocked` in `node tests/bullet-taxi.mjs`. Record the pickup, destination, dispatch state and number of active cars. Exclude failed pickups from passenger speed and contact counts. Cancel the dispatch before trying another destination.

If a taxi clips through another car or overlaps other cars after pickup, start with the same destination and lane in `node tests/bullet-taxi.mjs`. Compare the predicted path in `public/traffic-ext/rush.js` with both vehicles after the step. Use `longest contact` to separate sustained contact with one car from brief contacts with several. Check ordinary driving on pickup and after release.

If traffic density drops during a test, run `node tests/traffic-device-scale.mjs`. A browser stub can activate adaptive traffic in `public/traffic-ext/regional.js` even in Node. Record the base fleet fraction and active car count for a reference drive. Replay slow frames and recovery when testing adaptation itself.

Hold starting pose, vehicle length, spacing, headings, signals and step size fixed. The crossing runs at 20 steps per second and the Seoul taxi at 30.

Loading order and time available for path search can still vary. A successful retry alone cannot identify the cause. Keep the failed arrangement and a nearby counterexample in the same check. If the first command changes, update both reports in `tests/game-skills.mjs`.
