# 한국 전역 PC 전환 / Bringing the whole game to PC

[작업별 원본과 검증 / Source ownership and release checks](PC-LAYERS.md)

[한국어](#한국어) | [English](#english) | [실행 명령 / Commands](#commands)

## 한국어

제주에서 식사를 마친 시민이 일을 하고 서울로 이동해 지하철을 타고 귀가한다. 어느 화면으로 접속해도 같은 사람에게 같은 영수증과 남은 임금, 집, 소지품, 약속이 남아야 한다. 이 과정을 반복해서 확인할 수 있어야 PC판을 정식으로 연다. 여행과 날짜, 신의 권능, 사람을 바꾸는 규칙, 행정과 경제, 지도 전체가 범위에 든다. 번동은 변화를 재현하는 고정 검사 장소다.

### 지금 실행하는 경로

| 경로 | 지금 할 수 있는 일 | 확인해야 할 경계 |
|---|---|---|
| 배포 웹 | 기존 게임을 브라우저에서 플레이 | PC 코드, 파일, 네이티브 요청이 없어야 한다. 웹의 프레임과 전송량을 독립 측정한다. |
| [전국 로컬 검증판](../tools/pc/world/README.md) | 검증한 웹 빌드 전체를 PC에 두고 같은 동작을 오프라인으로 반복 | 웹 UI와 WebGL을 쓴다. 온라인 전용 자료와 계정은 포함하지 않는다. 로컬 저장은 주소별로 분리된다. |
| [Godot](../tools/pc/README.md) | 번동 독립 조작, 시민과 경제 실험, 변환한 모델 비교 | 전국 장면 검사 도구는 변환 좌표, 카메라와 재질 입력을 검토한다. 실제 언리얼의 화질이나 성능과는 다르다. |
| [Unreal Engine 5](../apps/unreal/README.md#korea) | C++ 프로젝트에서 기본 장면, 17개 지역의 개발용 자유 시점과 로컬 게임에 연결하는 실험을 준비 | 엔진을 설치한 기기에서 컴파일, 입력, 화면, 프레임, 패키지를 확인해야 한다. 브라우저 없이 모든 규칙과 UI를 독립 실행하는 Steam판은 후속 단계다. |
| [직접 조작](#motion) | PC에서 원본 이동과 차량, 시가지 활동, 비행, 도시 발견을 실행하고 같은 인물의 기록을 이어 간다. | Node와 개발용 UE가 필요하다. 실내 활동, 결제와 생활 메뉴는 로컬 웹에서 처리한다. |

### 같은 결과, 독립된 표현

1. **한 세션에 판정 주체는 하나다.** 오늘은 원본 JS가 플레이어 이동, 충돌, 승차, 고용, 지불, 시간, 소유권을 계산한다. 기존 모듈을 읽는 Node 재생과 일회용 Chromium에서 같은 입력과 결과를 비교한다. 언리얼 연결 실험은 그 세션의 두 번째 시점이다. 언리얼이 별도로 임금을 주거나 소지품을 기록하지 않는다.
2. **판정과 표현의 빈도를 분리한다.** 사람이 보이지 않아도 시간, 급여 구간과 약속은 흘러간다. 화면이 느리면 과거 그림을 건너뛸 수 있다. 지불과 보상은 안정적인 행동 ID로 중복을 거부하고 재접속 시 거래를 복구하는 것이 출시 조건이다. 해상도, 군중 표시 수, 반사와 옷 시뮬레이션은 저장하지 않는다.
3. **거리와 실내를 이어 준다.** 외부는 1 km 좌표를 기준으로 500 m 청크 네 개씩 변환한다. 실제 지형, 도로, 건물, 교량과 식재 제외 자료는 원본 작업자가 읽는다. 오프라인 지형, 건물 치수와 색, 내부 구조는 자료에 따라 추정이다. 집이나 매장에서는 해당 장면의 가구와 등 위치를 별도로 읽는다. 장식 변경에 플레이 판정이 따라붙지 않도록 출입구, 바닥, 상호작용 지점과 충돌은 기존 게임이 소유한다.
4. **PC 표현을 웹 사양에 고정하지 않는다.** 기본 GLB, 차량 팩, 군중 자세를 즉시 사용하고, 검증된 상세 모델과 언리얼 자체 에셋을 하나씩 덮어쓴다. 고해상도 외장재, 실내 배치, 스켈레탈 리그, 다중 모니터, 전용 관찰 도구와 대형 시뮬레이션 실험은 독립 설계한다. 구조물의 출입구 변경, 노면 상태에 따른 제동 변화처럼 플레이 결과가 달라지면 두 판에 공통 명령과 재생을 먼저 추가한다. 아직 호환되지 않는 실험에는 별도 저장 공간을 쓴다.
5. **다음 단계에서 공통 실행 환경을 분리한다.** DOM, Three.js 객체와 브라우저 저장을 사용하는 부분에 시간, 저장소, 지형, 경로 탐색, 난수, 명령 전달 인터페이스를 둔다. 기능별로 기존 실행과 둘 다 돌려 결과를 비교한 뒤 같은 JS 규칙을 로컬 또는 서버 한 곳에서 실행한다. 배포 클라이언트는 인증된 명령, 상태 변화와 지역 구독만 교환한다. 현재의 임시 Chromium, 파일 연결은 개발 검사 용도다.

### 기능별 인수 조건

| 계통 | 지금 비교하는 것 | 출시 전에 더 확인할 것 |
|---|---|---|
| 시간과 시민 | 한국 날짜, 휴일, 121개 권역 가상 배역, 직업별 일정과 급여 구간 | 같은 사람을 다른 기기에서 이어 할 때 직장, 가족, 기억, 관계와 예약의 연속성 |
| 경제, 소비 | 17개 시도 모형, 급여 재생, 점심 주문, 취소, 지갑, 영수증과 재시작 | 재고, 세금, 주거와 자산의 원자적 거래, 장기 부재와 재전송 |
| 이동, 날씨 | 도보, 운전, 비행, 날씨, 서울 전철, 부산 환승역 도장, 제주 이동 | 교통편 간 환승, 열차 보상, 주유와 충전, 차량 피해, 순간 이동과 국경 확인 |
| 집, 상점 | 식사, 집 안 조명, 편의점 진입과 복귀, 가구 형상과 광원 | 가족과 점원의 동작, 수납, 방 편집, 방 안의 모든 상호작용 |
| 여행, 권능 | 좌표, 여정 코드, 오프라인 인물 사본과 충돌 거부 | 퀘스트와 능력의 전체 진행, 인물 전환 시 계정 및 기기 상태 분리, 우주와 시간 실험 |
| 온라인과 Steam | 비공개 로컬 세션, 출처 및 배포 경로 분리 | 협동, 서버 재시작, 모드와 DLC 권한, Steam Cloud 충돌, 입력 장치, 서명과 배포 허가 |

검사 항목은 표본이다. 인구와 경제는 모형 추정이다. 모든 장소, 기능, 언어, 하드웨어에서 통과했다고 해석하지 않는다. [인물별 저장](GOD-BODY.md)과 [호환 계약](CLIENTS.md#life)을 함께 읽는다.

## English

A citizen eats in Jeju, works, travels to Seoul, rides the metro and goes home. Across screens that same person must keep the same receipt, remaining wages, property, inventory and appointments. Repeating that journey across both platforms is a release gate. All regions, travel, time, powers, switching bodies, public services and the economy are in scope. Beon is the fixed regression site.

### Paths available today

| Path | Scope | Boundary |
|---|---|---|
| Public web client | Play the existing game in a browser | No PC code, files or native requests. Measure web frame time and transfer independently. |
| [Local Korea playtest](../tools/pc/world/README.md) | Replay the entire web release from verified local files | Uses the web UI and WebGL. Online-only data and accounts are excluded. Each local origin has separate storage. |
| [Godot](../tools/pc/README.md) | Independent Beon controls, citizen and economic experiments, asset comparison | The regional inspection tool checks converted coordinates, cameras and material inputs. Its images and performance do not represent Unreal. |
| [Unreal Engine 5](../apps/unreal/README.md#korea) | C++ project for the default scene, free inspection of 17 examples and a second viewport linked to local play | Verify compilation, controls, images, timing and packaging with the installed engine. A self-contained Steam client with native controls for every system is a later milestone. |
| [Direct controls](#motion) | Run shared movement, street life, vehicles, flight and discovery on PC. Continue with the same character. | Requires Node and a Development UE build. Use the local game for interiors, purchases and life menus. |

### Shared outcomes, independent presentation

1. **One authority per session.** Original JS owns movement, collision, travel, employment, payment, time and ownership. Compare the same inputs through Node and temporary Chromium sessions using the existing modules. The Unreal experiment views one local session. It cannot issue another wage payment or write inventory.
2. **Separate game time from rendering.** Schedules, paid intervals and appointments continue out of sight. A slow viewer can skip pictures. A release must reject duplicate purchases or rewards by stable action ID and recover transactions on reconnect. Never save display density, resolution, reflection or cloth simulation settings as character state.
3. **Connect streets and interiors.** Each 1 km outdoor tile uses four 500 m chunks. Use the game's terrain, roads, buildings, bridges and tree exclusion data. Offline relief, building dimensions, colours and interiors can be estimates. At home or inside a shop, read furniture geometry and lighting separately. Doors, floors, interaction anchors and collision remain with the game.
4. **Give PC its own rendering budget.** Start with ordinary GLBs, vehicle packs and crowd poses, then replace verified assets one at a time. Design high-resolution surfaces, rooms, skeletal rigs, multiple monitors, inspection controls and large simulations independently. If a new door or wet braking changes gameplay, introduce the common command and replay across clients first. Keep incompatible experiments on separate saves.
5. **Extract the shared runtime incrementally.** Isolate clocks, storage, terrain, routing, randomness and commands where rules depend on DOM, Three.js or browser persistence. Compare each extraction with current play before moving the same JS rules to one local or remote authority. Production clients should exchange authenticated commands, state changes and region subscriptions. The current private Chromium session and file exchange are development tools.

### Acceptance by system

| System | Compared now | Before release |
|---|---|---|
| Time and people | Korean dates, holidays, synthetic roles in 121 areas, schedules and wage intervals | Employment, family, memory, relationships and appointments survive a device change |
| Economy and purchases | Models for 17 regions, wages, lunch, cancellation, wallet, receipts and reload | Atomic inventory, tax, home and asset transactions, long absences and retries |
| Travel and weather | Walking, driving, flight, weather, Seoul train ride, Busan interchange stamp, Jeju travel | Intermodal routes, rail rewards, fuel, charging, damage, teleport and frontier confirmation |
| Homes and shops | Eating, lights, entering a convenience store, returning outside, furniture and lamps | Household and staff animation, storage, editing rooms, every indoor action |
| Journey and powers | Coordinates, journey codes, copied character records and conflict rejection | Full quest and power progression, body, account and device separation, space and timeline experiments |
| Online and Steam | Private local sessions, attribution and separate delivery | Cooperative play, server restarts, mods, DLC, cloud conflicts, controllers, signing and distribution rights |

These checks are samples. People and the economy are model estimates. Coverage varies across locations, features, languages and hardware. Read [body ownership](GOD-BODY.md) and the [save contract](CLIENTS.md#life).

## Development

### 게임을 한 번만 고치기

매일 개발할 때는 같은 체크아웃에서 다음 명령을 쓴다. 최초 설치에는 Node 22.23.3, `npm ci`, Playwright Chromium이 필요하다. 언리얼에는 Python 3.10 이상과 설치한 UE 5.6 이상의 5.x 에디터 및 플랫폼 빌드 도구가 필요하다. 다른 컴퓨터에서 개발할 때는 같은 Git 리비전으로 맞춘다. 이 명령은 Git이나 운영 배포를 수정하지 않는다.

```sh
npm run pc:dev -- --web --slot busan
npm run pc:dev -- --slot busan
npm run pc:source:check
```

1. 첫 명령에서 인물을 고른 뒤 창을 정상 종료한다. 다음 명령은 설치된 에디터를 찾아 같은 게임에 언리얼 뷰를 연결한다. 필요하면 `UE_ROOT`를 `Engine`의 상위 폴더로 지정하거나 `--editor`에 실행 파일을 준다. 저장 없이 확인할 때는 두 명령 모두 `--slot`을 뺀다.
2. 웹 원본을 고치면 다음 실행부터 같은 Vite 엔트리, 게임 모듈과 UI를 사용한다. `pc:local`과 `pc:link`도 기본은 원본이다. 저장 도중 갑자기 다시 로드되지 않도록 자동 새로고침은 꺼 둔다. 전체 게임은 로컬 창 한 곳에서 동작한다. 언리얼이 아직 그리지 않는 메뉴, 구매와 일과는 그 창에 그대로 있다. 두 버전에서 각각 보상 함수를 부르지 않는다.
3. 도로와 지형은 이동할 때 원본에서 읽는다. 에디터의 기본 모델, 고급 모델과 재질이 바뀌면 입력을 준비한다. 첫 실행 시에는 전국 자료 준비와 C++ 빌드가 오래 걸릴 수 있다. 이후에는 변경된 부분을 확인하고 다시 빌드한다. 조작 또는 게임 규칙 변경에 에디터 재컴파일은 필요 없다. 에디터 소스 변경에는 다시 컴파일한다. 에디터 실행 중 파일을 바꿨다면 창을 닫고 다시 시작한다.
4. 배포 후보는 따로 `pc:sync`로 만든다. `pc:local -- --built`와 `pc:link -- --built`는 만들어 둔 배포본을 명시적으로 고른다. 에셋은 변환기, 원본, 정점 데이터와 재질 이미지가 일치할 때 재사용한다. 17개 검증 지역은 읽은 타일과 경계 양편의 이웃 파일까지 확인한다. 새 이웃도 변경으로 센다. 전체를 다시 생성하려면 `pc:sync -- --force`를 쓴다.
5. `pc:source:check`는 원본으로, `pc:world:check`는 보관한 배포본으로 이동, 귀가, 상점과 교통을 검사한다. 엔진별 화면, 입력과 성능은 별도로 확인한다. 게임에 없는 에셋이나 아직 구현하지 않은 고급 효과를 자동으로 만드는 도구는 아니다.

### Change the game once

Use the commands above from one checkout with Node 22.23.3, `npm ci` and Playwright Chromium. Install Python 3.10+ and UE 5.6 or newer 5.x with platform tools for native development. Keep the same Git revision across machines. These commands leave Git and production deployment alone.

1. Choose a resident in the first session and close it normally. The next command locates the editor and connects its viewport. Optionally set `UE_ROOT` to the directory containing Engine or pass the editor executable with `--editor`. Omit the slot for a disposable session.
2. After a source change, restart. Both launchers, `pc:local` and `pc:link`, use the same Vite entry and web game by default. Automatic reload is disabled to avoid interrupting saves. The local game owns the single simulation. Menus, purchases and routines without native presentation remain available in the original window. Never award an event once in each renderer.
3. Live sessions read current roads and terrain as the player moves. The editor prepares base and higher art tiers when the asset inputs change. Initial national conversion and C++ compilation can take time. Subsequent launches compare the previous build, editor code and content. Rule changes can run without compiling C++. Close both windows before restarting after edits.
4. Use `pc:sync` separately for release candidates. Select that build explicitly with `pc:local -- --built` or `pc:link -- --built`. Reuse requires matching converter, source, mesh and texture hashes. Each of the 17 reference regions tracks its actual inputs, including missing neighbours and shared edges. Use `pc:sync -- --force` to regenerate all targets.
5. Run `pc:source:check` for the source game and `pc:world:check` for the archived build. Check engine rendering, controls and performance separately. New high-end art and effects still require authoring.

### 도로와 서울 외곽의 건물

웹과 PC 모두 `src/korea-stream.js`의 `patchChunk`가 전국 자료와 서울 자료를 합친다. 경계는 `src/districts.js`의 실제 행정구역 다각형을 쓴다. 원본 건물 목록을 그대로 두고, 높이와 모든 모서리가 같은 전국 건물만 제외한다. 좌표는 파일을 쓸 때와 같이 청크 중심을 기준으로 10cm 단위로 맞춘다. 높이 추정 여부와 지붕 속성은 원본의 값을 유지한다. 같은 위치라도 높이나 모양이 다른 건물은 남긴다.

- 웹과 PC는 `src/streamer.js`의 `chunkInit`과 `chunkTask`로 같은 워커에 데이터를 보낸다. 지붕 보정값은 원본 버퍼를 키로 찾는다. 전송용 복사본을 만들 때 원본도 전달하고, 서울에서 건물을 보충한 경우에는 보충을 마친 버퍼를 사용한다.
- `npm run test:pc-borders`로 두 실행 경로의 입력 항목과 건물 경계, 지붕, 발코니 아래 보도를 확인한다. `-- --all`을 붙이면 서울 모든 구역의 입력을 확인한다.
- `npm run test:pc-streets -- --region --sanitize`로 포장 색, 선의 종류, 횡단보도, 중경 자료와 C++ 정점 판독기를 확인한다. 전체 확인에는 `--all --visit`을 추가한다. 정리된 메시는 지역 파일에 들어간다. 지도 파일에 저장된 표시 자료를 경기 규칙이나 충돌 판정에 쓰지 않는다.
- 북쪽 비포장길은 `north-cart-traces.js`가 지형에 맞춘 다음에 표시한 도로만 쓴다. 흙, 자갈, 모래는 각각 UV0의 두 번째 값 -17, -18, -19로 구별한다. 원래 폭과 가로 거리는 그대로 전달한다. `RoadKilometres`는 지형 원점의 동쪽, 남쪽 타일 번호다. 연결 중 원점이 바뀌면 같이 갱신한다. 위 명령의 전체 검사에는 네 타일의 도로 표시와 입력 파일 확인이 들어 있다. 비와 눈에서 바퀴 자국의 반사와 쌓임도 확인한다.
- PC용 근거리 지도는 웹과 같은 `hdChunk`를 쓰며 인접한 8개 구역의 원본을 같은 순서로 도로 생성기에 전달한다. 중거리에서는 전국 교량 연결 자료만 필요하다. 파일이 없으면 기존 생성기의 표시를 유지한다. 자료를 수정하면 `pc:sync`가 그 원본을 읽었던 지도를 다시 만든다.
- 불투명 도로 재질에서 점선의 빈 곳을 삼각형으로 채우지 않는다. 횡단보도 줄의 방향과 높은 횡단보도의 양 끝을 유지한다. 차선과 지면의 물기, 눈은 서로 다른 표현이다. 정점에서 표시 정보를 복구한 뒤 픽셀에서 적용한다. 셰이더가 바뀌면 에디터의 재질을 다시 준비하고 교차로와 중앙선, 버스 전용선, 젖은 노면을 직접 확인한다.
- 교차로 비우기 표시와 삼각형 안전지대는 웹의 원본 6, 7을 PC의 6.25, 7.25로 구별한다. PC의 기존 6, 7은 과속방지턱이다. 원본 셰이더가 거르는 곳은 깊이를 가리지 않도록 실제로 자른다. 삼각지의 차선 폭은 해당 차도를 만든 조각에서 재고, 겹친 면의 순서와 높이는 두 조각을 함께 놓고 확인한다.

### 북부 건물의 제작 원본

PC 지도는 웹 `north/atlas.bin`의 위치, 회전, 높이와 `pyongyang.js`의 원본 해독기를 사용한다. 중심 타일의 세부 파일이 있으면 먼저 사용하고, 주변 타일은 같은 건물의 원거리 형태를 한 번만 싣는다. 메시 색과 UV를 보존한다. 웹에서 그리는 외벽 그림과 야간 조명은 별도의 재질 단계가 필요하다. 위치를 추정한 표시는 원본에 따라 유지한다.

- `node tests/pc-ground-retry.mjs`로 자갈치 토지 피복과 청주 운동장의 오프라인 복구를 확인한다. 원본 로더가 재시도를 허용한 뒤 다음 지도 요청에서만 임시 지형을 다시 만든다. 누락된 파일도 해당 구역의 입력으로 기록하므로 복구한 뒤 전국 검증판을 다시 구우면 변경된 구역을 찾을 수 있다. 이미 열린 화면을 자동으로 교체하지는 않는다.

`npm run test:pc-districts -- --visit --sanitize`로 함흥 중심과 주변 타일의 배치, 입력 목록, 언리얼 좌표 변환을 점검한다. `--all`은 전체 지역의 근거리와 원거리 메시를 원본과 비교한다. `landmarks`는 별도 모델 인스턴스 수다. `districts`는 지역 메시로 포함한 건물 수다.

### Roads and the Seoul boundary

Both clients use `patchChunk` in `src/korea-stream.js` with the game's district polygons. Preserve the Seoul prefix, including estimated heights and roof flags. Reject a regional duplicate only when its height and entire ring match at the encoder's 10 cm resolution relative to the cell centre. A different height or outline stays.

- Both clients use `chunkInit` and `chunkTask` from `src/streamer.js` to call the same worker. Roof corrections use the original buffer as a weak key. Pass that source alongside a transfer copy. For Seoul additions, the patched buffer is the source.
- Run `npm run test:pc-borders` for the shared inputs, boundary, roof and pavement below a balcony. Add `-- --all` for every Seoul chunk.
- Run `npm run test:pc-streets -- --region --sanitize` for markings, surfaces, distance selection and the native reader. Add `--all --visit` for multiple sites, neighbours and input tracking. Render geometry never drives collision or traffic rules.
- Use the original fitted ribbons marked by `north-cart-traces.js`. The second UV0 component distinguishes earth (-17), gravel (-18) and sand (-19). Preserve the source width and lateral distance. Set `RoadKilometres` to the east and south tile indices and update it when the linked origin moves. The full street test covers four northern tiles and their dependencies. In the editor, follow the tracks across a tile edge in rain and snow to check reflection and coverage.
- Send the original eight neighbours in streamer order, plus `hdChunk`, to the normal near worker. Mid-distance regional bridges use `paintChunk` without near survey detail. Retain normal generated surfaces in the absence of a pack. Rebuild affected regions with `pc:sync`.
- Cut actual dash gaps into opaque road geometry. Carry diagonal phases and raised pad lengths separately. For carriageways with a tag of 10 or higher, KWM1 opaque green stores the 18-bit style as `0.125 + style / 2^22`. Alpha stores the 24-bit paint field divided by `2^24`. Old roads have alpha 1. Restore neutral asphalt and pass four exact integers of at most 11 bits in UV2 and UV3. Decode the fields at vertices before interpolating line styles, junction clearance and suppression. Rebuild editor materials after a shader change. Inspect junctions, centre lines, bus lanes and wet asphalt on the target hardware.
- Native 6 and 7 already identify raised crossings. Web 6 and 7 use 6.25 and 7.25 for keep-clear outlines and yellow traffic islands. Cut away discarded strips before writing depth. At Samgakji check widths in the owning road chunk and verify the final height and order with both chunks present.

### Northern district geometry

PC regions use the web atlas placement, rotation and height, and its `pyongyang.js` decoder. Use the central tile's detail when available and one silhouette per neighbouring site. Preserve estimated placements, vertex colours and UVs. Procedural facade art and night illumination need an additional material pass.

- Run `node tests/pc-ground-retry.mjs` for offline recovery of land cover at Jagalchi and school grounds in Cheongju. The next map request after the source loader allows a retry replaces temporary terrain. Missing local files are atlas inputs too. Rebuild the atlas after restoring them. This does not refresh a view that is already open.

Use `npm run test:pc-districts -- --visit --sanitize` to check Hamhung, adjacent tiles, dependency capture and Unreal coordinates. Add `--all` to compare both detail levels for each site. The build reports separate model instances under `landmarks`, and sites baked into regional geometry under `districts`.

## Sync

### 같은 원본을 쓰는 방법

한 번 설치한 뒤 저장소 루트에서 `npm run pc:sync`를 실행한다. 첫 실행은 웹의 로컬 게임 파일과 언리얼용 전국 입력을 만든다. 다음부터는 원본과 산출물의 내용이 바뀐 대상만 다시 만든다. 예를 들어 PC용 상세 모델만 교체하면 웹 빌드는 건너뛴다. 공통 데이터가 달라지면 두 대상을 모두 검사한다. 단위는 대상 전체다. 개별 삼각형이나 셰이더 단위의 증분 빌드는 엔진이 담당한다.

공통 규칙은 원본 모듈에서 수정한다. 개발 세션은 원본을 직접 읽거나 로컬 웹 빌드 한 곳에서 실행한다. 오프라인 실행에 필요한 모듈 사본은 원본과 바이트 단위로 맞는지 확인한다. 모델은 원본을 변환하므로 같은 논리 ID와 좌표, 기준 치수, 출처를 검사한다. 앱 UI, 원근감과 조명은 각 클라이언트의 몫이다.

`--check`는 파일을 쓰지 않고 갱신이 필요하면 종료 코드 1을 반환한다. 확인 기록은 `out/pc-sync`에 저장한다. 환경별 웹 설정이 있으면 그 값을 기록하지 않고 웹 빌드를 다시 만든다. 동시에 다른 빌드를 돌리거나 원본을 바꾸면 완료 후 다시 검사한다. 이 명령은 패키지 배포, 게임 저장이나 로그인, 클라우드 동기화, 언리얼 에디터 설치와 실행을 수행하지 않는다.

### Keeping builds together

After installation run `npm run pc:sync` at the repository root. The first run stages the local web game and the national Unreal inputs. Later runs compare inputs and generated files by content. Only stale targets rebuild. Replacing a PC-only high-detail model leaves the web target current. Shared changes invalidate both. Each target builds as a unit. The engine handles incremental compilation and cooking.

Edit the original modules. In development the shared rules run directly from the checkout or in one local build of the web game. The tool checks that the offline module copies match byte for byte. Converted art keeps its ID, coordinates, reference dimensions and provenance. Each renderer owns its interface, camera and lighting.

`--check` writes nothing and returns 1 for stale outputs. Receipts live under `out/pc-sync`. Environment-specific web builds bypass reuse without recording environment values. Recheck after overlapping builds or edits. This command does not publish, log in, transfer saves between devices, install Unreal Engine or launch the Editor.

```sh
npm run pc:sync
npm run pc:sync -- --check
npm run pc:sync -- --target unreal
npm run pc:sync -- --target godot
npm run pc:sync -- --force --target web
```

## Slots

### 같은 인물로 이어서 플레이하기

인물 기록과 플레이어 기록을 나누어 옮긴다. 영수증, 월 지출, K-패스 적립, 미확인 복권과 미납 병원비는 해당 시민의 지갑을 따른다. 구버전의 공동 미납금에는 환자 정보가 없어 업데이트 시 플레이 중인 시민에게 한 번 귀속한다. 미납 기록이 있는 저장은 `koop-life` v5를 쓰며 완납한 뒤에도 0원을 보관한다. 휴대전화 개통 지원금, 업적과 횟수, 급여 지급일, 검진 알림, 자전거 대여, 환승 정보와 해금한 권능은 원본의 플레이어 기록에서 필요한 항목만 고른다. 일한 날짜, 안전 교육, 시민별 검진 연도, 아직 쓰지 않은 처방전도 이어진다. 현재 입은 옷과 별도로 옷장의 빈칸을 포함해 코디 네 칸을 보존한다. 택시, 구급, 소방 등 차량 활동의 누적 기록과 스턴트 최고 시간도 옮긴다. 옥상 높이와 칭호, 연속 점프, 물탱크, 야경, 기와 수집은 웹의 걷기 코드가 쓰는 `ui.lsK` 여섯 칸을 읽는다. 최근 욕구와 하루에 한 번 보여 주는 인물 안내의 기록은 시민별로 보존하고, 유효 기간은 원래 웹 규칙이 적용한다. 서울시와 중앙정부에서 시행한 정책과 시행 기록, 경제 정책의 적용 주차, 가게별 근무 평가를 보존한다. 통계 계산과 정책 효과는 기존 모형이 담당한다. 사진, 음성 설정, 성향 검사 답변, 계정과 통신 설정은 이 목록에서 제외한다. 이미 지급 표시가 사라진 이전 PC 파일에서 과거 지급 여부를 재구성할 수 없다.

연속 근무와 순간이동으로 마친 일의 횟수, 매직아일랜드, 에버랜드, 서울랜드, 경주월드, 서울어린이대공원 놀이동산의 당일권은 플레이어 기록으로 옮긴다. 공원을 떠나거나 인물을 바꿔도 이용권은 유지한다. 한국 날짜를 원문 그대로 저장하고 만료는 게임에서 판정한다. 이전 버전의 PC 도구는 당일권이 든 새 파일을 거부하므로 양쪽 도구를 먼저 갱신한다.

새 저장 항목은 먼저 웹의 소유자와 쓰는 시점을 확인한다. 몸에 속하면 `public/god/body.js`의 범위와 기존 저장 이력을 함께 검사한다. 플레이어에게 속하면 `tools/pc/world/player-records.mjs`에서 쓰는 필드와 허용 형식을 지정한다. 새 저장 칸, 기존 파일, 서로 다른 두 로컬 주소와 시민 전환을 재생한다. 개인 기기의 저장소 전체를 복사하지 않는다.

`pc:sync`는 로컬 빌드를 갱신한다. 인물을 남기려면 `--slot`으로 저장 칸을 지정한다. 실행 중에는 로컬 게임 한 곳에서만 시간과 결제, 이동을 처리한다. 같은 컴퓨터에서는 두 실행 명령에 같은 이름을 쓴다. 아래에서 한 창을 닫고 저장이 끝난 후 다음 창을 연다. 언리얼은 엔진과 빌드한 프로젝트, 저장소가 필요하다.

```sh
npm run pc:local -- --slot busan
npm run pc:slot -- status --slot busan
npm run pc:link -- --slot busan --editor "$UE_ROOT/Engine/Binaries/Linux/UnrealEditor"
```

- 게임 창을 정상 종료하면 웹 게임의 `pagehide` 처리가 끝난 뒤 [인물별 기록](GOD-BODY.md)을 저장한다. 강제 종료, 충돌이나 전원 차단으로 마지막 플레이를 잃을 수 있다. 기본은 임시 실행이다. 저장 칸을 쓰려면 직접 만든 기본 로컬 팩으로 실행한다. 임의의 `--pack`과 동시에 사용할 수 없다.
- 원래 게임과 같이 최근 12시간 이내의 유효한 이어하기 기록이 있으면 해당 시민과 장소, 시각으로 돌아간다. 인물별 지갑, 선지급 임금, 영수증, 연락처, 기억이 따라간다. 플레이어의 경험치와 퀘스트 진행, 여행 도장, 기념품과 대기 보상은 인물과 별도 항목으로 보관한다. 예를 들어 부산에 처음 도착한 뒤 해운대해수욕장을 발견하면 1,000원과 500원을 받는다. 다음 기기에 두 도장이 함께 넘어가므로 같은 첫 방문 보상을 다시 받지 않는다. 계정, 인증 정보, 기기 설정과 사진 원본은 옮기지 않는다. 서버 진행, 여정 코드, 메뉴 상태와 차량의 순간 물리 상태는 별도다.
- 다른 기기로 옮길 때는 첫 기기에서 내보낸 파일을 비공개로 전달하고 두 번째 기기에서 가져온다. 돌아올 때는 새 파일명으로 반대로 반복한다. 원본이 바뀌었다면 가져오기를 중단한다. 양쪽에서 진행한 기록을 모두 남기려면 다른 이름의 빈 칸을 쓴다. 충돌한 두 잔액이나 지급 내역을 합산하지 않는다.
- 같은 컴퓨터에서 동시에 저장하면 먼저 저장한 기록과 나중에 생긴 충돌 파일을 분리한다. 충돌 파일은 안내된 경로에서 새 칸으로 가져올 수 있다. 각 칸에는 현재 기록과 직전 네 개가 남는다. 이전 세션 식별자는 최대 128개를 보관한다. 이전 기록을 확인할 수 없으면 새 칸을 쓴다. 파일에는 위치와 대화가 평문으로 포함될 수 있다. 개인 파일을 저장소, 빌드, 로그나 공개 폴더에 두지 않는다.

```sh
npm run pc:slot -- export --slot busan --file "$HOME/to-pc.json"
npm run pc:slot -- import --slot busan --file "$HOME/to-pc.json"
npm run pc:slot:check
```

### Continue with the same citizen

Receipts, monthly totals, K-Pass rides, unclaimed tickets and unpaid hospital bills follow the citizen. Older saves identify no patient, so the active citizen takes the existing balance once. A billing history uses `koop-life` v5 and retains a zero after repayment. The player carries activation credit, achievements and counts, pay and checkup markers, bike rental, transfer state and unlocked powers. The slot also keeps work dates, safety training, checkup years and unused prescriptions. The four saved outfits retain their order and empty slots, independent of the worn profile. Vehicle counters include fares, rescues, fires and the longest stunt. The same six `ui.lsK` entries used by walking preserve roof heights, titles, jump streaks, tanks, night views and tile roofs. Per-citizen needs and daily introduction markers keep their original game expiration rules. Enacted Seoul and national policies, their public log, scheduled economic changes and shop references follow the player. The existing models compute their effects. Photos, voice settings, questionnaire answers, accounts and connection settings stay out of this selection. If an older PC file already lost a payment flag, its past award cannot be inferred.

Job streaks, counts of jobs finished by teleporting and passes for Magic Island, Everland, Seoul Land, Gyeongju World and the amusement park at Seoul Children's Grand Park stay with the player across visits and actor changes. Keep the Korean date as plain text. The game checks expiry. Update both PC tools before transferring a file with passes because older readers reject unfamiliar fields.

Before adding a record, check who owns it and when the web game writes it. Test body fields in `public/god/body.js` against prior histories. Define allowed player fields and types in `tools/pc/world/player-records.mjs`. Replay a new slot, an older file, two independent local origins and an actor switch. Never import the device's entire storage.

`pc:sync` refreshes the local builds. To retain a citizen, specify `--slot`. Use the same name for local web play and the Unreal link on one computer. Close one session normally and wait for the launcher to exit before opening the other. The local game owns time, movement and transactions. The UE link requires a built project, the engine and a checkout.

- Slots are opt-in and work with the default local build. Custom packs run without access to slots. After the web game's normal `pagehide`, the launcher saves the registered [body records](GOD-BODY.md). A crash or forced exit can lose the current session.
- The original game offers continuation for a valid record younger than 12 hours. The actor, wallet, paid intervals, receipts, contacts and memories follow the body. Player XP, quest progress, discovery stamps, souvenir history and pending rewards travel separately from the body. On a return to Busan the city stamp and Haeundae Beach stamp keep the two first visits from paying twice. Account state, credentials, local preferences, picture files, server progress, journey codes, UI and exact vehicle physics remain separate.
- For a second device, export to a new private file and transfer it yourself. Import there. Use a fresh file and reverse the process on the way back. Only a matching history advances an existing slot. When both devices have changed, use another empty slot. Never add two wallet balances or paid intervals together. Files have integrity checks and carry up to 128 prior session identifiers. Only use your own trusted files.
- A concurrent local writer keeps a separate conflict file that can be imported to an empty slot. Each slot retains four previous generations. Use `status` to find the current file. The files can contain private locations and conversations in plain text. Keep them out of builds, logs, repositories and public folders. There is no account or cloud service. The deployed website never accesses these files.

## Godot

**언리얼과 같은 입력으로 PC에서 이동하기**

리눅스의 Godot 4.7 창에서 송도 캠퍼스타운역 고층동 A로 이동하는 예다. 저장소 루트에서 시작한다. Node.js 22.18 이상과 프로젝트 의존성이 필요하다. 실행 파일 이름이 `godot`이 아니면 `GODOT`에 절대 경로를 지정한다.

```sh
npm run pc:sync -- --target unreal
npm run pc:drive -- --godot --place songdo-campustown-rise-a --profile mini --at 2026-09-12T16:20:00+09:00
```

- 첫 줄은 최초 준비와 원본 변경 때 실행한다. 이미 준비됐으면 둘째 줄만 실행한다. `out/pc-ue/Unreal`의 모델을 그대로 읽는다. 지형과 배치는 같은 지역 생성기가 현재 위치에서 준비한다. `--place`에 웹 랜드마크 ID를 주고, 기본형과 비교할 때만 `--base`를 붙인다.
- 창에 WALK가 표시되면 WASD로 걷고 Shift로 달린다. 방향키 또는 마우스 드래그로 시점을 돌린다. F로 승하차하고 Space로 제동한다. G로 슈트를 전환하고 Space로 올라가며 Ctrl로 내려온다. 창을 닫으면 임시 세션을 정리한다. 위 예시는 저장하지 않는다.
- `player.mjs`가 입력 KWI2를 받아 보행, 차량, 시민, 충돌을 한 번만 계산한다. `play.gd`는 KWF4 프레임을 그리고 `review.gd`의 판독기를 공유한다. 거리 군중의 경로와 속도는 원래 시민 관리자가 정한다. 멀리 있는 익명 보행자에게 별도 인물이나 대화 기록을 만들지 않는다.
- 이 창은 이동 검사용이다. UE의 시네마틱 조명, 원경, 맞춤 의상과 얼굴, 실내 및 생활 메뉴는 포함하지 않는다. GPU가 없는 llvmpipe에서는 기본 슈트와 교통 모델을 쓰고 시야 밖 도로와 먼 수목을 생략한다. 건물은 완전한 PC 정밀형부터 선택한다. 실사 설정은 [윈도우 UE5 실행](../apps/unreal/README.md#윈도우에서-한-번에-시작하기)을 따른다.

**Native motion preview on Linux**

Run the commands above from a checkout with Node.js 22.18+, dependencies and Godot 4.7. Set `GODOT` to an absolute executable path if needed. Repeat the first command after source changes. For subsequent launches use only the second command. Change `--place` to any browser landmark ID. Add `--base` to compare the original models. This example uses a temporary session.

When the window says WALK, use WASD, Shift, the arrow keys or a mouse drag, F for the car and G for the suit. Space brakes in a car and ascends in the suit. Ctrl descends. Close the window to exit.

One Node process runs the shared scene, movement, traffic and collision rules. The renderer uses KWI2 controls, KWF4 frames, the same live regions and the staged Unreal model index. The street manager owns pedestrian paths and speeds. Anonymous walkers have no resident or conversation record. This preview omits UE cinematic lighting, the far horizon, custom faces and outfits, interiors and life menus. Software rendering on llvmpipe uses the base suit and traffic meshes and culls distant vegetation and off-screen road sections. Buildings still select the best complete tier. Use [Unreal on Windows](../apps/unreal/README.md#english) for cinematic evaluation.

## Motion

### PC에서 직접 조작하기

개발할 때 `npm run pc:dev -- --direct --slot busan`으로 시작하면 현재 에디터 입력을 준비한 뒤 같은 소스의 이동 모듈을 직접 실행한다. `--web`과 `--direct`를 함께 지정할 수 없다. 전체 메뉴와 아직 직접 연결하지 않은 시스템은 `npm run pc:dev -- --slot busan`을 사용한다.

도로 검색, 차를 부르는 위치와 하차 지점은 웹에서도 쓰는 함수를 호출한다. 저장 칸에 차량별 연료(L)와 전력(kWh)을 원래 정밀도로 보관한다. 옛 공통 계기 값은 차량 모듈에서 읽고 이후 차종별로 구분한다. 현재 운전 중인 차량의 좌석이나 속도까지 저장하지는 않는다. `npm run test:pc-energy`와 `npm run test:pc-motion`으로 원본 차량 모듈과 이동, 기온별 소모량을 대조한다.

로컬 게임과 언리얼 개발판은 아래처럼 역할을 나눈다. 선택한 세션 하나만 진행한다.

| 명령 | 시뮬레이션 | 화면과 입력 |
|---|---|---|
| `pc:local` | 로컬 웹에서 전체 게임 실행 | 기존 웹 창에서 조작 |
| `pc:link` | 로컬 웹이 생활, 경제, 이동을 계산 | 언리얼 카메라와 이동 입력을 연결한다. 집, 상점과 메뉴 결정은 원본 창에서 처리한다. |
| `pc:drive` | Node가 기존 이동, 충돌, 비행, 차량, 도시 발견 규칙을 60 Hz로 실행 | Chromium 없이 언리얼을 조작한다. 생활 메뉴, 실내 활동, 결제와 온라인 계정은 이 경로에서 지원하지 않는다. |

- `pc:drive`는 한국 표준시, 위치와 지형을 사용한다. 서울 캠퍼스와 17개 시도 출발점을 검사하며 `--lat`과 `--lon`으로 다른 좌표를 고를 수 있다. 도시마다 원본 지도와 인구, 교통의 자료 밀도가 다르다.
- F로 승하차, G로 슈트 전환, WASD로 이동한다. 비행 중 Space로 상승하고 Ctrl로 하강한다. 카메라 입력이 끊기면 키를 놓고 시뮬레이션을 멈춘다. 새 모델은 [PC 모델 절차](../apps/unreal/README.md#art)를 따른다.
- `--slot`을 쓰려면 먼저 `pc:local`로 시민 한 명을 저장한다. 위치나 시각을 직접 지정하는 검사와 분리한다. 발견 즉시, 그리고 움직임이 진행되는 동안 약 5초 간격과 정상 종료 때 로컬에 기록한다. 조작과 시뮬레이션이 멈추면 지급도 멈춘다. 비행은 저장한 고도와 방향에서 정지 상태로 재개한다. 지면과 장애물에 맞춰 보정될 수 있다.
- 아래 명령은 저장소 루트에서 실행한다. [개발 입력](../apps/unreal/README.md#korea)을 먼저 준비해 언리얼에서 빌드하고 변환한다. `--client`는 그 결과로 만든 Development 실행 파일 경로다. 외부 세션 연결은 Shipping에서 꺼진다.

### Direct PC controls

For development, `npm run pc:dev -- --direct --slot busan` prepares the current editor inputs and runs the motion modules from the working tree. Choose either `--web` or `--direct`. For the full menus and systems awaiting direct support, use `npm run pc:dev -- --slot busan`.

Both clients call the same road lookup, vehicle placement and dismount functions. The slot keeps per-vehicle litres and kWh at their original precision. The fleet module reads legacy global gauges and subsequently tracks each model separately. Seats and speed do not persist. Use `npm run test:pc-energy` and `npm run test:pc-motion` to compare travel and temperature-dependent consumption with the original fleet.

Choose a single game session. Each mode owns its own clock and writes its own local session.

| Command | Simulation | Display and input |
|---|---|---|
| `pc:local` | Entire local web game | Original web window |
| `pc:link` | Local web life, economy and movement | UE camera and movement input. Use the source window for home, shop and menu decisions. |
| `pc:drive` | Node runs the shared movement, collision, suit, vehicle and discovery rules at 60 Hz | Unreal input without Chromium. Life menus, interiors, payments and online accounts are outside this mode. |

- `pc:drive` uses Korean time, real world coordinates and local terrain. The campus and 17 regional starting points are samples. Use `--lat` and `--lon` elsewhere. The original map, population and traffic coverage vary.
- Use F to enter or leave a vehicle, G for the suit and WASD to move. Space ascends and Ctrl descends in flight. Loss of the control heartbeat releases the keys and pauses simulation. Follow [PC art](../apps/unreal/README.md#art) for replacements.
- Start a resident in `pc:local` before using `--slot` in a drive. Omit explicit start positions and times in that case. The slot saves immediately on discovery, about every five simulation seconds and on a clean exit. Paused sessions do not earn rewards. Flight resumes hovering at the recorded altitude and orientation, subject to terrain and collision recovery.
- Use the repository root. Prepare [national data](../apps/unreal/README.md#korea), build and bake with UE first. The `--client` option uses a packaged Development executable from this bake. Shipping disables the external session link.

```sh
npm run pc:drive -- --list
npm run pc:drive -- --editor "$UE_EDITOR" --place busan --vehicle sedan_c --weather rain
npm run pc:drive -- --client "$KOOP_CLIENT" --slot busan
npm run test:pc-player -- --all
npm run test:pc-vehicles
npm run test:pc-city -- --all
npm run test:pc-city -- --place seoul --crossings
npm run test:pc-flight
npm run test:pc-trip -- --all
npm run pc:slot:check -- --motion
npm run test:pc-motion
```

### 선택 사항인 공유 폴더 / Optional private folder

- **같은 컴퓨터**에서는 `--slot` 이름만 맞춘다. 다른 기기에서는 각자 설정한 비공개 동기화 폴더를 `--exchange`로 지정할 수 있다. 게임이 직접 서버에 접속하지 않는다. 양쪽에서 같은 칸 이름으로 실행한다. 먼저 한 기기에서 정상 종료하고 폴더가 완전히 동기화된 뒤 다음 기기에서 시작한다. 공개 웹의 브라우저 기록은 읽거나 바꾸지 않는다.
- 세션을 열 때 이어지는 이전 기록을 받고, 닫을 때 새 기록이 있으면 추가한다. 두 기기에서 따로 진행하거나 파일이 일부만 도착하면 중단한다. 폴더의 순번이 중복되면 기록을 지우지 말고 원하는 JSON을 `pc:slot -- import`로 비어 있는 새 칸에 각각 복원한다. 폴더의 기록은 자동 삭제하지 않는다. 백업 후 새 비공개 폴더로 옮길 수 있다.
- **On one computer** use the same `--slot`. For another device, point `--exchange` to an existing private directory you already sync. The game does not contact a sync service. Use the same slot name on both devices. Close one session and let all files arrive before starting the other. Public web profiles remain untouched.
- Opening imports a descendant and closing adds a changed snapshot. Missing turns or divergent histories stop the handoff. For duplicate turn numbers keep both files. Recover each chosen JSON with `pc:slot -- import` into an empty slot. The folder retains its history. After backing up, you can use a fresh private directory.

```sh
npm run pc:local -- --slot busan --exchange "$PRIVATE_FOLDER"
npm run pc:drive -- --slot busan --exchange "$PRIVATE_FOLDER" --client "$KOOP_CLIENT"
```

## Metro

### 역에서 객차까지

원본 `public/metro`가 시계, 승차권, 요금, 환승, 문, 정차, 승객과 이동을 결정한다. 지하철 안에서도 같은 시민과 지갑을 쓴다. 역을 새로 만들거나 역명을 고치면 원본 홀과 안내판을 그대로 읽는다. PC만의 별도 노선표를 만들 필요가 없다.

- `SCN1`을 지원하는 PC 연결에서만 원본 카메라에 필요한 장면을 전달한다. 보이는 물체마다 위치와 회전을 보내고, 바뀌지 않은 메시와 안내판 그림은 세션 안에서 재사용한다. 가까운 승객은 거리에서 쓰는 옷, 보행과 표정 경로를 따른다.
- 지상과 이어진 입구는 바깥을 함께 그린다. 승강장과 객차 구조를 미리 읽어도 실제로 보이는 장면만 그린다. 안내판과 사람 그림자만 준비된 동안에는 바깥을 가리지 않는다. 운행 중 문이 열리지 않으면 하차할 수 없다.
- 긴 역간 선로는 사각형 경계에서 최대 30,720개 정점씩 나눈다. 양면을 포함해 한 조각을 2MiB 안에 담고 카메라에 가까운 쪽부터 보낸다. 원본 선로의 좌표와 조명은 유지한다.
- PC가 받는 안내판은 게임이 역을 위해 만든 캔버스의 픽셀이다. 개인 화면, 경로, 브라우저 문서나 셰이더 원본을 전달하지 않는다. 임시 장면 파일은 연결을 닫을 때 지운다.

`npm run test:pc-scenes`는 문이 열릴 때 부품이 움직이는지, 오랫동안 멈춘 뒤에도 미리 읽은 구조물이 남는지, 잘못된 입력을 거부하는지 검사한다. `npm run test:pc-scenes -- --sanitize --ride`는 로컬 게임으로 시청에서 서울역까지 10단계를 진행하고 변환한 좌표와 요금, 보상을 대조한다. 실제 언리얼 에디터에서도 입구 안팎, 승강장 문틈, 움직이는 안내판, 승객의 발과 하차 위치를 점검한다.

### From street to train

The original `public/metro` controls the clock, ticket, fare, transfers, doors, stops, passengers and movement. Keep the same resident and wallet. A new station or name change uses the original hall and displays without a second route table.

- Only a PC connection negotiating `SCN1` receives scene data. Send visible transforms and reuse unchanged geometry and sign faces for the session. Nearby passengers reuse street clothing, gait and expression paths.
- Keep the exterior at a street entrance. Prefetch platform and carriage structures but draw only visible parts. Keep the exterior until a structural draw is registered. Signs and passenger shadows alone do not qualify. The original service controls when alighting becomes possible.
- Split long tracks between stations at quad boundaries, up to 30,720 vertices per segment. Each segment fits within 2 MiB including both windings. Send nearby segments first and retain the source positions and lighting.
- Transfer only pixels from the game's detached station signs. Do not transmit a personal screen, browser document, file path or shader source. Remove temporary scene resources on disconnect.

`npm run test:pc-scenes` checks moving doors, waiting through a long stop and invalid inputs. `npm run test:pc-scenes -- --sanitize --ride` exercises ten stages from City Hall to Seoul Station in the local game, checking transforms, fare and rewards. Inspect the street entrance, door clearance, moving signs, feet and arrival position in Unreal as a separate test.

## Street fixtures

### 정류장과 가로등

가로등과 정류장은 도로와 보행자 배치를 따르는 시설이다. 웹에 원본이 바뀌면 같은 자료에서 PC 에셋을 다시 만든다.

- `src/props/streetlights.js`의 팔 길이와 등기구 배치, `src/props/bus-stops.js`의 지붕, 벤치, 유리와 표지 면을 함께 쓴다. 제작 시 브라우저에서 원본 표지 셰이더로 바탕 그림을 굽는다. 정밀 모델에는 유리 클램프, 안전띠, 벤치 이음새와 조명 덮개를 더한다. 나사나 덮개가 보행 충돌이나 승차 판정을 바꾸지 않는다.
- 설치된 `fixtures/bus-canopy`와 `fixtures/campus-led`를 양쪽이 쓸 수 있을 때 `STR1`이 원본의 현재 위치와 회전, 조명 위치와 밝기를 보낸다. 정류장 두 점과 캠퍼스등의 중앙 조명을 주변 가로등과 함께 관리한다. 간격과 광량은 게임 추정값이다. 원본에 없는 도로변 정류장을 새로 배치하지 않는다.
- `SGN1`은 표시 중인 `bus-boards`가 실제 사용하는 글자와 색만 골라 작은 글자판에 담는다. 홀이나 객차가 시점을 가져가면 기존 지하철 장면으로 넘긴다. 글자판을 재구성해도 간판 전체나 개인 화면을 복제하지 않는다. 정류소 자료의 출처는 웹과 같다. `public/props-ext/bus-boards.js`에 명시한 Overture 경유 OpenStreetMap 자료의 ODbL 표시를 유지한다.
- `npm run pc:art -- fixtures/bus-canopy --detail`로 편집용 GLB와 등록 양식을 꺼낸다. `fixtures/campus-led`, `fixtures/street-led`, `fixtures/alley-led`도 지원한다. 원본의 축과 크기, 기준점을 유지하고 새 GLB를 `out/pc/actors/ultra/fixtures/bus-canopy.glb`에 둔다. 기여자와 권리를 적은 양식을 `tools/pc/variants.json`에 추가한다. 언리얼의 정적 메시를 쓸 때는 `tools/pc/unreal-variants.json`에 `package` 경로를 포함해 등록한다. `npm run pc:sync -- --target unreal`로 다시 준비한다. 이때 GLB가 없어도 기본 모델과 도구가 만든 상세 모델을 둘 다 쓸 수 있다.
- `npm run test:pc-stops`로 웹 브라우저 없이 호환성과 오류 처리를 검사한다. `npm run test:pc-stops -- --sanitize --art --visit`은 Playwright Chromium이 필요하다. 지붕 양쪽의 조명과 표지, 글자, 캠퍼스의 두 팔을 확인한다. UE 에디터에서도 새 팩과 이전 팩의 전환, 낮과 밤의 유리 반사, 버스 승하차와 표지 방향을 확인한다.

### Bus stops and street lighting

Derive PC models from the original game when the road or pavement layout changes.

- Share arm length and lamp placement in `src/props/streetlights.js` and roof, seat, glazing and board surfaces in `src/props/bus-stops.js`. Bake the original panel shader during production. The detail model adds glass clips, visibility stripes, seat joints and lamp fittings. Decorative parts do not participate in collisions or boarding.
- With both `fixtures/bus-canopy` and `fixtures/campus-led` installed, negotiate `STR1` for current placement, orientation and light output. Two roof lights per shelter and a central source per campus pole share the nearby light pool. Spacing and light levels are estimates. Keep the original game in charge of placement.
- `SGN1` packs just the characters and colours in the visible `bus-boards` batch. Hand off to the station or carriage when the original camera changes. Never transmit the full sign atlas or a personal screen. Retain the ODbL attribution for OpenStreetMap via Overture as documented in `public/props-ext/bus-boards.js`.
- Use `npm run pc:art -- fixtures/bus-canopy --detail` for an editable GLB and registration template. The same command accepts `fixtures/campus-led`, `fixtures/street-led` and `fixtures/alley-led`. Keep the axes, bounds and pivot. Save art as `out/pc/actors/ultra/fixtures/bus-canopy.glb`. Fill in credit and licence and add the entry in `tools/pc/variants.json`. For a native static mesh include the `package` path in `tools/pc/unreal-variants.json`. Run `npm run pc:sync -- --target unreal`. The generated detail and base remain available without a custom GLB.
- `npm run test:pc-stops` checks compatibility and rejection cases without a browser. `npm run test:pc-stops -- --sanitize --art --visit` checks both roof lights, the board, glyphs and the campus arms with Playwright Chromium. Inspect old and new packs, glass in daylight and at night, boarding and sign orientation in Unreal separately.

### 상점 간판

`tools/pc/world/visits.mjs`는 지역 표본을 만들 때 원작의 `planChunkSigns`가 선택한 간판을 그린다. 상호, 서체, 보조 문구와 설치 위치는 원작을 따른다. 모양, 노후도와 조명은 추정값이다. `Regions/<x>_<z>.ksg`에는 이 타일의 입체 면과 글자 마스크만 들어간다. `Index.json`의 `signs`는 파일의 SHA-256 값이며 파일이 없으면 `null`이다. 기존 지형과 충돌, 상점 내부 업종 정보는 유지한다.

처음에는 Playwright Chromium으로 로컬 사전 `out/pc-sync/signs.kgd`를 만든다. 설치 경로가 다르면 `CHROME_PATH`를 지정한다. 플레이 중에는 지역 작업자가 필요할 때 사전을 한 번 읽고 가까운 타일의 글자만 푼다. 다른 빌드 폴더의 사전은 `KOOP_SIGN_BOOK`으로 지정한다. 사전이 없거나 오래되면 기존 상점을 유지한다. 표현할 수 없는 글자가 있으면 해당 간판을 통째로 생략한다. 글꼴 설치를 바꾼 뒤에는 `KOOP_REBUILD=1`로 표본을 다시 만든다.

사전은 기기별 로컬 캐시다. 원작의 [일곱 서체와 아이콘](../public/data/sign-fonts/OFL.txt)은 SIL OFL 1.1을 따른다. 기본 글꼴은 기기에 따라 다르다. 사전과 시스템 글꼴 파일은 배포물에서 제외한다. 타일을 배포하기 전에 대체 글꼴과 상호별 권리를 확인하고 [출처](../NOTICE)를 유지한다. `node tests/pc-signs.mjs`는 브라우저 없이 실행한다. `--paint --country --visit`을 추가하면 글꼴, 17개 지역 표본, 이탈과 재방문을 검사한다.

### Shop signs

During inspection builds, `tools/pc/world/visits.mjs` draws the signs selected by the game's `planChunkSigns`. The game supplies the shop name, typeface, secondary line and mount. Construction, weathering and light output are estimates. `Regions/<x>_<z>.ksg` contains only this tile's sign geometry and masks. The `signs` field in `Index.json` holds its SHA-256 digest or `null` for an absent file. Existing terrain, collisions and shop interiors are unchanged.

The initial bake uses Playwright Chromium to make a private `out/pc-sync/signs.kgd` cache. Set `CHROME_PATH` for a custom executable. Each live region worker reads the compressed book once on demand and inflates just the glyphs needed by a near tile. Use `KOOP_SIGN_BOOK` for a book in another build folder. Missing or stale books leave the existing shops in place. Live play omits an entire board if a character is unavailable. Rebuild visits with `KOOP_REBUILD=1` after changing installed fonts.

Keep the book and system font files out of distribution. The game's [seven lettering and icon subsets](../public/data/sign-fonts/OFL.txt) use SIL OFL 1.1. The default face varies by computer. Review fallback font and sign rights before distributing tiles and preserve [attribution](../NOTICE). Run `node tests/pc-signs.mjs` without a browser. Add `--paint --country --visit` to check the original fonts, all 17 sample areas, departure and return.

## PC detail

### PC에서 더 멀리 내다보기

`npm run pc:dev -- --slot busan --profile ultra`처럼 실행한다. 이동 전용 실행은 `--direct`를 더한다. 개발용 웹 화면만 여는 `--web`에는 이 옵션이 없다. 일반 웹에는 아래 예측기나 고사양 에셋을 보내지 않는다. `shared`는 양쪽 결과를 대조할 때 쓰는 원래 설정이다.

`auto`는 메모리 48 GiB 이상과 CPU 스레드 16개 이상에서 `ultra`, 24 GiB 이상과 스레드 8개 이상에서 `full`, 그 아래에서 `mini`로 시작한다. 하드웨어 성능 보장이 아니다. 언리얼 해상도, 그림자와 반사 품질은 따로 조절한다. 가로등과 차량 광원 범위는 미터 단위이며 언리얼에서 `r.KOOP.StreetLightDistance`, `r.KOOP.VehicleLightDistance`로 다시 조절할 수 있다.

시민 슬롯은 일과와 통행 수요를 처리하는 상한이다. 일반 교통량은 승용차와 오토바이의 후보 수에만 적용한다. 버스 운행, 긴급 출동, 배달 업무, 퀘스트, 임금과 소지금 규칙은 같다. 보행자의 최근 이동으로 차선을 가로지를 시점을 추정한다. 운전자는 같은 높이와 도로 구간에서만 추가 감속한다. 실제 이동, 제동, 신호는 공통 코드가 담당한다. 따라서 근처의 차와 사람이 완전히 같은 궤적을 따르지는 않는다. 저장 칸을 바꾸거나 새 인물 명부를 만들 필요가 없다.

PC가 켜 둔 예측 기능은 게임에서 쓰는 `sampleEdgeAt`과 `ownOff`를 받는다. 굽은 길에서는 현재 차선의 폭과 방향을 따라 차의 앞뒤가 지나갈 시간을 계산한다. 경사로는 해당 위치의 교량 높이를 쓴다. 다른 길까지 미리 고르지 않는다. 보행자는 가까운 차와 경로가 겹칠 때만 잠깐 고개를 돌린다. 대화, 인사와 횡단보도 동작을 우선하며 시민이나 저장 파일의 상태를 변경하지 않는다. `npm run test:pc-detail`로 양방향 접근, 인접 차로, 고가와 지하, 인물 교체를 확인한다.

| 설정 / Profile | 주요 시민 / Residents | 보행자 기본 한도 / Walkers | 일반 차량 / Traffic | 경로 탐색 시간 / Search slice | 예측 / Look ahead | 가로등, 차량 / Lights |
|---|---:|---:|---:|---:|---:|---:|
| shared | 14 | 40 | 1x | 1.5 ms | 0 s | 120, 52 m |
| mini | 18 | 50 | 1.25x | 2 ms | 2 s | 120, 52 m |
| full | 28 | 80 | 2x | 3 ms | 3 s | 200, 92 m |
| ultra | 56 | 160 | 3x | 5 ms | 4 s | 320, 150 m |

### PC simulation detail

Run `npm run pc:dev -- --slot busan --profile ultra`. Add `--direct` for movement without the local browser. The standalone `--web` client always uses its original settings. The public site never imports the predictor or PC artwork. Use `shared` for a reference replay.

`auto` starts at `ultra` with at least 48 GiB and 16 available CPU threads, `full` with 24 GiB and eight threads and `mini` otherwise. These starting points imply no frame-rate guarantee. Adjust UE resolution, shadows and reflections separately. To override the local light radii in metres, change `r.KOOP.StreetLightDistance` and `r.KOOP.VehicleLightDistance`.

Extra slots accommodate actual commuter and foot traffic demand. Only ordinary car and motorbike pools grow. Bus service, emergency vehicles, delivery jobs, quests, wages and wallets retain their shared rules. A driver can slow earlier for a pedestrian likely to cross the lane on this road and deck. The common code remains responsible for motion, braking and signals. Local trajectories can diverge without forking the roster or changing the save format.

PC prediction receives the game's own `sampleEdgeAt` and `ownOff`. It estimates when both ends of the car will pass along a curved lane. On a ramp it uses the deck height at the encounter. It never chooses a future road. A walker can glance at a nearby approaching vehicle when their paths intersect. Conversations, greetings and crossing gestures take priority. The glance is local to the displayed pose. Run `npm run test:pc-detail` for crossings from either side, adjacent lanes, stacked roads and actor reuse.

```sh
npm run test:pc-detail
node tools/pc/world/test-city.mjs --profile ultra --place busan
node tools/pc/world/test-city.mjs --profile full --all
```

## Scenery

### 멀리 보이는 지형과 도시

언리얼 개발판의 `pc:link`와 `pc:drive`는 실행 중인 게임의 위치와 시선 방향으로 다음 구역의 우선순위를 정한다. `pc:dev`도 이 경로를 사용한다. `--radius`는 가장 가까운 단계의 반경이다. 기본값은 1 km이다. 한 구역은 1 km 정사각형이며 아래 반경은 동서와 남북에 각각 적용한다. 중심 구역은 항상 포함한다.

| 설정 / Profile | 지형만 표시 / Terrain only | 지형과 윤곽 / Vista | 건물과 도로 / District | 상세 거리 / Streets |
|---|---:|---:|---:|---:|
| shared | 꺼짐 / off | 꺼짐 / off | 꺼짐 / off | --radius |
| mini | 12 km | 4 km | 2 km | --radius |
| full | 16 km | 8 km | 3 km | --radius |
| ultra | 20 km | 12 km | 5 km | --radius |

- 먼 산은 서울 100 m 지형과 전국 개요를 읽는다. 서울의 원경 건물은 웹과 같은 위치, 방향, 크기, 색을 쓴다. 큰 랜드마크는 설치된 팩에서 찾는다. 기존 원경 자료가 없는 지역은 원본 게임의 도로와 랜드마크 배제 규칙을 거친 건물에서 높은 건물과 큰 건물을 골라 윤곽을 표시한다. 원경 지형, 건물 윤곽, 색과 창문 배치는 추정이다.
- 원경 표고를 미리 받으려면 저장소에서 `node tools/pc/world/prepare-horizon.mjs --country --download`를 실행한다. `--country`를 빼면 17개 검수 지역 주변만 받는다. 다시 실행하면 검증된 파일은 건너뛴다. `--download`를 빼면 로컬 검사만 한다. 게임은 네트워크 요청 없이 `out/pc-sync/terrain`에서 원작과 같은 Terrarium 줌 10 타일을 읽는다. 파일이 없으면 전국 2 km 개요를 유지하고, 지형 조각이 있는 곳에는 기존 30 m 표고를 우선 적용한다. 이미 표시 중인 지역은 벗어났다가 다시 불러올 때 갱신된다.
- [AWS 공개 지형 자료](https://registry.opendata.aws/terrain-tiles/)의 Mapzen Terrain Tiles를 사용한다. SRTM, GMTED2010은 미국 지질조사국, ETOPO1은 미국 해양대기청 제공이다. 각 표고 파일 옆에 원본 주소, 취득일과 [출처 표기 안내](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)를 보관한다. 40 m 지표 분류와 해역 판정은 원작의 ESA WorldCover 2021 기반 자료(CC BY 4.0)를 쓴다.
- 지형만 표시하는 외곽은 원래 100 m 지형에서 높이, 법선, 색과 해안 정보를 가져온다. 완만한 곳에서는 일부 점만 쓰고 지형이 급변하는 곳과 해안은 더 세밀하게 잇는다. 검수 장면은 중심 다섯 칸까지 건물과 지형을 함께 넣고 스무 칸까지 지형을 잇는다. 실시간 외곽은 타일 중심이 바뀔 때만 다시 만든다. 한 칸 이동 시 새 원경이 도착할 때까지 한 줄을 겹쳐 표시한다. 고공이나 날씨가 맑은 곳에서는 최종 경계가 보일 수 있다.
- `node tests/pc-relief.mjs --loaded`로 준비된 표고와 원작을 대조하고, `node tests/pc-vista.mjs --worker`로 배경 로딩 순서와 이탈 시 정리를 검사한다. `node tests/pc-horizon.mjs --atlas out/pc-ue/Unreal`은 검수 지역의 10 m와 100 m 경계, 건물, 바다를 확인한다.
- 중간 단계는 웹의 `chunk-worker.js`에 같은 지형, 도로, 건물 데이터를 건넨다. 지형 경계와 수변 삼각형을 보호하고 수면과 수심 채널을 보존한다. 전체 지형과 개요의 해상도가 다르므로 단계 변경 시 산의 윤곽이 달라질 수 있다.
- 이웃이 고해상도로 바뀌면 `KoopEdges.h`가 맞닿은 개요 지형에만 세밀한 경계점을 추가한다. 모서리를 공유하는 최대 네 구역은 같은 꼭짓점을 쓴다. 이웃을 비우면 보관한 원본에서 다시 만든다. 물, 도로와 건물에는 이 보정을 적용하지 않는다.
- `npm run test:pc-scenery -- --sweep --sanitize`는 산지, 해안과 도심 30곳에서 이웃 여덟 방향의 256가지 조합을 확인한다. 접합 후 높이, 삼각형의 방향과 면적, 해제 후 원본 복원을 검사한다. 측정 범위는 실제로 검사한 경계에 한한다.
- `r.KOOP.ReliefTransition` 기본값 1은 도로, 건물과 수면이 없는 원거리 지형의 높이 차가 12 m 이상일 때 한 묶음씩 0.6초 동안 보간한다. 근접, 급한 구역 교체나 위치 이동 시 상세 지형을 즉시 표시한다. 0은 보간을 끄고, 2는 `KOOP_RELIEF`에 생략 사유와 프레임별 시간을 기록한다. `KOOP_HORIZON`은 외곽의 삼각형 수와 읽기, 등록 시간을 남긴다. `node tests/pc-relief-blend.mjs --country --motion`은 원작 이동과 독립 C++ 검사다. GPU 시간은 별도로 측정한다.
- `Horizon`, `Vista`, `District`, `Regions`는 매 실행의 임시 폴더다. 완성된 상위 단계가 하위 단계를 대체한다. 새 세션에 이전 파일을 복사하지 않는다. 이 자료는 렌더링 전용이다. 게임의 이동 가능 영역이나 충돌, NPC와 생활 기록은 원래 게임이 결정한다.
- `npm run test:pc-scenery -- --country`로 여섯 지점과 서울에서 제주로의 전환을 검사한다. C++ 판독기와 원본을 확인하는 검사다. 언리얼 편집기에서 실내 출입, 비행, 실제 화면과 프레임 시간도 따로 검토한다.

### Distant terrain and districts

In Unreal Development sessions, `pc:link` and `pc:drive` prioritise streaming by the player's location and view direction. `pc:dev` uses these paths too. The table above gives square radii on each axis in 1 km tiles. The centre is always included. `--radius` sets the street radius and defaults to 1 km.

- Start with the 100 m Seoul relief and national overview. Use the web skyline's transforms and colours in Seoul. Large landmarks come from installed models. Where there is no baked skyline, select tall and prominent buildings after the game's road and landmark exclusions. Distant terrain, building silhouettes, colours and window layouts are estimates.
- To prepare elevation offline, run `node tools/pc/world/prepare-horizon.mjs --country --download` from the repository. Omit `--country` to cover just the 17 inspection areas. Reruns skip verified files. Omit `--download` for a local check only. The game reads the same Terrarium zoom 10 samples from `out/pc-sync/terrain` without network requests. Missing tiles fall back to the national 2 km overview. Existing 30 m elevation patches take precedence where available. Resident scenery updates after eviction and a revisit.
- Mapzen Terrain Tiles come from [AWS Open Data](https://registry.opendata.aws/terrain-tiles/). SRTM and GMTED2010 are courtesy of the U.S. Geological Survey. ETOPO1 comes from the National Oceanic and Atmospheric Administration. Each elevation tile has a local receipt with its source URL, access date and [attribution guidance](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The game supplies 40 m land cover and marine classification derived from ESA WorldCover 2021 (CC BY 4.0).
- The outer surface takes its elevations, normals, colours and coastal masks from the existing 100 m terrain. It retains extra samples at the shore and on sharp slopes. The inspection scenes include buildings within five tiles of the centre and terrain out to twenty. Live play rebuilds the outer surface only on a change of centre tile. A one-tile overlap covers the wait after a single step. High or clear views may still reveal the outer limit.
- Run `node tests/pc-relief.mjs --loaded` to compare prepared elevations with the game and `node tests/pc-vista.mjs --worker` to test background priority and eviction. Run `node tests/pc-horizon.mjs --atlas out/pc-ue/Unreal` for the 10 m and 100 m joins, buildings and sea in the inspection regions.
- The middle pass uses the original `chunk-worker.js`, buildings, roads and ground. Keep boundary and shoreline vertices, the water surface and depth channels. Silhouettes may shift when switching from coarse relief to the measured grid.
- When a neighbour streams in at higher resolution, `KoopEdges.h` adds the matching edge samples to the adjacent relief only. Up to four tiles agree on each corner. Rebuild from the original grid on eviction. Water, roads and buildings keep their own meshes.
- Run `npm run test:pc-scenery -- --sweep --sanitize` to check 256 neighbourhoods at each of 30 coastal, mountain and city sites. Check the shared heights, winding, nonzero area and restoration after eviction. Results cover only the sampled boundaries.
- At its default of 1, `r.KOOP.ReliefTransition` blends one group of distant tiles over 0.6 seconds for height changes of at least 12 m on terrain clear of buildings, roads and water meshes. A nearby arrival, higher priority replacement or centre change finishes the transition immediately. Use 0 to disable and 2 to log skips and frame costs under `KOOP_RELIEF`. `KOOP_HORIZON` reports outer triangle counts and read and registration time. Run `node tests/pc-relief-blend.mjs --country --motion` for original movement and standalone C++ checks. Measure GPU times separately.
- Each session owns temporary `Horizon`, `Vista`, `District` and `Regions` folders. A complete higher tier replaces the earlier mesh. Never copy these caches across sessions. The game owns travel limits, collision, residents and life records. These meshes are visual only.
- Run `npm run test:pc-scenery -- --country` for six sites and a transfer from Seoul to Jeju. This checks the data and C++ reader. Review interiors, flight, image quality and frame time separately in Unreal.

<a id="resident-day-replay"></a>

## 시민 하루 재생 / Resident day replay

개발용 규칙 폴더에서도 서울과 지역 명부의 가상 시민을 조회할 수 있다. 한 권역에서 같은 시민을 선택해 현재 활동, 수면 여부, 에너지, 포만감, 사회적 욕구, 즐거움을 확인한다. 하루는 한국 시각 자정부터 30분 간격이다. 플레이어의 몸, 지갑, 이동과 근무 기록은 바뀌지 않는다.

- `simulation` 폴더나 저장소 루트에서 Node 22로 아래 명령을 실행한다. 첫 결과의 `areas`에서 권역의 `key`와 `example.id`를 고른다. 두 번째 입력에 `id`를 생략하면 해당 권역의 첫 시민을 조회한다.
- 이 명부는 게임이 만든 표본이다. 서울 인구 모형의 익명 표본, 사용자가 만든 인물, 인구 격자에서 복원하는 시민과 구분한다. 해당 자료나 실시간 상태를 오프라인 묶음에서 읽지 않는다.

The offline developer bundle can replay the national cast from the same roster, dates and routines as the live session. With Node 22, run these commands from the repository root or the staged `simulation` directory. Pick an area key and its `example.id` from the first result. Omitting `id` selects the first character there. Each half hour from KST midnight shows activity, sleep, energy, satiety, social contact and enjoyment. These synthetic templates are separate from anonymous Seoul population samples, custom characters and census cells. The query leaves residents, wallets and progress untouched.

```sh
node tools/pc/world/roster.mjs < tools/pc/beon.json
printf '%s\n' '{"schema":1,"world":"seoulworld-rpg","area":"seoul","utcMs":1797305400000}' | node tools/pc/world/roster.mjs --day
```

원본 및 가공 / Credits. KO-OP uses regional distributions and synthetic profiles derived from [NVIDIA Nemotron-Personas-Korea](https://huggingface.co/datasets/nvidia/Nemotron-Personas-Korea) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Commands

Windows에서도 `npm run pc:sync`와 PC 검사를 그대로 실행한다. Python 실행 파일은 Windows에서 `python`, Linux와 macOS에서 `python3`으로 찾는다. 가상 환경이나 별도 설치본은 `PYTHON`에 실행 파일의 전체 경로를 지정한다. 공백이 있는 경로도 그대로 사용한다.

The PC build, archive, editor checks and local server use the same Python selector. It uses `python` on Windows and `python3` on Linux and macOS. Set `PYTHON` to the full path of a virtual environment or another Python executable, including spaces if needed.

루트에서 Node 22, Python 3.9 이상, C++17 이상, Playwright Chromium으로 실행한다. Node에서 C++ 도구를 호출할 때는 C++20을 지원하는 `c++` 또는 `CXX`가 필요하다. 로컬 서비스는 Python 표준 라이브러리를 사용한다. 대규모 팩과 전국 순회는 수동 검사로 둔다.

Run at the repository root with Node 22, Python 3.9+, a C++ compiler and Playwright Chromium. Use C++17 for the portable reader and a C++20-capable `c++` or `CXX` for the Node harness. The local service uses the Python standard library. Large packs and exhaustive surveys are manual.

```sh
npm ci
npm run test:clients
npm run test:pc-world
npm run pc:world
npm run pc:world:check
npm run pc:world:play
node tools/pc/python.mjs tools/pc/world/archive.py release
node tools/pc/world/nation.mjs < tools/pc/beon.json
node tools/pc/world/survey.mjs
node tools/pc/world/region.mjs 35.1578 129.0592
```

- `pc:world`는 새 배포 빌드의 모든 파일을 `out/pc-world/World.zip`으로 묶고 바이트 단위로 대조한다. `release`는 원본 주소, 시작 도구와 고지를 포함하는 `KO-OP-Korea.zip`을 만든다. `pc:world:check -- --capture out/pc-capture`로 게임의 임시 검증 세션에서만 화면과 이진 입력을 남긴다. 다른 사람의 저장 기록이나 채팅을 입력하지 않는다.
- `pc:world` packages a fresh release build under `out/pc-world/World.zip` and compares each file byte for byte. `release` writes `KO-OP-Korea.zip` including source reference, launcher and notices. Use `pc:world:check -- --capture out/pc-capture` with npm run to preserve frames and screenshots only from the temporary test session. Never supply another person's records or chat.

```sh
npm run pc:atlas
npm run test:unreal
npm run pc:archive -- Unreal
python3 apps/unreal/BuildTools/prepare.py doctor
python3 apps/unreal/BuildTools/prepare.py build
python3 apps/unreal/BuildTools/prepare.py bake
python3 apps/unreal/BuildTools/prepare.py visit --place jeju --period evening
npm run pc:link -- --editor "$UE_ROOT/Engine/Binaries/Linux/UnrealEditor"
```

컴퓨터별 명령과 변환 도구, 메모리 선택, 지도 및 에셋의 확인 범위는 [언리얼 안내](../apps/unreal/README.md#korea)에 있다. 운영 웹은 이 도구와 생성물을 가져오지 않는다.

The [Unreal guide](../apps/unreal/README.md#korea) covers platform commands, art conversion, memory profiles, map and asset coverage. The live web client never imports these tools or outputs.
