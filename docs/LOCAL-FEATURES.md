# Regional features in the browser / 브라우저의 지역 기능

[English](#english) | [한국어](#한국어)

## English

A player starting in Busan should pay no simulation or drawing cost for a ride in Seoul. Keep tickets, world time and saved progress in the shared game. Bring the local scene to life only when the player approaches.

### Attach

- Start with the existing loader for [places](../public/places/places.js) or [rides](../public/rides/index.js). Keep the location, a radius and a lazy import at the entrance. Keep heavy tables and model construction inside the feature. Do independent work in parallel once the player is near.
- Use the shared update loop. When far away, a cheap distance check is enough. Choose the radius from sightlines, approach speed and loading time. A slightly wider exit boundary avoids loading twice as the player crosses back and forth.
- Allow one load per visit. After each await, check that the same visit still owns the result. Register effects and prompts once. Use the same clock and saved state on return.

### Detach

- Cancel fetches. If a module import or decode finishes late, discard the result and dispose of anything it created. A failed load can retry without sending a request every frame.
- Stop local ticks, sounds, timers and listeners. Clear prompts, passengers, guests, lights and collisions owned by the visit. Remove scene nodes and dispose of owned geometry, skeletons, materials and textures. Leave shared resources with their owner.
- Keep a teleport destination intact. A stale boarding or purchase must never take a player back or debit a second ticket. The browser may cache modules. Keep per-visit state out of module globals.

### Street activities

For a single site, choose an existing list such as [historic Seoul](../public/visit/places.js), [Gangwon and Gyeongsang](../public/visit/east/list.js), [shopping streets](../public/places/sites.js) or [tourist sites](../public/sites/index.js). Keep only locations, approach distances and literal import functions in it.

For a new group on the street layer, call [followNearby](../public/lib/nearby.js) once per scene. Both quality modes call `scene.userData.nearby.step` from the shared street update. Have `scan(position, below)` attach and retire entries and return whether any remain. Check a few times per second. A displacement over 40 m triggers an immediate check. When `below` is true, close street visits without opening activities at passing stations. Only active groups receive `step` and `near`. On removal, call the returned function and dispose of the remaining entries.

- Pass the visit signal to requests. Use [defer and pause](../public/visit/pause.js) for a one-off delay in a street visit. Store models and timer handles on the visit. A cached module can outlive many visits.
- Check the [visitor](../public/lib/visitor.js) and the activity’s own range before charging. Preserve paid tickets, orders, rentals and deposits as their rules require. Only release the seat, hand action, sound and camera still owned by that visit.
- Run `node tests/nearby.mjs`, `node tests/visit-lifecycle.mjs` and `node tests/ride-streaming.mjs`. Cover late responses, a change of character, leaving and returning through the same station, interrupted payments and normal return.

### Check in the browser

Start far away and inspect network requests and frame work. Approach, board or interact, leave during loading, return and leave again. Include a rapid reversal at the boundary. Verify one instance, one prompt and a safe exit. After repeated trips compare draw calls, live objects and GPU memory at the same camera and settings. Check phone and desktop settings. Record the change in the PR. Use the [performance budget](../CLAUDE.md#4-성능-예산) and the existing checks for the affected feature.

### Worked example with rides

The distances in the [park list](../public/rides/index.js) are horizontal metres from the park centre. They control playable rides. The city's static landmarks have their own streaming distance.

| Park | Attach below | Detach from |
| --- | ---: | ---: |
| Magic Island | 900 m | 1,035 m |
| Everland | 1,100 m | 1,265 m |
| Seoul Land and Gyeongju World | 620 m | 713 m |

[Seoul Land](../public/rides/regional/seoulland.js) and [Gyeongju World](../public/rides/regional/gyeongju.js) build one moving mesh each with the shared worker when available. They reuse nearby carriages and track. Board only once the local ground and the landmark agree. For the three machines with a motor and latch, the mixer starts within 64 m of the camera with sound on and releases at 70 m. The hours, motion and dimensions include estimates.

Run `node tests/ride-regions.mjs` for a late return from the worker, `node tests/park-ride-ground.mjs` for all seven rides on cached terrain and `node tests/regional-ride-sound.mjs` for audio cleanup. The [visit test](../tests/ride-streaming.mjs) also covers interrupted loads, travel and daily tickets.

## 한국어

부산에서 시작한 플레이어의 브라우저가 서울 놀이기구를 계산하고 그릴 필요는 없습니다. 이용권, 게임 시간과 저장된 진행 상황은 공통 게임에서 유지하고, 가까이 갈 때 해당 지역의 장면을 연결합니다.

### 연결

- [장소 관리자](../public/places/places.js)나 [놀이기구 관리자](../public/rides/index.js)처럼 기존 로더를 먼저 살핍니다. 진입부에는 위치, 반경, 지연 로딩 함수만 둡니다. 큰 표와 모델 생성은 지역 모듈 안에 두고, 가까이 온 뒤 서로 독립적인 작업을 병렬로 진행합니다.
- 공통 갱신 루프를 사용합니다. 멀리서는 가벼운 거리 판정만 합니다. 시야, 접근 속도, 로딩 시간에 맞춰 진입 반경을 정합니다. 이탈 경계를 조금 넓히면 경계를 오갈 때마다 다시 불러오는 일을 줄일 수 있습니다.
- 한 번 방문하는 동안 같은 요청을 겹쳐 보내지 않습니다. 비동기 작업이 끝날 때마다 아직 같은 방문인지 확인합니다. 효과와 안내는 한 번만 등록합니다. 다시 오면 게임 시간과 저장된 상태를 이어받습니다.

### 해제

- 진행 중인 요청을 취소합니다. 모듈이나 디코딩 결과가 늦게 오면 적용하지 않고 이미 만든 자원도 회수합니다. 실패하면 매 프레임 재요청하지 않으면서 다시 시도할 수 있어야 합니다.
- 해당 지역의 갱신, 소리, 타이머, 이벤트 구독을 멈춥니다. 이번 방문이 만든 안내, 탑승자, 방문객, 조명, 충돌을 정리합니다. 장면에서 모델을 빼고 직접 소유한 지오메트리, 골격, 재질과 텍스처를 해제합니다. 다른 기능과 공유하는 자원은 소유자에게 맡깁니다.
- 순간이동한 위치를 유지합니다. 이전 방문에서 시작한 탑승이나 결제가 뒤늦게 플레이어를 되돌리거나 이용료를 중복 차감하면 안 됩니다. 브라우저가 모듈을 캐시할 수 있으므로 방문 중에만 필요한 상태는 모듈 전역에 두지 않습니다.

### 거리에서 하는 활동

한 곳을 추가할 때는 [고궁과 골목](../public/visit/places.js), [강원과 경상 지역](../public/visit/east/list.js), [상권](../public/places/sites.js), [관광지](../public/sites/index.js) 등 기존 목록을 먼저 살펴봅니다. 목록에는 위치, 진입 거리와 경로를 코드에 직접 적은 불러오기 함수만 둡니다.

새 기능 묶음은 장면마다 한 번 [followNearby](../public/lib/nearby.js)에 등록합니다. 두 화질 설정 모두 거리 갱신부에서 `scene.userData.nearby.step`를 호출합니다. `scan(position, below)`에서 가까운 항목을 연결하고 멀어진 항목을 정리한 뒤 남은 항목이 있는지 반환합니다. 거리는 초당 몇 번만 확인하고 40m 넘게 움직이면 바로 다시 확인합니다. 지하철을 타서 `below`가 참이면 지상 활동을 닫습니다. 지나가는 역의 지상 시설은 열지 않습니다. 활성 항목이 있을 때만 `step`과 `near`를 실행합니다. 묶음을 제거할 때는 등록 시 받은 함수로 연결을 끊고 남은 항목을 해제합니다.

- 요청에 해당 방문의 취소 신호를 전달합니다. 잠깐 기다리는 동작에는 [defer와 pause](../public/visit/pause.js)를 쓸 수 있습니다. 모듈은 캐시에 남을 수 있으므로 모델과 타이머는 방문마다 따로 관리합니다.
- 결제 직전에는 [방문자](../public/lib/visitor.js)와 이용 거리를 확인합니다. 이용권, 주문, 대여품과 보증금은 기존 규칙대로 보존합니다. 좌석과 손동작, 소리와 카메라는 떠나는 방문이 아직 사용 중인 것만 해제합니다.
- `node tests/nearby.mjs`, `node tests/visit-lifecycle.mjs`, `node tests/ride-streaming.mjs`로 늦은 응답, 인물 교체, 같은 역으로 돌아오는 경우, 결제 중단과 정상 재방문을 검사합니다.

### 브라우저 검증

멀리서 시작해 네트워크 요청과 프레임당 연산을 확인합니다. 가까이 가서 탑승하거나 상호작용해 봅니다. 로딩 중 이탈, 재방문, 경계 왕복도 확인합니다. 모델이나 안내가 겹치지 않고 안전하게 떠날 수 있어야 합니다. 반복 방문 뒤 같은 카메라와 설정에서 그리기 호출, 남은 객체와 GPU 메모리를 비교합니다. 휴대폰과 데스크톱 설정에서 확인하고 PR에 결과를 남깁니다. [성능 예산](../CLAUDE.md#4-성능-예산)과 해당 기능의 기존 검사를 활용합니다.

### 놀이공원 적용 사례

[공원 목록](../public/rides/index.js)의 거리는 공원 중심에서 잰 수평 거리입니다. 아래 기준은 탑승 기능에 적용합니다. 멀리서 보이는 건물과 선로는 도시의 랜드마크 관리자가 따로 표시합니다.

| 공원 | 진입 거리 미만에서 연결 | 이탈 거리 이상에서 해제 |
| --- | ---: | ---: |
| 매직아일랜드 | 900m | 1,035m |
| 에버랜드 | 1,100m | 1,265m |
| 서울랜드와 경주월드 | 620m | 713m |

[서울랜드](../public/rides/regional/seoulland.js)와 [경주월드](../public/rides/regional/gyeongju.js)는 기존 기구와 선로를 활용합니다. 공용 워커를 쓸 수 있으면 새로 움직이는 부품을 워커에서 공원마다 메시 하나로 묶습니다. 지역 지면과 기구 높이가 맞아야 탑승할 수 있습니다. 모터와 안전바 효과음이 있는 세 기구는 소리를 켠 상태에서 카메라가 64m 안으로 들어오면 음향을 연결하고 70m에서 해제합니다. 운영 시간, 동작과 치수에는 추정값이 포함됩니다.

워커 응답이 늦은 경우는 `node tests/ride-regions.mjs`, 저장된 지형에서 일곱 기구의 좌석은 `node tests/park-ride-ground.mjs`, 음향 정리는 `node tests/regional-ride-sound.mjs`로 확인합니다. [방문 검사](../tests/ride-streaming.mjs)로 로딩 도중 이탈, 순간이동과 당일 이용권도 확인합니다.
