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

### Check in the browser

Start far away and inspect network requests and frame work. Approach, board or interact, leave during loading, return and leave again. Include a rapid reversal at the boundary. Verify one instance, one prompt and a safe exit. After repeated trips compare draw calls, live objects and GPU memory at the same camera and settings. Check phone and desktop settings. Record the change in the PR. Use the [performance budget](../CLAUDE.md#4-성능-예산) and the existing checks for the affected feature.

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

### 브라우저 검증

멀리서 시작해 네트워크 요청과 프레임당 연산을 확인합니다. 가까이 가서 탑승하거나 상호작용해 봅니다. 로딩 중 이탈, 재방문, 경계 왕복도 확인합니다. 모델이나 안내가 겹치지 않고 안전하게 떠날 수 있어야 합니다. 반복 방문 뒤 같은 카메라와 설정에서 그리기 호출, 남은 객체와 GPU 메모리를 비교합니다. 휴대폰과 데스크톱 설정에서 확인하고 PR에 결과를 남깁니다. [성능 예산](../CLAUDE.md#4-성능-예산)과 해당 기능의 기존 검사를 활용합니다.
