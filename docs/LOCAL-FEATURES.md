# Regional features in the browser / 브라우저의 지역 기능

[English](#english) | [한국어](#한국어)

## English

A player starting in Busan should pay no simulation or drawing cost for a ride in Seoul. Keep tickets, world time and saved progress in the shared game. Bring the local scene to life only when the player approaches.

### Attach

- Start with the existing loader for [places](../public/places/places.js) or [rides](../public/rides/index.js). Keep the location, a radius and a lazy import at the entrance. Keep heavy tables and model construction inside the feature. Do independent work in parallel once the player is near.
- Use the shared update loop. When far away, a cheap distance check is enough. Choose the radius from sightlines, approach speed and loading time. A slightly wider exit boundary avoids loading twice as the player crosses back and forth.
- Allow one load per visit. After each await, check that the same visit still owns the result. Register effects and prompts once. Use the same clock and saved state on return.
- List what the player can do there in the help tab: add a row with the activity, the places and the season to [things to do](../public/ui/things-to-do.js), with English for both texts in `public/i18n/en.json`.

### Detach

- Cancel fetches. If a module import or decode finishes late, discard the result and dispose of anything it created. A failed load can retry without sending a request every frame.
- Stop local ticks, sounds, timers and listeners. Clear prompts, passengers, guests, lights and collisions owned by the visit. Remove scene nodes and dispose of owned geometry, skeletons, materials and textures. Leave shared resources with their owner.
- Keep a teleport destination intact. A stale boarding or purchase must never take a player back or debit a second ticket. The browser may cache modules. Keep per-visit state out of module globals.

### Street collision boxes

Keep the same boxes when a new street survey leaves a prop exactly where it was. If its footprint or height changes, replace the old boxes with the new ones. On departure, remove the registered objects from the same collider. [Garage goods](../public/props-ext/garages.js) also skip buffer uploads when the rows and paint still match.

Use `addExtra(boxes)` for local objects. The extra argument in [landmark loading](../src/landmarks/index.js) is reserved for the initial outlines. Their X and Z bounds stay fixed until removal. Ground fitting can still change the height. Use the original list on removal to release the reference.

When fitting an item again, keep the old boxes solid for everyone else. `ChunkCollider.hits(point, radius, undefined, boxes)` skips this set of extra boxes by identity for that query. [Shop furniture](../public/props-ext/shop-ac.js) shares its current set with each placement job and only replaces it when the next layout is ready.

### Regional rendering

- Keep the region's renderer out of the first download, including static imports of shared helpers. The [Gangnam entry](../public/app-ext/block-watch.js) provides the small shader probe used by cars throughout the country. Only the street clock near Gangnam Station requests the [building batches](../public/app-ext/block-draw.js). The sixteen matching blocks stand within about 430 m of the crossing and have 600 m detail ranges. The renderer starts within 1,200 m and leaves beyond 1,400 m or on entering the subway.
- Release only private buffers after uploading. Retain the dynamic soil heights while the batch is live, and leave the individual landmark geometry available for ray casts and drawing after a return. Cancel partially prepared pages on a graphics context reset. Check a cold start elsewhere and a trip away during loading with `node tests/block-watch.mjs`, then run `node tests/block-draw-work.mjs` and `node tests/block-draw.mjs`.

### Walks by Cheonggyecheon and Seongbukcheon

- The player and the crowd use the same channel samples and 25 m index. Check the active sidewalk tiles when they change. Outside the banks, release the crowd's height lookup. Keep the player's collision data. If the crowd runs alone, cancel unfinished requests on departure.
- The lanterns read the channel already in the scene. Load the module within 1,200 m of the festival centre and detach beyond 1,450 m. Use the festival dates and hours in the news calendar. Run `node tests/stream-walks.mjs` and `node tests/cheonggye-lanterns.mjs` after changing either path.

### Street activities

For a single site, choose an existing list such as [historic Seoul](../public/visit/places.js), [Gangwon and Gyeongsang](../public/visit/east/list.js), [shopping streets](../public/places/sites.js) or [tourist sites](../public/sites/index.js). Keep only locations, approach distances and literal import functions in it.

For a new group on the street layer, call [followNearby](../public/lib/nearby.js) once per scene. Both quality modes call `scene.userData.nearby.step` from the shared street update. Have `scan(position, below)` attach and retire entries and return whether any remain. Check a few times per second. A displacement over 40 m triggers an immediate check. When `below` is true, close street visits without opening activities at passing stations. Only active groups receive `step` and `near`. On removal, call the returned function and dispose of the remaining entries.

- Pass the visit signal to requests. Use [defer and pause](../public/visit/pause.js) for a one-off delay in a street visit. Store models and timer handles on the visit. A cached module can outlive many visits.
- Check the [visitor](../public/lib/visitor.js) and the activity’s own range before charging. Preserve paid tickets, orders, rentals and deposits as their rules require. Only release the seat, hand action, sound and camera still owned by that visit.
- Run `node tests/nearby.mjs`, `node tests/visit-lifecycle.mjs` and `node tests/ride-streaming.mjs`. Cover late responses, a change of character, leaving and returning through the same station, interrupted payments and normal return.

### Static scenery on a slope

[The west coast](../public/coast/index.js) registers one distance check per site or rail section on that same clock. The exit radius adds 125 m. Only the active locations request a model. A stationary scene needs no animation, passengers or input prompt.

- Sample the terrain under the entrances. Send heights to the [shared helper](../public/coast/assemble.js) and use its typed arrays directly for single meshes. The worker uses the page's version of Three.js. Do not send live game objects across threads.
- Ignore results from an old visit, collider or elevation. When fine terrain replaces the first tile, keep the current model until its replacement is ready. Remove both the walls and the walkable surfaces on exit. When the landmark manager owns a model, follow its near group and leave the model under its control.
- Check the ground at both ends of every stair and across the whole width of the road under an elevated structure. Compare the fast and detailed terrain, and repeat with just the shipped data. Run `node tests/coast-live.mjs` for the worker, delayed arrival, station transfer and return.
- Keep a person who arrives while a bridge loads on top of it. Check the exact destination of the current trip once, only inside the deck. A swimmer arriving later from the side, someone who has jumped or walked on, and a later terrain update must not cause another lift.
- On a [footbridge](../public/coast/sorae.js), align the ramp with the path and give the deck its actual thickness so the camera can pass underneath. Keep the pedestrian route when removing duplicate paint on the water. Check directions in both modes and with the built-in map alone.
- Count every group that can be visible together. Include the exit margin when moving in either direction. The Wolmi stage and the eastern track are 1,495 m apart. Their entry radii plus the exit margin total 1,470 m. The island sections share one [indexed mesh](../public/coast/line-view.js), rebuilt only when the active sections or their elevations change. Each section keeps its own walls. Cache only offsets in the displayed arrays. Use a fixed local origin for later joins and immediately retire any worker arrays that the mesh did not use.
- Reuse the active draw when a new site uses the same material. In [Wolmi](../public/coast/index.js) the port shares the eastern track draw. It loads within 575 m of the silo or 220 m of the lookout, with a 125 m exit margin for either view. The two circles overlap. Neither overlaps the western stage even on the way back. Check the cold view from both places, each order of arrival, and both ways of leaving the combined mesh.
- Check the combined scene against the [performance limits](../CLAUDE.md) before opening a PR. For the coast, keep both directions of travel within two new draws and 20,000 triangles. Run `node tests/coast-packets.mjs` as well as the field and worker tests.

### Han River activities

Register fixed scenery in [the park loader](../public/lib/park-range.js). Activities and scenery can start at different distances from the same centre. Include the furthest prop and its viewing range, then leave another 120 m on the way out. The courts, parking and street furniture share one data file across eleven riverside parks. Keep the bounds for all eleven sites in sync with that file. Run `node tests/park-range.mjs` after moving an object. It also checks returning during a download, subway travel and disposal.

Use [Han River sights](../public/sights/index.js) for waterfront activities. Match the shape of the activity. Four boat jetties have separate 320 m approach circles. Picnic areas use short bands around park edges, shops and delivery zones, with a 180 m margin. Both add 40 m on exit. Run `node scripts/han-picnic-banks.mjs` after editing those sources to regenerate the table. The original polygons decide where a mat can go. Run `node tests/sights-range.mjs` to check the full shoreline and `node tests/sights-room-life.mjs` to exercise two indoor visits.

At [Yeouido](../public/hanriver/han-water.js), check the park boundary and the cruise route before importing the park. Keep the ship controls available while the player is on board. Advance construction from the shared update loop. The 2 ms budget is checked between steps. The shared worker keeps the polygon data off the page and builds one 250 m square at a time, closest first. Show groups within 615 m, release their meshes and height references past 720 m, and discard any late result on departure. Test the game’s Three.js exports, winter foliage, the 77 groups and a return visit with `node tests/yeouido-grid.mjs`.

Read the metre survey as soon as it is available to a tree or rail, even if the next square is still waiting to draw. Wait for a missing surveyed cell before placing a tree. At Yeouido, keep fine branches out to 108 m on Low and 168 m otherwise. Switch back 24 m closer. An active shadow caster keeps its complete row. Trunks and leaves share positions and a single leaf texture serves the visit. Repack visible transforms from the first slot before limiting the upload to that prefix. Sparse updates need their own ranges.

At the Han waterline, [the boat update](../public/hanriver/han-water.js) checks the bank limits in kilometre columns before loading [the bank strip](../public/hanriver/banks.js). Each column leaves 300 m of approach beyond the 760 m strip. On departure keep a further 220 m of slack. Going below ground cancels the visit immediately. Abort the survey request, release the meshes and remove the camera callback. A turn can cull reeds outside the view. Keep all willow casters when shadows are enabled. Run `node tests/han-banks.mjs` to check the entire waterline and a return to Nodeul.

On phones, the last tile to leave a GPU page larger than 4 MiB schedules a check after the current render. A new reservation in the same batch keeps the page alive. Smaller empty pages remain available for 30 seconds. Test the return to Gangnam after a trip along the river. Reading a resting attribute's array wakes it and invalidates the memory reading.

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

A hidden browser tab can skip an entire ride because the timetable continues while rendering stops. Keep the end time of the trip the visitor boarded. On the next frame, release only that visitor's seat and camera if the trip has ended or the park has closed. A later trip must not inherit the seat. Run `node tests/ride-resume.mjs` for all four parks.

Run `node tests/ride-regions.mjs` for a late return from the worker, `node tests/park-ride-ground.mjs` for all seven rides on cached terrain and `node tests/regional-ride-sound.mjs` for audio cleanup. The [visit test](../tests/ride-streaming.mjs) also covers interrupted loads, travel and daily tickets.

## 한국어

부산에서 시작한 플레이어의 브라우저가 서울 놀이기구를 계산하고 그릴 필요는 없습니다. 이용권, 게임 시간과 저장된 진행 상황은 공통 게임에서 유지하고, 가까이 갈 때 해당 지역의 장면을 연결합니다.

### 연결

- [장소 관리자](../public/places/places.js)나 [놀이기구 관리자](../public/rides/index.js)처럼 기존 로더를 먼저 살핍니다. 진입부에는 위치, 반경, 지연 로딩 함수만 둡니다. 큰 표와 모델 생성은 지역 모듈 안에 두고, 가까이 온 뒤 서로 독립적인 작업을 병렬로 진행합니다.
- 공통 갱신 루프를 사용합니다. 멀리서는 가벼운 거리 판정만 합니다. 시야, 접근 속도, 로딩 시간에 맞춰 진입 반경을 정합니다. 이탈 경계를 조금 넓히면 경계를 오갈 때마다 다시 불러오는 일을 줄일 수 있습니다.
- 한 번 방문하는 동안 같은 요청을 겹쳐 보내지 않습니다. 비동기 작업이 끝날 때마다 아직 같은 방문인지 확인합니다. 효과와 안내는 한 번만 등록합니다. 다시 오면 게임 시간과 저장된 상태를 이어받습니다.
- 그곳에서 할 수 있는 일을 도움말에 올립니다. [할 수 있는 일 목록](../public/ui/things-to-do.js)에 놀이, 장소, 계절을 한 줄로 더하고 두 문구의 영어를 `public/i18n/en.json`에 넣습니다.

### 해제

- 진행 중인 요청을 취소합니다. 모듈이나 디코딩 결과가 늦게 오면 적용하지 않고 이미 만든 자원도 회수합니다. 실패하면 매 프레임 재요청하지 않으면서 다시 시도할 수 있어야 합니다.
- 해당 지역의 갱신, 소리, 타이머, 이벤트 구독을 멈춥니다. 이번 방문이 만든 안내, 탑승자, 방문객, 조명, 충돌을 정리합니다. 장면에서 모델을 빼고 직접 소유한 지오메트리, 골격, 재질과 텍스처를 해제합니다. 다른 기능과 공유하는 자원은 소유자에게 맡깁니다.
- 순간이동한 위치를 유지합니다. 이전 방문에서 시작한 탑승이나 결제가 뒤늦게 플레이어를 되돌리거나 이용료를 중복 차감하면 안 됩니다. 브라우저가 모듈을 캐시할 수 있으므로 방문 중에만 필요한 상태는 모듈 전역에 두지 않습니다.

### 거리 소품의 충돌 상자

거리 정보를 다시 읽어도 소품의 자리가 같으면 등록된 충돌 상자를 유지합니다. 바닥 윤곽이나 높이가 바뀌면 기존 상자를 교체합니다. 구역을 떠날 때는 등록한 충돌 관리 객체에서 같은 상자를 제거합니다. [정비소 소품](../public/props-ext/garages.js)은 배치와 색상까지 그대로면 그래픽 버퍼도 다시 올리지 않습니다.

지역 소품은 `addExtra(boxes)`로 등록합니다. [랜드마크 로딩 코드](../src/landmarks/index.js)의 두 번째 인수는 처음 불러온 건물 윤곽 전용입니다. 해제할 때까지 가로와 세로 경계는 고정되며 지면에 맞춰 높이는 바뀔 수 있습니다. 참조가 남지 않도록 등록한 목록을 그대로 넘겨 해제합니다.

소품을 다시 배치할 때도 다른 사람에게는 기존 상자가 그대로 있어야 합니다. `ChunkCollider.hits(point, radius, undefined, boxes)`는 이 조회에서만 집합에 포함된 추가 상자 자체를 제외합니다. [가게 앞 소품](../public/props-ext/shop-ac.js)은 배치 작업과 현재 상자 집합을 공유하고 다음 배치가 완성된 뒤에만 교체합니다.

### 지역별 렌더링

- 공용 도구를 가져올 때 특정 지역의 렌더러까지 시작 목록에 들어오지 않게 합니다. [강남 진입 모듈](../public/app-ext/block-watch.js)은 전국의 차량도 쓰는 작은 셰이더 확인 도구를 제공합니다. [건물 일괄 그리기 모듈](../public/app-ext/block-draw.js)은 거리 갱신 시 강남역에 접근한 경우에만 불러옵니다. 대상 16개 동은 사거리에서 약 430m 안에 있고 상세 모델 표시 거리는 600m입니다. 1,200m 안에서 준비를 시작하고 1,400m 밖으로 나가거나 지하철에 들어가면 해제합니다.
- 업로드 직후에는 그리기용 사본만 해제합니다. 나중에 측정하는 지면 높이는 구역을 떠날 때까지 유지하고 개별 건물의 원본은 광선 검사와 재방문에 쓸 수 있게 둡니다. 그래픽 장치 연결이 재설정되면 준비 중이던 자원도 해제합니다. 다른 도시에서 시작하고 로딩 중 이탈하는 검사는 `node tests/block-watch.mjs`로, 배열 소유권과 복귀는 `node tests/block-draw-work.mjs`와 `node tests/block-draw.mjs`로 확인합니다.

### 청계천과 성북천 산책로

- 플레이어와 행인은 하천 좌표와 25m 격자 색인을 공유합니다. 활성 보도 타일이 바뀔 때 범위를 확인합니다. 하천에서 멀어지면 행인의 높이 조회를 해제하고 플레이어의 충돌 자료는 유지합니다. 군중을 독립 실행하는 경우 떠날 때 진행 중인 요청을 취소합니다.
- 빛초롱은 장면에 있는 하천 좌표를 씁니다. 행사 중심에서 1,200m 안에 들어오면 모듈을 불러오고 1,450m 밖으로 나가면 해제합니다. 뉴스 달력의 행사 날짜와 시간을 따릅니다. 두 기능을 수정한 뒤에는 `node tests/stream-walks.mjs`와 `node tests/cheonggye-lanterns.mjs`를 실행합니다.

### 거리에서 하는 활동

한 곳을 추가할 때는 [고궁과 골목](../public/visit/places.js), [강원과 경상 지역](../public/visit/east/list.js), [상권](../public/places/sites.js), [관광지](../public/sites/index.js) 등 기존 목록을 먼저 살펴봅니다. 목록에는 위치, 진입 거리와 경로를 코드에 직접 적은 불러오기 함수만 둡니다.

새 기능 묶음은 장면마다 한 번 [followNearby](../public/lib/nearby.js)에 등록합니다. 두 화질 설정 모두 거리 갱신부에서 `scene.userData.nearby.step`를 호출합니다. `scan(position, below)`에서 가까운 항목을 연결하고 멀어진 항목을 정리한 뒤 남은 항목이 있는지 반환합니다. 거리는 초당 몇 번만 확인하고 40m 넘게 움직이면 바로 다시 확인합니다. 지하철을 타서 `below`가 참이면 지상 활동을 닫습니다. 지나가는 역의 지상 시설은 열지 않습니다. 활성 항목이 있을 때만 `step`과 `near`를 실행합니다. 묶음을 제거할 때는 등록 시 받은 함수로 연결을 끊고 남은 항목을 해제합니다.

- 요청에 해당 방문의 취소 신호를 전달합니다. 잠깐 기다리는 동작에는 [defer와 pause](../public/visit/pause.js)를 쓸 수 있습니다. 모듈은 캐시에 남을 수 있으므로 모델과 타이머는 방문마다 따로 관리합니다.
- 결제 직전에는 [방문자](../public/lib/visitor.js)와 이용 거리를 확인합니다. 이용권, 주문, 대여품과 보증금은 기존 규칙대로 보존합니다. 좌석과 손동작, 소리와 카메라는 떠나는 방문이 아직 사용 중인 것만 해제합니다.
- `node tests/nearby.mjs`, `node tests/visit-lifecycle.mjs`, `node tests/ride-streaming.mjs`로 늦은 응답, 인물 교체, 같은 역으로 돌아오는 경우, 결제 중단과 정상 재방문을 검사합니다.

### 경사가 있는 곳의 고정 시설

[서해안 시설](../public/coast/index.js)은 같은 거리 갱신 단계에서 장소나 선로 구간별로 거리를 확인합니다. 벗어날 때는 진입 반경보다 125m 더 멀어져야 해제합니다. 가까이 온 시설만 모델을 요청합니다. 정적인 시설에는 애니메이션, 승객, 입력 안내를 붙이지 않습니다.

- 출입구마다 지면 높이를 읽어 [공용 보조 워커](../public/coast/assemble.js)에 보냅니다. 워커는 화면과 같은 버전의 Three.js를 씁니다. 게임 객체를 넘기지 않고 개별 모델은 받아 온 배열을 그대로 씁니다.
- 방문, 충돌 관리자, 표고가 달라졌으면 이전 요청의 결과를 버립니다. 상세 지형이 도착하면 다음 모델이 준비될 때까지 기존 모델을 유지합니다. 떠날 때는 벽과 보행면을 모두 해제합니다. 명소 관리자가 이미 모델을 소유한다면 근거리 표시 여부를 따라가고 원본 모델은 그대로 둡니다.
- 계단 양 끝과 고가 구조물 아래 도로의 전체 폭을 검사합니다. 간이 지형과 상세 지형, 내장 자료만 있는 상태를 비교합니다. `node tests/coast-live.mjs`로 워커, 늦게 도착한 결과, 지하철 이동과 재방문을 검사합니다.
- 동시에 보일 수 있는 시설의 비용을 합산합니다. 양방향 모두 이탈 여유를 포함합니다. 월미도 학공연장과 동쪽 선로의 중심 거리는 1,495m이고 두 진입 반경에 이탈 여유를 더하면 1,470m입니다. 섬 안쪽 선로는 구간이나 높이가 바뀔 때만 [하나의 메시](../public/coast/line-view.js)로 모읍니다. 벽은 구간마다 따로 해제합니다. 현재 메시 배열에서 각 구간이 시작하는 위치만 기억합니다. 다시 합칠 때도 같은 지역 좌표 원점을 쓰고 메시에 쓰지 않는 워커 배열은 즉시 해제합니다.
- 재질이 같으면 주변 시설과 함께 그립니다. [월미도](../public/coast/index.js)에서는 사일로에서 575m 안이거나 전망대에서 220m 안일 때 사일로를 불러와 인천역 쪽 선로와 한 번에 그립니다. 두 범위 사이를 걸을 때는 같은 모델을 유지합니다. 두 곳 모두 이탈 여유 125m를 더해도 서쪽 학공연장과 동시에 켜지지 않습니다. 양쪽에서 처음 들어갈 때와 한쪽만 먼저 떠날 때를 모두 검사합니다.
- 다리로 바로 이동한 뒤 상판이 늦게 도착하면 이번 이동의 도착점과 발 위치가 같고 상판 안쪽일 때만 한 번 올려 줍니다. 옆에서 헤엄쳐 온 사람, 이미 걸음을 옮기거나 뛰어오른 사람, 이후 표고 교체에는 이 보정을 적용하지 않습니다.
- [보행교](../public/coast/sorae.js)는 진입로 방향에 맞춰 경사를 주고, 다리 밑으로 시야가 트이도록 상판 두께를 판정에 반영합니다. 물 위에 겹쳐 그린 포장을 걷어낼 때 보행 경로는 유지합니다. 보행과 차량 길찾기를 따로 확인하고 내장 지도만으로도 시험합니다.
- PR을 열기 전에 합친 장면의 [성능 한도](../CLAUDE.md)를 확인합니다. 서해안에서는 어느 방향에서 접근해도 추가 드로우 2회와 삼각형 2만 개 이내로 유지합니다. 장소별 검사와 워커 검사에 더해 `node tests/coast-packets.mjs`도 실행합니다.

### 강변 활동

고정 시설은 [공원 로더](../public/lib/park-range.js)에 등록합니다. 같은 중심을 쓰는 체험과 시설도 불러오는 거리는 다를 수 있습니다. 가장 먼 시설의 위치와 보이는 거리까지 포함하고, 떠날 때는 120m를 더 둡니다. 운동장, 주차장, 거리 가구는 한강공원 11곳이 파일 하나를 공유합니다. 배치를 바꾸면 각 공원의 경계도 확인하고 `node tests/park-range.mjs`를 실행하세요. 내려받는 중 재진입, 지하철 이동, 해제도 함께 검사합니다.

[한강 명소](../public/sights/index.js)에서는 활동 범위에 맞게 경계를 정합니다. 오리배는 선착장 네 곳에서 각각 320m 안으로 오면 준비합니다. 피크닉은 공원 경계, 매점과 배달 구역을 짧은 띠로 나눠 180m 여유를 둡니다. 둘 다 이탈 경계는 40m 더 넓습니다. 원본을 바꾸면 `node scripts/han-picnic-banks.mjs`로 표를 다시 만듭니다. 돗자리를 놓을 수 있는 곳은 기존 공원 경계로 판정합니다. `node tests/sights-range.mjs`로 강변 전체를, `node tests/sights-room-life.mjs`로 실내 두 곳을 검사합니다.

[여의도](../public/hanriver/han-water.js)는 공원과 유람선 항로 가까이에 왔을 때 모듈을 불러옵니다. 승선 중에는 배 조작을 유지합니다. 공통 갱신 루프에서 모형을 단계별로 만들고, 한 단계가 끝날 때마다 2ms가 지났는지 확인합니다. 공용 워커가 원본 도형을 읽고 가까운 곳부터 250m 구역을 하나씩 만듭니다. 615m 안에서 구역을 표시하고 720m를 벗어나면 모형과 높이 자료 참조를 해제합니다. 떠난 뒤 도착한 결과는 버립니다. `node tests/yeouido-grid.mjs`로 게임에 포함된 Three.js 구성, 겨울 나뭇잎, 77개 구역과 재방문을 검사합니다.

여의도 나무와 난간은 다음 구역의 포장면을 그리기 전에도 도착한 1 m 높이 자료를 읽습니다. 측정한 구역의 자료가 아직 없으면 나무를 심기 전에 기다립니다. 낮은 화질은 108 m, 그 외에는 168 m까지 잔가지를 표시합니다. 돌아올 때는 이보다 24 m 더 다가와야 합니다. 그림자를 드리울 때는 해당 묶음의 나무를 모두 유지합니다. 줄기와 잎은 위치를 공유하고 한 번 방문할 때 잎 무늬 한 장을 씁니다. 보이는 행을 첫 칸부터 채우면 그만큼만 GPU에 전송해도 됩니다. 중간에 빈칸이 있으면 변경 범위를 따로 추적합니다.

한강 호안은 [배 갱신 루프](../public/hanriver/han-water.js)에서 카메라가 강 가까이에 있는지 확인한 뒤 [호안 모듈](../public/hanriver/banks.js)을 불러옵니다. 동서로 1 km씩 나눠 물가의 남북 범위를 기록했습니다. 760 m 안쪽을 그리기 위해 300 m 앞에서 준비하고, 떠날 때는 220 m 여유를 둡니다. 지하철을 타면 바로 정리합니다. 지형 자료 요청을 취소하고 메시와 카메라 콜백을 해제합니다. 화면 밖의 갈대는 생략해도 그림자를 켠 경우 버드나무는 모두 유지합니다. `node tests/han-banks.mjs`로 강변 전체의 범위와 노들섬 재방문을 확인합니다.

휴대폰에서는 4 MiB를 넘는 그래픽 버퍼 페이지가 비면 현재 렌더링을 마친 뒤 회수합니다. 그사이에 다른 타일이 같은 페이지를 예약하면 유지합니다. 작은 빈 페이지는 재사용할 수 있도록 30초간 남겨 둡니다. 여러 한강공원을 거쳐 강남으로 돌아와서도 확인하세요. 메모리를 잴 때 이미 비워 둔 정점 배열을 읽으면 그 배열을 다시 불러옵니다.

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

다른 탭을 보는 동안에는 프레임이 멈춰도 운행 시간은 흐릅니다. 탑승할 때 해당 회차의 종료 시각을 기록합니다. 돌아왔을 때 운행이 끝났거나 폐장했다면 그 방문의 좌석과 카메라만 해제합니다. 다음 회차로 탑승을 넘기지 않습니다. `node tests/ride-resume.mjs`로 네 공원의 복귀 동작을 확인합니다.

워커 응답이 늦은 경우는 `node tests/ride-regions.mjs`, 저장된 지형에서 일곱 기구의 좌석은 `node tests/park-ride-ground.mjs`, 음향 정리는 `node tests/regional-ride-sound.mjs`로 확인합니다. [방문 검사](../tests/ride-streaming.mjs)로 로딩 도중 이탈, 순간이동과 당일 이용권도 확인합니다.
