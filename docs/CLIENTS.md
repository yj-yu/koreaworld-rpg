# 한국 시뮬레이션의 웹과 PC 개발 계획 / Web and PC client plan

[한국어](#한국어) | [English](#english) | [도구 / Tools](#tools)

## 한국어

### 한 사람의 하루를 어디서든 이어 간다

번동에서 시민 한 명이 다리를 건너 점심을 산다. 휴대폰에서는 지도를 열고 그 사람을 따라간다. PC에서는 창문 너머로 식당 주방이 보이고, 지나가는 버스의 물보라가 인도에 닿는다. 옆 모니터에는 동네의 상권과 가계 지출이 함께 보인다. 두 화면에서 누가 어느 가게에서 얼마를 썼는지, 언제 다리를 건넜는지, 주인과의 관계가 어떻게 변했는지는 같다. 이것이 두 판의 출시 기준이다.

**[전환 범위는 게임 전체다](PC-WORLD.md#한국어)**. [웹 게임과 기존 앱](../apps/README.md), [전국 로컬 검증판](../tools/pc/world/README.md)은 원래 게임을 실행한다. [Godot 검증판](../tools/pc/README.md)은 번동에서 독립 조작과 모델 교체를 검증한다. [언리얼 5 C++ 프로젝트](../apps/unreal/README.md#korea)는 17개 시도 검증 장면과 전국 지도, 실내, 교통, 인물 상태를 원본 세션에서 읽는 개발 경로를 제공한다. 실제 에디터에서 빌드하고 검증해야 한다. [제작 도구](#tools)와 [오프라인 인물 기록](#life)은 여정 도장과 별도로 쓴다. 전체 저장 동기화, 모든 조작의 독립 실행과 Steam 출시는 단계별로 검증한다.

### 기능을 추가하는 사람의 판단 기준

**전환 대상은 게임 전체다.** 번동 한 구역은 같은 입력을 비교할 고정 시험 장소다. 서울과 다른 지역, 이동 수단, 시민 생활, 경제와 행정, 집과 소지품, 관계, 여행과 도전, 온라인 기능을 모두 전환 대상에 둔다. 장소 한 곳이나 미니게임 하나가 작동해도 전체 기능 호환으로 집계하지 않는다. 기능마다 원래 규칙과 필요한 데이터, 저장 소유자, 실제로 동작하는 클라이언트를 구분해 확인한다.

| 변경 | 공통으로 구현할 것 | 판마다 자유롭게 만들 것 |
|---|---|---|
| 상점 문을 연다 | 영업시간, 출입 가능 여부, 좌표, 재고, 가격, 결제와 영수증 | 웹의 짧은 메뉴, PC의 실제 문과 진열대, 계산 애니메이션 |
| 새 시민을 만난다 | 고유 ID, 이동과 약속, 직업, 관계와 기억 | 군중 수 표현, 얼굴과 시선, 보행과 옷감, 대화창 구성 |
| 비가 와서 산책로가 잠긴다 | 높이 기준, 수위와 통행 차단, 우회와 피해 비용 | 물결, 흙탕물, 젖은 표면, 반사, 입체 음향 |
| 고해상도 건물로 바꾼다 | 부지, 층, 출입구, 계단, 상호작용 지점, 충돌과 경로 | 창호 깊이, 재료, 실내 가구, 야간 조명, 원거리 대체 모델 |

1. **결과를 바꾸는가?** 그렇다면 공통 규칙과 데이터로 먼저 만든다. 웹에서 실내를 다 그릴 수 없어도 같은 방 ID와 들어가기, 일하기, 구매 명령을 쓸 수 있게 한다. PC에서 먼저 실험하는 기능은 실험 월드에 두고 공유 상태로 보내기 전에 공통 명령으로 승격한다.
2. **PC에서만 보이는가?** 그렇다면 PC 패키지에서 독립적으로 만든다. 웹의 3D 모델 크기, 화면 구성, 그리기 횟수와 시야거리 상한을 PC에 복사하지 않는다. 반대로 브라우저가 PC 목록, 고해상도 팩, 엔진, SDK, 사전 로딩 코드나 확인용 요청을 받지 않게 한다.
3. **원래 데이터가 없는가?** 원출처, 이용 조건, 기준일과 추정 여부를 기록한다. 창 안의 추정 인테리어는 실측 정보로 취급하지 않는다. 모델을 못 불러와도 시민과 충돌, 통행, 돈은 사라지지 않는다.

### 시스템 경계와 저장 설계

[공용 월드와 로컬 생활](SHARED-WORLD.md#한국어)에서 기기별 저장, 참여 동의, 서버가 멈춘 동안의 처리, 시민과 거시 모형의 연결을 설명한다.

- `world.json`의 `seoulworld-rpg`, 저장 네임스페이스, 여권 키와 방 접두사를 유지한다. 파일명, 메시 인덱스, 엔진 액터 주소를 시민이나 건물의 영구 ID로 쓰지 않는다. 장소의 ID, 자산의 ID, 배치 인스턴스의 ID를 구분한다.
- 공통 시뮬레이션은 기존 JS 모듈에서 시작한다. 웹의 로컬 실행을 유지한다. PC에서는 독립 프로세스로 먼저 시험하고 온라인에서는 같은 규칙을 서버에서 실행한다. 클라이언트는 관심 지역의 스냅샷을 받고 이후 순서가 붙은 변경만 구독한다. 매 프레임 전국을 전송하지 않는다. 기존 [NationSim](research/NATION-SIM-GPU.md) 피드의 활동 코드와 시간 축은 별도 변환기로 연결한다.
- 명령에는 월드, 행위자, 고유 요청 ID, 예상 리비전, 종류와 인자를 둔다. 권한과 거리, 잔액은 공통 실행기가 확인한다. 한 번의 구매를 재전송해도 한 번만 차감한다. 결과에는 확정 틱, 새 리비전, 변경 개체와 이벤트를 담는다. 중간 순번이 비면 마지막 확인 지점부터 다시 받고, 이력이 없으면 전체 관심 구역을 다시 읽는다. 카메라 이동, 렌더링 프레임이나 화질 선택이 난수 소비와 경제 틱을 바꾸지 않는다.
- 시각은 UTC 밀리초와 게임 시계의 대응을 저장한다. 일정, 공휴일, 급여일은 한국 시각으로 판정한다. 금액은 원 단위 정수로 결제한다. 모형 추정 지표는 표시할 때만 반올림한다. 온라인의 민감한 거래는 서버가 확정한다. 오프라인 분기는 명시적으로 선택하고 동시 수정한 지갑을 합산하지 않는다.
- 저장에는 스키마, 규칙 버전, 데이터 리비전, 시드, 틱, 개체 ID와 미처리 명령을 보존한다. 새 판은 이전 판을 복사해 이관한 뒤 검증하고 원본은 복구용으로 보관한다. 모르는 필수 필드는 덮어쓰지 않는다. 그래픽 선택과 창 배치는 기기 설정에 둔다. Steam Cloud는 전달 수단이다. 충돌 시 양쪽 시각과 진행 상황을 보여 주고 원본 두 개를 남긴다. 기존 여정 코드는 `koreaCityStamps`를 다룬다. 개발용 인물 변환기는 독립 파일을 쓴다.
- 지리 기준은 `public/chunks/manifest.json`의 원점, 미터 단위 동쪽 X, 위 Y, 남쪽 Z다. 지형 1 km, 월드 청크 500 m를 구분한다. PC 타일은 기준점에 대한 지역 좌표로 저장한다. 북쪽을 Unreal +X로 잡으면 지역 좌표는 cm 단위 `(-z, x, y) * 100`이다. glTF 가져오기가 이미 축과 단위를 바꿨다면 중복 변환을 피하고 북쪽, 동쪽, 수직 표본과 면 방향으로 확인한다.

### 에셋을 한 벌씩 높이는 방법

기본은 기존 웹 GLB다. PC는 가까운 곳에서 `ultra → detail → base` 순으로 가능한 모델을 고른다. 먼 곳은 기본형이나 구역 묶음을 쓴다. 신규 웹 모델은 목록을 다시 만들면 자동 등록된다. 선택 팩이 없으면 추가 작업이 없다. 현재 키는 `public/` 아래 상대 경로에서 `.glb`를 뺀 값이다. 기본 파일을 옮기기 전 키의 이관과 기존 배치 참조를 먼저 처리한다.

- PC 제작 원본과 선택 팩은 별도 저장소나 빌드 보관소에서 관리한다. 웹에는 승인된 경량 결과만 들어간다. 기본을 확대해 고급으로 표시하지 않는다. 등 하나도 근경에서는 렌즈 굴곡, 방수 실링, 체결부와 야간 발광을 따로 다듬는다. 제작 우선순위는 화면 점유 면적, 방문 빈도, 상호작용 시간과 시민 생활에 주는 가치를 함께 본다.
- 기본 파일의 해시가 바뀌면 해당 교체본을 재검토한다. 단위, 축, 원점, 외곽, 문과 손잡이 연결점, 물리 형상, 보행 폭을 맞춘다. 도구가 검사하는 범위는 아래에 적었다. 회전 대칭, 출입구, 리깅과 동작은 별도 검사 대상이다. 대용량 다운로드가 실패하면 기존 모델을 유지하고, 준비된 다음 프레임 경계에서 표현만 교환한다. 세이브는 그대로 둔다.
- 역변환은 손실이 있다. 고급 원본을 보관하고 변환 후보를 근경, 원경, 낮, 밤에서 비교한다. 웹 예산을 통과해도 기존보다 무거우면 기본형을 유지할 수 있다. 출처, 표식과 라이선스를 보존하고, 승인 전에는 자동 배포하지 않는다.

### PC 표현과 개발 순서

| 단계 | 작업 | 다음 단계로 넘어갈 조건 |
|---|---|---|
| 0. 기준선 | 현재 웹 빌드, 번동 하천, 동일 카메라와 재생 입력을 보관 | PC 파일과 요청 0건, 웹 성능 예산 준수, 동일 입력의 시민과 경제 결과 일치 |
| 1. 엔진 검증 | Unreal Engine 5의 독립 PC 프로젝트에서 번동 1 km, 다리와 상점 한 곳, 시민 한 명, 아침부터 야간까지 구현 | 권리 검토를 마친 재료로 테스트. 보행, 운전, 비행, 실내 진입, 산책등 교체와 팩 제거 후 재시작을 확인 |
| 2. 한 사람의 하루 | 출근, 점심 결제, 약속, 귀가, 저장과 재접속. 웹에서 시작해 PC에서 이어 하고 반대로 반복 | 같은 시드로 하루를 재생해 명령별 영수증, 동선, 잔액, 관계가 일치. 중복 구매, 연결 단절, 구버전 이관도 시험 |
| 3. 도시 확장 | 한강과 산지, 고층 상권, 지하철, 지방 도시 순으로 지형과 스트리밍 검증 | 타일 경계, 고속 이동, 저용량 디스크, 오래된 팩과 설치 중단에서도 상태 보존. 측정한 병목에 따라 엔진 선택 확정 |
| 4. Steam 시험판 | Windows 패키지, 기본과 고해상도 depot 분리, 선택 다운로드, 입력 장치, 저장 충돌, 오프라인, 언어와 접근성 | Steamworks 등록과 빌드 검토, 외부 시험, 출처 표시와 소스 제공, 버전 되돌리기 검증 후 출시 결정 |

PC에서는 큰 화면을 활용해 인물 추적, 거리 풍경, 가계부와 도시 변화를 동시에 열고 시간을 따라 비교한다. 키보드, 마우스, 패드 전용 조작, 크기 조절, 창 도킹과 시네마 카메라를 지원하는 설계다. 원경에서 골목까지 World Partition과 HLOD, 정적 고밀도 표면에는 Nanite, 실내외 전환에는 Lumen과 가상 그림자를 우선 시험한다. 시민은 가까울 때 시선과 표정, 발 접지, 옷감까지 표현하고 멀어지면 군집으로 그린다. 시각 전용 군중이 거래나 통계를 중복 생성하지 않게 한다.

PC 품질 목표는 확장 가능하게 둔다. 초기 제안은 고급 사양 1440p 60 fps, 최상위 4K 60 fps다. 실측 전에는 권장 사양으로 발표하지 않는다. 실제 GPU별로 원본 해상도, 업스케일, 프레임 생성 여부를 나눠 기록한다. 비 오는 야간, 혼잡한 환승역, 교량 위 비행을 30분 이상 반복하며 CPU/GPU 프레임 시간, 하위 1% FPS, VRAM, 디스크 읽기, 순간 멈춤과 화면 전환을 비교한다. 웹은 기존 [성능 예산](../CLAUDE.md)과 같은 기기의 변경 전후 값을 모두 확인한다.

**출시 전 권리 확인** [코드와 데이터 조건](../LICENSE-DATA.md), [자산별 출처](ASSETS.md), [Unreal 계약](https://www.unrealengine.com/eula/unreal), [Steamworks](https://partner.steamgames.com/doc/store/application)와 최신 배포 조건을 검토한다. AGPL 코드와 CC BY-SA 자산을 Unreal 프로젝트에 바로 합치지 않는다. 별도 프로세스나 파일 변환만으로 권리 문제가 해결되지는 않는다. 필요하면 권리자 추가 허가, 호환 자산의 독립 제작, 호환 엔진 사용을 결정한다. 기술 목록과 재배포 허용 목록을 분리한다. 외부 서비스 키와 비공개 SDK는 저장소에 넣지 않는다.

## English

### Carry a day across clients

A citizen crosses the Ui stream for lunch in Beon-dong. Follow them on a phone map. On PC, see into the kitchen, watch a bus spray the pavement and compare household spending with shop income on another monitor. Identity, time of crossing, the purchase amount, the receipt and the relationship with the shopkeeper must agree.

**[The whole game is in scope](PC-WORLD.md#english).** The [existing desktop shell](../apps/README.md) and [local Korea test](../tools/pc/world/README.md) run the original game. The [Godot preview](../tools/pc/README.md) checks independent controls and asset substitution in Beon. The [Unreal 5 project](../apps/unreal/README.md#korea) stages 17 inspection areas and an experimental link to the original game for travel, interiors, traffic and people. It needs a build and verification in a local editor. Use the [tools](#tools) and [offline character records](#life) separately from journey stamps. Complete save sync, independent controls for every feature and Steam distribution are later milestones.

### Decide where a change belongs

**The whole game is in scope.** Beon is a repeatable test location. Track Seoul and other regions, transport, daily life, the economy and government, homes and inventory, relationships, travel and challenges, and online services. For each feature identify its original rules, data, save owner and working clients. One working scene or activity does not establish game-wide support.

| Change | Shared rules and data | Independent presentation |
|---|---|---|
| Open a shop | Hours, access, location, inventory, prices, payment, receipt | Compact web menu, physical PC door, shelves and checkout animation |
| Meet a citizen | Stable identity, journeys, appointments, work, relationships, memory | Crowd representation, gaze, gait, cloth and dialogue layout |
| Flood a path | Datum, water level, closure, rerouting, costs | Ripples, silt, wet surfaces, reflections, spatial audio |
| Upgrade a building | Parcel, floors, doors, stairs, action anchors, collision, navigation | Window recesses, materials, interiors, lighting and distant substitutes |

1. If a feature affects outcomes, implement it in the shared model first. A simple web view can address the same room and support entering, working and buying. PC experiments can run in a separate world until their actions have shared definitions.
2. PC presentation has its own budgets for meshes, draw calls, visibility, controls and layout. Keep the engine, SDK, pack lists, assets, imports, preloads and even availability probes out of browser delivery.
3. Record source, date, permissions and uncertainty. Mark invented interiors as illustrative. An unavailable mesh cannot remove people, collision, access or money.

### State and protocol design

[Shared world and local lives](SHARED-WORLD.md#english) describes device saves, consent, service downtime and the connection between individual choices and the macro simulation.

- Keep the world ID `seoulworld-rpg`, save namespace, passport key and room prefix from `world.json`. Distinguish persistent place IDs, asset keys and placement IDs. Mesh indices and actor addresses are transient.
- Start with the existing JS modules, local execution on web and a separate process prototype on PC. Run the same rules on a server for shared sessions. Subscribe to a regional snapshot followed by ordered changes. Adapt the activity codes and time scale of the [NationSim feed](research/NATION-SIM-GPU.md) explicitly.
- Each command carries world, actor, request ID, expected revision, action and arguments. Check permissions, distance and balance at the authority. Retrying a purchase must debit once. Return the committed tick, revision, changed entities and events. Replay missing sequence numbers or resubscribe to the region. Camera updates, frame rate and quality never advance random streams or economic time.
- Store the mapping from UTC milliseconds to simulation time. Evaluate calendars and paydays in KST. Settle transactions in integer won and round estimates only for display. The server confirms sensitive online changes. Keep offline branches explicit and never add conflicting wallet balances.
- Version the save schema, rules and data separately. Persist seed, tick, IDs and pending commands. Migrate a copy, verify it, retain the original and refuse unknown required fields. Display settings stay local. Treat Steam Cloud as transport. Preserve both originals on conflict and offer a choice with time and progress. Journey codes carry `koreaCityStamps`. Offline body records use a separate format.
- Use the origin in `public/chunks/manifest.json` and metres east X, up Y, south Z. Distinguish 1 km terrain tiles from 500 m chunks. Subtract the tile anchor before rendering. For Unreal +X north, local centimetres are `(-z, x, y) * 100`. Check cardinal directions, vertical scale and winding. Apply conversions only once if the importer already changes axes or units.

### Progressive art

Regenerate the catalog to include new web GLBs automatically. Choose `ultra → detail → base` nearby and use base or clustered substitutes at distance. Keys currently use the path below `public/` without `.glb`. Migrate keys and placement references before renaming a base file.

Keep masters and optional packs in separate storage. Prioritize visible area, visit frequency, time spent interacting and value to everyday life. Model actual close-up detail such as lens flutes, seals, mounts and emission. Recheck an override when its base hash changes. Verify units, orientation, pivot, bounds, action sockets, collision and clearance. Review rotation, sockets, rigs and animation separately. Keep the current mesh on failed downloads and swap ready visuals at a frame boundary. Retain originals and credits through lossy conversion. Review near, far, day and night results before promotion. A valid candidate can still be too expensive to replace the web base.

### PC presentation and release gates

| Phase | Work | Exit condition |
|---|---|---|
| Baseline | Web build, matching cameras and replay inputs in Beon-dong | No PC files or requests on web, existing budgets met, matching population and economy |
| Engine trial | Independent Unreal Engine 5 project, 1 km area, bridge, store, one citizen, day to night | Rights-cleared inputs, walking, driving, flight, interiors, replacement and restart after pack removal |
| One day | Commute, lunch, appointment, home, save and resume both ways | Receipts, route, balance and relationships match after a day. Test retries, disconnection and migration |
| City scale | Han River, hills, dense retail, subway and a regional city | Preserve state across seams, fast travel, low disk, stale packs and interrupted installs. Confirm engine from measured bottlenecks |
| Steam trial | Windows packaging, base and optional HD depots, controller, accessibility, language, cloud conflicts, offline support | Steamworks onboarding, build review, external trial, credits, source delivery and rollback rehearsed |

Design dockable and scalable PC views of a citizen, street, household ledger and city trends. Support keyboard, mouse, controller and cinematic cameras. Evaluate World Partition, HLOD, Nanite static geometry, Lumen and virtual shadows. Use close facial motion, gaze, planted feet and cloth, then render distant crowds in groups. Cosmetic extras cannot generate duplicate trades or statistics.

Proposed starting targets are 1440p at 60 fps on high settings and 4K at 60 fps on the top tier. Publish specifications only after hardware testing. Report native, upscaled and frame-generated results separately. Loop rainy nights, crowded transfers and fast bridge flights for at least 30 minutes per GPU. Compare CPU/GPU frame times, 1% lows, VRAM, disk reads, stalls and transitions. Check the [web budgets](../CLAUDE.md) and same-device baselines independently.

Before distribution review [code and data licenses](../LICENSE-DATA.md), [asset terms](ASSETS.md), the current [Unreal agreement](https://www.unrealengine.com/eula/unreal) and [Steamworks requirements](https://partner.steamgames.com/doc/store/application). Avoid embedding AGPL code or CC BY-SA assets in an Unreal product without clearance. File conversion and separate processes alone do not establish permission. Consider additional grants, independently authored compatible assets or a compatible engine. Maintain a release allowlist separate from the technical catalog. Keep confidential SDKs and keys out of this repository.

## Tools

저장소 루트에서 [.node-version](../.node-version)의 Node와 `npm ci`를 사용한다. 아래 파일은 개발용이다. `out/`은 Git과 웹 배포에서 제외한다. 기존 게임에 추가 요청이 없다.

Run from the repository root with the Node version in [.node-version](../.node-version) and `npm ci`. These tools are for local development. Generated files under `out/` stay outside Git and web delivery. Nothing runs at web startup.

```sh
npm run pc:beon
npm run test:clients
```

- 첫 명령은 기본과 선택 모델 목록, 번동 지형 GLB, 배치 파일과 소품 모델, 시민과 경제 표본을 준비한다. Blender와 PC 팩 없이도 시작한다. 두 번째 명령은 Chromium에서 웹 모듈을 실행해 평일 아침과 점심, 공휴일, 최저임금 변경의 한국 시각, 활동 표본, 경제 지표를 PC 도구와 대조하고 여정 코드를 왕복한다. Playwright용 Chromium이 없으면 `npx playwright install chromium`을 실행하거나 설치된 브라우저의 실행 경로를 `CHROME_PATH`로 지정한다.
- The first command prepares the catalog, Beon terrain GLB, prop layout and models, plus a citizen and economy sample. It works without Blender or optional packs. The second runs the web modules in Chromium and compares KST, outdoor activity and indicators for a weekday morning, lunch, a holiday and a wage change with the PC tools. It also exchanges journey codes both ways. Use `npx playwright install chromium` or set `CHROME_PATH` to the executable.
- 겨울과 여름의 96개 시점에서 같은 위도와 경도의 태양과 달의 방위각, 고도, 달의 밝은 면 비율을 브라우저와 비교한다. PC는 `src/sun-pos.js`의 값을 읽고 광원과 노출은 각 엔진에서 표현한다.
- For 96 winter and summer instants, compare solar and lunar azimuth, altitude and illuminated fraction to the browser at the same location. PC tools use `src/sun-pos.js`. Lighting and exposure are renderer choices.

### Native development / 네이티브 개발

```sh
# UE5 project / 언리얼 프로젝트
npm run pc:unreal
npm run test:unreal
npm run ue:doctor
npm run pc:archive -- Unreal

# Godot development client / Godot 검증판
npm run pc:native
npm run test:pc-native
npm run pc:play
```

- 강변에서는 같은 `public/journey/skip-core.js`로 던지기 시점과 난수, 이전 최고 기록, 수면 상태를 판정한다. 물과 만나는 위치를 지형에서 구해 화면마다 포물선과 잔물결을 그린다. 로컬 실험은 실제 계정에 보상을 지급하지 않는다.
- Practice uses the same `public/journey/skip-core.js` with release timing, random draw, previous best and water state. Each client draws arcs and ripples between contacts on the sampled surface. The offline experiment awards no account rewards.
- `npm run pc:export -- macOS` 후 `npm run pc:archive -- macOS`로 개발용 ZIP을 만든다. `Windows`와 `Linux`도 각각 만들 수 있다. 공증, 코드 서명, 재배포 허가는 별도로 확인한다. 폴더 전체를 풀고 동봉한 설명서를 따른다.
- After `npm run pc:export -- macOS`, run `npm run pc:archive -- macOS` to create a local review ZIP. Substitute `Windows` or `Linux` for other targets. Check signing, notarization and redistribution separately. Extract the entire directory and follow its README.

- `stage.mjs`가 번동의 중심 1 km 정사각형, 주변 8개 타일, 서울 원경 지형과 건물, 나무와 소품을 같은 기준점에서 준비한다. 외곽의 10 m 지형 모서리를 100 m 지형에 직접 연결한다. 주변과 원경은 먼 곳을 바라볼 때의 배경이다. 도로와 하천, 창문에는 엔진별 재질을 쓴다. 배치의 ID, 각도, 크기와 법선, 색, 횡단보도 속성은 변환기에서 전달한다.
- `stage.mjs` stages one square kilometre of Beon, eight neighboring tiles, distant Seoul relief and skyline, trees and props around the same anchor. The 10 m terrain edge connects directly to the 100 m overview. Surroundings serve as a backdrop. Engine materials interpret the same placement IDs, transforms, normals, colours and crosswalk tags.
- PC판은 별도 서버나 네트워크 없이 평일과 공휴일의 30분 간격 표본 96개를 읽는다. 로컬 계산기는 JS 모듈을 그대로 실행한다. 입력은 날짜와 시급 정수만 허용한다. 임금 변경은 전국 경제 계산에만 반영한다. 시민의 이동, 소득 또는 실제 상점 매출로 해석하지 않는다. 미리 계산한 날짜는 로컬 계산기 없이도 볼 수 있다.
- Both clients can display 96 half-hour samples for a weekday and a holiday offline. The optional local process runs the same JS modules with two integer arguments. The alternative minimum wage affects only the national estimate. The data does not imply changed individual trips, earnings or actual store sales. The two bundled days remain available without the process.
- `npm run test:unreal`은 에디터 입력, 축, 시간 순서, 해시, 인덱스와 독립 C++ 판독기를 확인한다. C++ 컴파일러가 없으면 해당 부분은 건너뛴다고 표시한다. 엔진 빌드와 실제 화면 시험은 [언리얼 문서](../apps/unreal/README.md)를 따른다. Godot 검증에는 4.7.2와 일치하는 실행 파일, 내보내기에는 같은 버전의 템플릿을 쓴다.
- `npm run test:unreal` checks the pack, axes, timestamps, hashes, indices and, when a compiler is present, the C++ reader. Follow the [Unreal guide](../apps/unreal/README.md) for the actual engine build and render tests. Use Godot 4.7.2 with matching export templates for the preview.

### Life

웹 생활 규칙이 다른 모듈을 사용하게 되면 새 상대 경로를 원본에만 작성한다. `node tools/pc/runtime-index.mjs`는 `runtime-files.json`의 시작점과 데이터에서 출발해 `src`와 `public`의 정적 가져오기, 다시 내보내기, 문자열이 확정된 동적 가져오기를 추적한다. 독립 검증판의 준비, 브라우저 대조와 압축이 같은 목록을 읽는다. 데이터나 PC 도구를 더할 때는 배포할 파일만 명시한다. 계산식 경로나 링크는 검사에서 차단한다. `node tests/pc-offline.mjs`로 원본 폴더 밖에서 실제 인물 기록 모듈을 불러오는지 확인한다.

Add a new relative import once at its source. `node tools/pc/runtime-index.mjs` starts at the reviewed entries and data in `runtime-files.json`. It follows static imports, re-exports and literal dynamic imports into `src` and `public`. Staging, the isolated browser comparison and the offline archive share this list. Declare additional data and PC tools explicitly. Computed paths and symlinks are rejected. Run `node tests/pc-offline.mjs` to load the staged life rules outside the checkout.

**한국어**

- 웹에서 기존 여정 코드를 그대로 쓴다. 아래 개발 도구는 별도로 입력받은 인물 저장 사본을 읽는다. 브라우저 전체 저장소, API 키, 실계정 정보는 넣지 않는다. 게임 안의 내보내기 버튼과 온라인 동기화는 후속 작업이다.
- [신과 몸](GOD-BODY.md)의 `SCOPE`와 몸 목록, 현재 시민 키, 이어하기 기록을 함께 확인한다. 지갑과 임금, 영수증, 연락처와 관계는 몸을 따라간다. 경험치, 둘러본 장소, 휴대폰의 사진과 배경은 대상에 남는다. 웹의 정산과 몸 전환 규칙을 그대로 호출해 양방향 검사를 한다. 미완료 거래와 서버 상태는 다루지 않는다.
- 현재 몸과 보관한 몸을 모두 살핀다. K-패스 승차 내역이나 추첨 대기표가 있으면 버전 3, 두 항목 없이 월별 지출 합계가 있으면 버전 2, 모두 없으면 버전 1이다. 버전 1과 2는 기존 revision을 유지한다. 이전 형식의 사본으로 더 높은 버전의 대상을 덮어쓸 수 없다.
- 웹 모듈이 저장을 마친 뒤 같은 시점의 원문 문자열 사본을 준비한다. 테스트의 `sampleStorage`는 명시적으로 건넨 저장소에서 등록한 키만 읽는다. 파일에는 메시지와 위치가 들어갈 수 있다. 암호화하지 않으므로 개인 기록은 로컬에만 보관한다. 출력은 새 파일에 저장한다.
- `check`는 형식, 버전과 무결성을 확인하고 데이터 내용은 출력하지 않는다. `location`은 이어하기 좌표의 웹 링크만 출력한다. 번동 안이면 검증판에 붙여넣을 수 있다. 자동으로 열거나 실제 저장을 변경하지 않는다.

**English**

- This developer adapter stages an explicit, offline copy of body records. The in-game journey code stays separate. A production export button, server state, open transactions and online synchronization are future work.
- Check the current and all stored bodies. K-Pass history or pending tickets select version 3. Otherwise monthly spending selects version 2, and earlier records retain version 1. Both earlier formats preserve their revisions. Staging blocks any downgrade.
- Read only a complete, flushed snapshot of the registered keys. `sampleStorage` takes an explicit storage object in tests. Never supply an entire browser profile, credentials or unrelated data. The plain files can contain conversations and coordinates. Keep them private and write to new paths.
- The web [body contract](GOD-BODY.md) determines ownership. Actor, balance, wage advances, receipts, messages and relationships follow the body. Existing experience, visited places, pictures and device settings remain at the destination. The tool refuses newer schemas, mismatched actor IDs, incompatible scopes and divergent saves.
- `check` prints only metadata. `location` prints only a continuation link. Paste a location within the central tile into the preview. The tool never opens it or writes to real browser storage.

```sh
node tools/pc/life.mjs pack < local-records.json > new-checkpoint.json
node tools/pc/life.mjs check < new-checkpoint.json
node tools/pc/life.mjs location < new-checkpoint.json
node tools/pc/life.mjs unpack < new-checkpoint.json > new-records.json
node tools/pc/life.mjs stage < merge-input.json > reviewed-copy.json
```

- `pack` 입력은 키마다 웹 저장 원문을 문자열로 넣은 JSON 객체다. `unpack`은 빈 대상에 넣을 사본을 만든다. `stage` 입력의 `incoming`은 새 체크포인트, `local`은 대상의 원문 사본, `expected`는 **양쪽이 마지막으로 공유한** revision이다. 새 대상은 null이다. 현재 지갑이 다르면 양쪽 원본을 보관한다. 해시는 손상과 충돌 검사에만 쓴다. 영수증의 진위를 증명하지 않는다.
- `pack` expects an object of raw storage strings. `unpack` stages an empty destination. For `stage`, supply `incoming` as the checkpoint, `local` as the destination record map, and `expected` as the revision from the **last shared copy**, or null for an empty target. Preserve both originals on conflict. Digests check for damage and overlapping edits. Never use them as evidence of payment.
- 테스트 / Tests. `npm run test:clients`, [Node](../tests/pc-life.mjs), [Chromium](../tools/pc/browser-check.mjs).

### Models

```sh
node tools/pc/catalog.mjs
id=models/seoul-stream-path-light-illustrative-aperture-hood
node tools/pc/convert.mjs pc "$id" base

# Optional example / 고디테일 예시
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/pc/path-light.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/pc/villa-entry.py
node tools/pc/entry-materials.mjs
node tools/pc/catalog.mjs
node tools/pc/convert.mjs pc "$id" detail
node tools/pc/convert.mjs pc models/villa-stair-entry ultra
node tests/pc-compat.mjs
```

- `public/<id>.glb`가 기본이다. `out/pc/{detail,ultra}/<id>.glb`에 교체본을 두고 [variants.json](../tools/pc/variants.json)에 기본 SHA-256, 라이선스, 출처를 기록한다. 기본 해시는 `out/pc/catalog.json`에서 읽는다. 단일 정적 장면, 삼각형, 유한 좌표와 각 외곽 좌표 2 mm 이내를 검사한다. 거부한 모델은 목록에서 제외하고 명령은 실패로 끝난다. 선택 시 파일이 없어지거나 해시가 다르면 아래 단계로 내려간다. 기본까지 없으면 오류를 표시한다.
- Put replacements for `public/<id>.glb` in `out/pc/{detail,ultra}/<id>.glb`. Record the base SHA-256 from `out/pc/catalog.json`, license and credit per tier in [variants.json](../tools/pc/variants.json). The check covers a single static scene, triangles, finite attributes and each bound within 2 mm. A rejected variant is omitted and fails the command. Selection falls back on missing files or changed hashes. No usable file is an error.
- `pc`는 선택한 원본과 출처 정보를 `out/pc-staging/`에 복사한다. `web`은 텍스처, 리깅, 애니메이션과 기존 정점색이 없는 불투명 정적 소품용이다. 색을 정점에 굽고 형상을 단순화한다. `out/web-staging/`의 후보와 출처를 검토한다. 고급 재질과 미세 형상은 손실될 수 있다. 원본 역복구, 자동 설치, 배포 권리 확인은 하지 않는다.
- `pc` stages the selected bytes and provenance in `out/pc-staging/`. `web` simplifies opaque solid-colour static props without textures, rigs, animation or existing vertex colours. Review the candidate and source metadata in `out/web-staging/`. Fine geometry and materials may be lost. This does not recover a master, install content or grant rights.

- `entry-materials.mjs`는 공동현관의 벽돌, 화강석과 금속에 각각 기본색, 법선, ORM 맵을 만든다. ORM의 빨강은 주변광 차폐, 초록은 거칠기, 파랑은 금속성이다. 언리얼 변환기는 불투명 정적 GLB에 내장된 PNG, JPEG, WebP를 읽는다. UV 변환을 먼저 굽고 UV0 또는 UV1을 쓴다. 접선 공간 법선은 UV0에 두고 초록 채널 반전은 언리얼 변환 시 한 번만 한다. 원본은 유지한다.
- `entry-materials.mjs` makes base colour, normal and ORM maps for brick, granite and metal on the entrance. ORM stores occlusion in red, roughness in green and metalness in blue. The UE converter reads embedded PNG, JPEG and WebP in opaque static GLBs. Bake texture transforms into UV0 or UV1 first. Use UV0 for tangent-space normals. Conversion flips normal green once for UE and leaves the originals intact.

- 두 제작기는 기존 `public/<id>-hi.glb`의 형상과 정점색을 읽는다. 보행등은 `detail`, 공동현관은 `detail`과 `ultra`를 만든다. 계단과 창 위치는 원본을 따른다. 하단 계단의 표시선은 기본형의 외곽에 맞춰 1 mm 안으로 옮긴다. 확산판과 벽돌의 요철은 시각적 추정이다. 두 모델에는 정점색이 있으므로 위의 `web` 변환에 쓰지 않는다. 기본 진입 거리는 최고 단계 40 m, 상세형 110 m다. 이탈 거리는 각각 47 m와 120 m다. [언리얼 시네마틱 설정](../apps/unreal/README.md#실사-표현-비교)은 번동 장면에서 두 배의 거리를 쓴다. 없는 단계는 건너뛴다. 언리얼 전용 아트는 [별도 등록](../apps/unreal/README.md#art)한다.
- Both scripts read the geometry and vertex colours of the existing `public/<id>-hi.glb`. The path light has a detail variant. The shared entrance has detail and ultra variants. Steps and windows keep their original locations. The stripe on the bottom step moves 1 mm inward to respect the base bounds. Diffuser and brick relief are illustrative. Both models have vertex colours, so skip the `web` conversion for them. Ultra and detail enter at 40 and 110 m and leave at 47 and 120 m. The [UE cinematic preset](../apps/unreal/README.md#cinematic-comparison) doubles these distances in the Beon scene. Missing levels fall back individually. Register [UE-specific art](../apps/unreal/README.md#art) separately.

### Placements

```sh
node tools/pc/catalog.mjs
node tools/pc/layout.mjs pc 5 -8 ultra
node tools/pc/layout.mjs web 5 -8 < out/pc-staging/layouts/seoul_5_-8/layout.json
```

- `public/chunks/bake_5_-8.json`의 정적 소품을 `layout.json`에, 선택한 모델별 파일과 원출처를 `models.json`에 기록한다. 필요한 GLB는 한 번씩만 복사한다. 지형 GLB는 미터 단위의 Y축 위쪽이고, 배치는 타일 기준점에서 북쪽 X, 동쪽 Y, 위쪽 Z인 cm 단위다. 웹의 Y축 회전 라디안은 부호를 바꿔 각도로, 축별 배율은 `[sz, sx, sy]`로 변환한다. GLB를 가져올 때만 모델 자체의 좌표계를 변환한다.
- 편집할 때는 `layout.json` 사본의 `location`, `yaw`, `scale`만 바꾼다. 행 번호는 해당 원본 리비전에서만 유효하다. 원본 변경, 누락, 중복, 모델 변경, 다른 타일로 이동한 경우 중단한다. 결과는 `out/web-staging/chunks/bake_5_-8.json`에 둔다. 실제 적용은 배치 생성 원천과 충돌, 통행, 표지판 보정까지 검토한 뒤 다시 굽는다. 이 단계에서 런타임에 생성하는 소품과 상호작용을 옮기지는 않는다.
- The exporter maps static rows from `public/chunks/bake_5_-8.json` to `layout.json`, records model selection and provenance in `models.json`, and copies each GLB once. The terrain GLB is Y-up in metres. Placements are in local centimetres with X north, Y east and Z up. Negate the Y rotation and convert radians to degrees. Reorder scale as `[sz, sx, sy]`. Change the GLB basis once on import.
- Edit only `location`, `yaw` and `scale` in a copy. Row indices apply to that source revision only. A stale source, missing or duplicate instance, changed model or cross-tile move stops conversion. Review `out/web-staging/chunks/bake_5_-8.json`, update the upstream placement source and rebake after checking collisions, access and sign adjustments. Runtime placements and interactions are separate.

#### Blender

```sh
npm run pc:beon
stage=out/pc-staging/layouts/seoul_5_-8
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/pc/edit-layout.py -- create 5 -8

# Save a copy as draft.blend next to scene.blend / 편집본은 옆에 draft.blend로 저장
blender -b --disable-autoexec "$stage/draft.blend" --python-exit-code 1 -P tools/pc/edit-layout.py -- export 5 -8
node tools/pc/layout.mjs web 5 -8 < "$stage/edited.json"
```

Blender 4.3에서 확인했다. `create`는 지형을 참조로 놓고 모델별 컬렉션을 공유하는 `scene.blend`를 만든다. 기존 작업 파일은 덮어쓰지 않는다. `Placements`에서 인스턴스를 선택하고 위치, Z축 회전, 양수 배율만 편집한다. 내보낼 때 변환 오차를 걸러 원래 숫자를 유지한다. 원본 메시와 재질 편집은 별도의 GLB 제작 과정으로 진행한다.

Tested with Blender 4.3. The scene uses the tile as a reference and shares a collection per model. Creation stops if `scene.blend` exists. Edit the location, Z rotation and positive scale of instances in `Placements`. Export filters out floating point noise to preserve original values. Author mesh and material changes separately as GLBs.

### Geometry, state and journey

```sh
node tools/pc/tile.mjs 5 -8
node tools/pc/bridge.mjs snapshot < tools/pc/beon.json > out/pc/snapshot.json
node tools/pc/bridge.mjs import-journey < journey.txt > out/pc/journey.json
node tools/pc/bridge.mjs export-journey < out/pc/journey.json > out/pc/return.txt
node tests/seoul-stream-water.mjs
```

- `tile`은 서울 지형 타일과 내부 네 월드 청크의 근거리 지오메트리를 `out/pc/tiles/`에 GLB와 기준점 JSON으로 쓴다. 나무는 별도 배치 파일에 담는다. `--context`는 주변 타일과 원경을 준비한다. 전용 교량, 별도 랜드마크, 물리 데이터와 모든 게임 요소가 들어 있지는 않다. 건물은 타일 경계를 넘을 수 있다.
- `tile` writes a Seoul terrain tile, its four near chunks, tree placements and anchor JSON in `out/pc/tiles/`. Add `--context` for neighboring tiles and the horizon. Dedicated bridges, separate landmarks and physics are outside the geometry export. Buildings can cross tile boundaries.
- [beon.json](../tools/pc/beon.json)의 `tile`은 500 m 청크다. `utcMs`와 주차순 정책 목록을 넣는다. 예를 들어 `"timeline": [{"week":1,"patch":{"minWage":12000}}]`으로 바꿔 비교한다. 시민은 지역 3×3 범위의 외부 활동 표본이고 경제 지표는 전국 모형 추정이다. 표본 ID는 이 모형과 입력 버전에 한정된다. 정책 입력은 신뢰하는 로컬 실험용이다.
- In [beon.json](../tools/pc/beon.json), `tile` selects a 500 m chunk. Supply `utcMs` and an ordered timeline such as `"timeline": [{"week":1,"patch":{"minWage":12000}}]`. The snapshot covers outdoor activity in a 3×3 neighborhood and national economic estimates. Sample IDs are local to this model and its inputs. Policy data is for trusted local experiments.
- `journey.txt`에는 웹의 여정 저장 코드를 넣는다. 반환 코드를 웹에서 불러올 때 기존 기록을 먼저 백업한다. 개인 기록은 커밋하지 않는다. 버전이나 필드를 처리할 수 없으면 중단한다.
- Supply the web journey code in `journey.txt`. Back up progress before importing the returned code. Keep personal records out of Git. Unknown versions or unsupported journey fields stop conversion.
