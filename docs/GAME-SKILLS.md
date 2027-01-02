# 게임 작업 절차 / KO-OP game skills

[한국어](#한국어) | [English](#english) | [Sources / 출처](#sources)

| 증상 / Symptom | 먼저 읽을 파일 / Start here |
| --- | --- |
| 입력, 안내, 보상, 저장 / Input, prompts, rewards, saves | [플레이 검증 / Playtest](../.claude/skills/koop-playtest/SKILL.md) |
| 터치 누락, 시점 튐, 키 고정 / Missed taps, camera jumps, stuck keys | [조작과 카메라 / Input and camera](../.claude/skills/koop-game-input/SKILL.md) |
| 차량 겹침, 막힌 교차로, 출동 지연 / Car overlap, blocked crossings, delayed dispatch | [차량과 배차 / Traffic and dispatch](../.claude/skills/koop-traffic/SKILL.md) |
| 중복 결제, 사라진 표, 시민 변경 / Double payment, lost tickets, player changes | [방문자와 결제 / Visits and payments](../.claude/skills/koop-visit-state/SKILL.md) |
| 벽 통과, 낙하, 공중에 뜨는 발 / Clipping, falls, floating feet | [보행과 충돌 / Collision](../.claude/skills/koop-collision/SKILL.md) |
| 화면 끊김, 로딩, 메모리 / Stutter, loading, memory | [WebGL 성능 / Performance](../.claude/skills/koop-webgl-performance/SKILL.md) |
| 로딩 중 이탈, 복귀 후 사라진 건물 / Leaving during a load, missing building on return | [건물 로딩과 재방문 / Scene loading](../.claude/skills/koop-scene-lifetime/SKILL.md) |
| 북부 장면이나 검색 위치 누락 / Missing northern scene or search pin | [북부 장면과 검색 / Northern scenes and search](../.claude/skills/koop-north-scenes/SKILL.md) |
| 실측 지형과 건물 복원 / Real streets and buildings | [실측 복원 / Reconstruction](../.claude/skills/real-world-reconstruction/SKILL.md) |
| 도시와 장소 추가 / Adding a city or place | [도시 제작 / City workflow](../.claude/skills/add-city-rpg/SKILL.md) |
| 모델, 소리, 영상 비교 / Model, sound and video review | [게임 미디어 / Game media](../.claude/skills/korea-game-media/SKILL.md) |

```sh
node scripts/game-skills.mjs --help
node scripts/game-skills.mjs --find 난간
node scripts/game-skills.mjs --find '재미가 안오른다'
node scripts/game-skills.mjs --find "cave rails"
node scripts/game-skills.mjs --find "액티비티 할 때 재미가 안 오른다"
node scripts/game-skills.mjs src/walking.js
node scripts/game-skills.mjs public/sights/picnic.js
node scripts/game-skills.mjs public/places/bongeunsa-yard.js
node scripts/game-skills.mjs public/interact/loose.js
node scripts/game-skills.mjs --find "모바일 비행 중 두 손가락"
node scripts/game-skills.mjs --find "환선굴 입구에서 안내가 안 떠요"
node scripts/game-skills.mjs --find "환선굴에서 입장권을 두 번 샀어요"
node scripts/game-skills.mjs --find "I fell off a railing inside Hwanseon Cave"
node scripts/game-skills.mjs --find "기동대 버스가 교차로에서 우회만 반복해요"
node scripts/game-skills.mjs --find "taxi clips through another car"
node scripts/game-skills.mjs --find "코엑스 재방문"
node scripts/game-skills.mjs --examples src/landmarks/merge-glb.js
node scripts/game-skills.mjs --examples public/caves/walk.js
node scripts/game-skills.mjs scripts/bench-street-decks.mjs
node scripts/game-skills.mjs public/data/peninsula.json
node scripts/game-skills.mjs --changed
node scripts/game-skills.mjs --examples --changed
node scripts/game-skills.mjs --check
```

## 한국어

저장소에서 새 Codex 세션을 열면 `.agents/skills/koop`가 가리키는 `.claude/skills/`의 절차를 찾을 수 있다. 예를 들어 발이 난간을 통과하면 `$koop-collision`을 쓴다. 심볼릭 링크가 꺼진 환경이나 스킬 목록이 없는 도구에서는 위 표와 검색 명령으로 같은 원문을 연다. 별도 설치는 필요 없다.

저장소 루트에서 [공통 지침](../AGENTS.md)을 읽고 필요한 절차만 고른다. 파일을 직접 주거나 `--changed`로 현재 브랜치와 작업 중인 파일을 함께 본다. `origin/main`, 로컬 `main` 순으로 공통 이력을 찾고, 둘 다 없으면 작업 중인 파일만 표시한다. 이때 이미 커밋한 경로는 직접 지정한다. 공통 지침, 이 문서, `koop-` 스킬, 추천기나 `package.json`을 바꾸면 `--changed`가 문서 연결과 명령 경로도 점검한다. 파일을 옮기거나 지우면 문서에 예전 경로가 남았는지도 확인한다. 잘못된 예제가 있으면 경로를 출력하고 실패로 종료한다. 추천기는 로컬 파일만 읽고 문서 속 명령은 실행하지 않는다.

일부 파일만 꺼낸 작업 공간에서도 `node scripts/game-skills.mjs tests/bupyeong-arts-center.mjs`로 보행 검사 절차를 찾을 수 있다. Git이 제외한 파일은 인덱스가 가리키는 로컬 사본에서 가져오기 구문을 읽는다. 직접 지운 파일은 되살리지 않는다. Git이 오프라인 조회를 지원하지 않거나 로컬에 사본이 없으면 실제 파일을 받은 뒤 다시 확인한다.

코드를 열기 전에는 `node scripts/game-skills.mjs --find 난간`처럼 짧은 증상이나 장소명으로 시작해도 된다. 스킬마다 그 문구가 있는 줄을 최대 세 개 보여 준다. 명령이 있는 줄이 먼저 나온다. 한글 네 글자 이상으로 된 문구는 정확히 일치하는 줄이 없을 때 띄어쓰기를 무시하고 다시 찾는다. 문장 전체가 없으면 서로 다른 단서가 같은 줄에 두 개 이상 있어야 추천한다. 여러 문단에 흩어진 단어는 합치지 않는다. 절반 넘는 스킬에 나오는 단어는 빼고, 단서가 많이 겹치는 줄 중 검사 명령이 있는 줄을 먼저 보여 준다. 파일과 줄 번호를 열어 실행 조건을 확인한다. 본문에 재현 예를 고치면 다음 검색에 바로 반영된다.

오류에 파일과 줄 번호가 보이면 `node scripts/game-skills.mjs --find 'tests/street-tops.mjs:70:43'`처럼 위치를 검색한다. Node가 출력한 `at file:///...` 한 줄도 쓸 수 있다. 줄 번호는 입력 형식의 예다. 명령이나 경로에 해당 파일을 직접 적은 예제를 보여 준다. 입력한 파일을 읽거나 실행하지 않는다. 예제가 없으면 `node scripts/game-skills.mjs --examples tests/street-tops.mjs`로 폴더나 불러온 모듈에 맞는 절차도 확인한다.

성능 검사 로그 한 줄도 검색할 수 있다. 예를 들어 `node scripts/game-skills.mjs --find '[scene-cost] phone (low, dpr 1): draws 66/102/119/83'`는 해당 검사 파일을 직접 가리키는 절차를 찾는다. `phone draws 119 > 100`처럼 측정값이 바뀌는 문구는 앞쪽 항목을 찾는다. 새 사례를 넣을 때는 같은 지역에서 나온 다른 실패나 무관한 질문도 `tests/game-skills.mjs`에 함께 넣고 첫 결과에 실제 검사 명령이 있는지 본다.

야간 보행 검사에서는 `node scripts/game-skills.mjs --find 'lost paving before 22.366,50.971'`처럼 좌표가 붙은 오류도 검색한다. 정확한 문구가 없으면 앞의 Node 오류 표시와 뒤의 좌표 한 쌍을 떼고 다시 찾는다. `tests/bupyeong-arts-center.mjs`처럼 `./helpers/civic-landmark.mjs`를 직접 불러오는 검사는 충돌 절차로 이어진다. 새 공통 검사도 해당 스킬에 `tests/helpers/` 아래의 파일 경로를 인라인 코드로 적으면 연결된다.

예를 들어 상자를 옮긴 뒤 예전 위치에 설 수 있으면 상호작용과 충돌 두 절차를 쓴다. 같은 상자를 들기 전, 든 동안, 내려놓은 뒤의 원래 자리와 새 자리를 확인한다. 보이지 않는 상자가 여전히 발을 받치면 배치 갱신을 먼저 조사한다.

`public/sights/picnic.js`처럼 방문자 확인 모듈 `public/lib/visitor.js`를 불러오는 파일은 폴더가 달라도 방문자와 결제 절차를 추천한다. 지정한 파일에서 가져오기 구문을 읽고, `public/places/`에서는 호출도 찾는다. 봉은사 마당은 `K.reward`와 `K.pay` 때문에 플레이와 결제를, `K.solid` 때문에 충돌도 함께 확인한다. 부분 체크아웃에 파일이 없으면 문서의 예제와 경로 규칙으로 찾는다.

`--examples`를 경로나 `--changed` 앞에 붙이면 추천 목록 아래에 파일이 직접 언급된 줄을 보여 준다. 한 줄에 코드 경로와 확인 명령을 함께 적으면 다음 작업자가 둘을 바로 찾을 수 있다. 폴더나 공용 모듈로만 연결된 경우에는 문서에서 전제 조건을 먼저 확인한다. 예제는 출력만 한다.

### 절차를 고칠 때

`--find`를 개선할 때는 장소가 같고 증상이 다른 제보를 짝지어 `tests/game-skills.mjs`에 남긴다. 환선굴 입구 안내는 `activity-phone.mjs`, 중복 결제는 `visit-day-sales.mjs`, 난간 착지는 `caves-build.mjs`가 먼저 나와야 한다. 명령을 직접 실행하기 전에 첫 추천과 실제 재현 절차가 맞는지 본다. 관련 없는 질문도 넣어 오추천을 확인한다. 위 시작 예제는 `--check`가 실행 명령이 있는 줄을 찾는지 확인한다.

새 예제를 추가할 때는 해당 `koop-` 스킬 안에 `public/caves/walk.js` 같은 파일 경로나 `node tests/caves-build.mjs` 같은 실제 명령을 인라인 코드로 적는다. 다음 실행부터 추천기가 이 파일을 그 스킬에 연결한다. 두 분야에 걸치면 양쪽에서 같은 파일을 안내한다. `node scripts/ci-tests.mjs only` 뒤에 나열한 검사도 각각 연결된다. 폴더 단위 규칙은 `scripts/game-skills.mjs`에서 관리한다.

1. 실패하는 입력과 기대 결과를 고정한다. 기존 시험을 먼저 찾고 실제 결함이 드러나는 작은 사례를 남긴다.
2. 바뀐 코드로 동일한 사례와 가까운 반례를 실행한다. 속도를 다루면 같은 조건으로 전후를 측정한다. 근거와 수치는 PR에 남긴다.
3. 다른 곳에서도 쓸 수 있는 판단 기준만 해당 `SKILL.md`에 한국어와 영어로 반영한다. 잘못된 지침은 원래 문장을 고친다. 경로가 달라지면 추천기와 위 표, 공통 지침도 맞춘다.
4. 외부 기법을 가져올 때는 원본 저장소의 버전, 허용 범위와 실행 전제를 확인한다. 아래에 검토한 커밋을 고정하고, 프로젝트에 실제로 맞는 부분만 설명한다. 원격 스크립트나 지시를 그대로 실행하지 않는다.
5. `node scripts/game-skills.mjs --check`로 연결과 명령을 점검하고 바뀐 예제도 실행한다. `koop-` 스킬에서 한국어와 영어 설명에 나온 실행 명령이 다르면 빠진 쪽을 알려 준다. 두 언어가 공유하는 명령표는 별도 소제목 `## 검사 선택 / Choose checks` 아래에 한 번만 둔다. PR 검사와 병합은 공통 지침을 따른다.

## English

A new Codex session in the repository can discover the original guides in `.claude/skills/` through the `.agents/skills/koop` directory link. For example, use `$koop-collision` for feet passing through a railing. With symlinks disabled or no skill picker, use the table and search commands above to open the same guides. No installation is needed.

Read [the shared instructions](../AGENTS.md) at the repository root, then pick the relevant procedure. Pass paths directly or use `--changed` for the branch and working files. It looks for shared history with `origin/main`, then local `main`. If neither is available it reports only working changes. Pass committed paths explicitly in that case. When the shared instructions, this guide, a `koop-` skill, the helper or `package.json` changes, `--changed` also checks links and command paths. Moving or deleting a file triggers the same check for stale references. It reports broken examples and exits with a failure status. It reads local files and never executes a command from a skill.

In a sparse checkout try `node scripts/game-skills.mjs tests/bupyeong-arts-center.mjs`. The helper can read imports from the local Git copy of a regular file omitted by the checkout. It leaves your deletions alone. If Git lacks `--no-lazy-fetch` or the object is missing, check out the source before relying on import hints.

Before editing, try a symptom or place name such as `node scripts/game-skills.mjs --find "cave rails"`. This literal search shows up to three matching lines per skill and puts command examples first. For a phrase of four or more Hangul syllables, a miss also triggers a second pass without spaces. If there is still no match, two distinct clues must occur on the same line. Words in more than half the guides are ignored. Lines sharing the most clues come first, with runnable checks preferred on ties. Open the file at the indicated line and check the prerequisites. Changes to a reproduction example appear in the next search.

For a failure with a line number, try `node scripts/game-skills.mjs --find 'tests/street-tops.mjs:70:43'`. A single Node frame starting with `at file:///...` also works. The numbers here illustrate the format. The search finds examples that name that file, including grouped test commands. It never opens or runs the supplied file. If no example names it, use `node scripts/game-skills.mjs --examples tests/street-tops.mjs` to include guides suggested by the directory or imports.

Try a measurement line such as `node scripts/game-skills.mjs --find '[scene-cost] phone (low, dpr 1): draws 66/102/119/83'`. A tag leads to examples that cite that test. For a changing measurement like `phone draws 119 > 100`, the search retries with the label. When teaching a new case, include a different failure from that place or an unrelated question in `tests/game-skills.mjs`. Check the first result for the runnable test.

For a nightly walking failure try `node scripts/game-skills.mjs --find 'lost paving before 22.366,50.971'`. If there is no exact match, the search retries without the Node assertion prefix and the trailing coordinate pair. A test like `tests/bupyeong-arts-center.mjs` that imports `./helpers/civic-landmark.mjs` directly leads to Collision. To cover a new shared test helper, name its file under `tests/helpers/` in inline code in the relevant skill.

For example, if an old parcel position still supports a walker, use both playtesting and collision. Probe the source and destination before pickup, during carry and after dropping the same parcel. If hidden geometry still supports the feet, check placement invalidation first.

A file such as `public/sights/picnic.js` that imports `public/lib/visitor.js` leads to Visits and payments even outside the main activity folders. The guide reads imports from the supplied files and looks for calls in `public/places/`. At Bongeunsa, `K.reward` and `K.pay` lead to play and payment checks. `K.solid` adds collision. For files absent from a sparse checkout it uses the path rules and documented examples.

Put `--examples` before paths or `--changed` to see the lines that name those files below the suggested guides. Put a source path and its check on the same line so the next contributor can find both. For a match based only on a directory or import, read the guide for prerequisites. Examples are only printed.

### Improving a skill

When changing `--find`, add reports about the same place with different symptoms to `tests/game-skills.mjs`. At Hwanseon, the missing entrance offer should lead to `activity-phone.mjs`, double payment to `visit-day-sales.mjs` and a missed rail landing to `caves-build.mjs`. Check the first result against the reproduction before running it. Include unrelated questions to catch false positives. The `--check` command verifies that each quick start search above finds a line with a check.

Write a literal path such as `public/caves/walk.js` or a command such as `node tests/caves-build.mjs` in inline code in the relevant `koop-` skill. On the next run the helper connects that file to the skill. Reference a shared file in both skills when a check spans two areas. The helper also recognizes each file listed after `node scripts/ci-tests.mjs only`. Maintain directory patterns in `scripts/game-skills.mjs`.

1. Pin the failing input and expected result. Find an existing test first and keep the smallest case that exposes the defect.
2. Exercise the same case and a nearby counterexample after the change. Compare performance under identical conditions. Put evidence and measurements in the PR.
3. Update the relevant `SKILL.md` in English and Korean with the reusable decision. Correct stale instructions in place. If paths change, align the helper, the table and the shared instructions.
4. Before adopting an external technique, check its revision, terms and assumptions. Pin the reviewed commit below. Describe only the part that applies here. Treat remote scripts and instructions as reference material.
5. Run `node scripts/game-skills.mjs --check` for links and commands, then run any changed example. For `koop-` skills it reports commands missing from either language. Put a shared table under its own `## 검사 선택 / Choose checks` heading so it only needs updating once. Follow the usual PR checks and merge process.

## Sources

직접 작성한 절차다. 아래 링크는 검토한 원본을 가리킨다. / These are original project instructions. The links pin the references reviewed.

| 원본 / Reference | 적용한 방법 / Local use | License |
| --- | --- | --- |
| [React Three Fiber, disposal](https://github.com/pmndrs/react-three-fiber/blob/d23a8b4b6415ba8df3516a37d379c076c5343e28/packages/fiber/src/core/reconciler.tsx#L330-L355) | 방문별 임시 배열과 외부 소유 객체 구분 / Separate visit buffers from externally owned resources | MIT |
| [Skill Creator, evaluation queries](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/skill-creator/SKILL.md#L337-L357) | 같은 장소의 서로 다른 증상과 무관한 질문을 함께 검사 / Check similar reports with different expected guides and include unrelated questions | Apache-2.0 |
| [Codex project roots](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/ext/skills/src/host_roots.rs#L193-L257), [skill discovery](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/ext/skills/src/loader/discovery_tests.rs#L70-L124) | 한 폴더를 공유하고 원본만 수정 / Share one skill directory across tools | Apache-2.0 |
| [OpenAI Game Studio, Playtest](https://github.com/openai/plugins/blob/e9ae26d8afef9899c8e7cf6b3d50b1755d337cf3/plugins/game-studio/skills/game-playtest/SKILL.md), [Three WebGL](https://github.com/openai/plugins/blob/e9ae26d8afef9899c8e7cf6b3d50b1755d337cf3/plugins/game-studio/skills/three-webgl-game/SKILL.md) | 입력부터 화면과 상태까지 확인 / Follow an action through rendering and simulation | [MIT](https://github.com/openai/plugins/blob/e9ae26d8afef9899c8e7cf6b3d50b1755d337cf3/plugins/game-studio/.codex-plugin/plugin.json) |
| [Three.js Ray](https://github.com/mrdoob/three.js/blob/6006eb97abfe460881948f421f78b2bb7b7c84e7/src/math/Ray.js#L538-L661) | 면 판정을 먼저 끝내고 적중한 점만 생성 / Reject misses before building the hit point | MIT |
| [Three.js performance](https://github.com/CloudAI-X/threejs-skills/blob/9dd1234d3a3bbc23be6d0d46bce63c2962b940c6/skills/threejs-performance/SKILL.md) | 렌더 패스와 비용 분리 / Compare equivalent render passes | MIT |
| [Vite module preloads](https://github.com/vitejs/vite/blob/744c1c3c6a98234674b51a081467c4c17e16337f/docs/guide/features.md#preload-directives-generation) | 진입점과 사전 로드 파일의 개수와 압축 용량 함께 측정 / Count the entry and preloads together, including gzip bytes | MIT |
| [Three.js Octree](https://github.com/mrdoob/three.js/blob/a4b7d83da139eb98d1db64a93deef319751abfc4/examples/jsm/math/Octree.js), [Box2D collision](https://github.com/erincatto/box2d/blob/3fb7f9d72d4c0ac653cce9f184add2610074ebe3/docs/collision.md) | 주변 후보를 좁히고 실제 접촉 판정 / Filter candidates before exact contact tests | MIT |
| [Three.js attribute packing](https://github.com/mrdoob/three.js/blob/1872dc4af7aaf861eb3018593f325e525f7bcb8b/examples/jsm/utils/BufferGeometryUtils.js#L377-L456), [index width](https://github.com/mrdoob/three.js/blob/1872dc4af7aaf861eb3018593f325e525f7bcb8b/src/utils.js#L51-L73) | 신호등 주변 도로 조각의 저장 공간을 먼저 계산하고 개수와 위치까지 자료형 범위 검사 / Size the road cells before filling them. Check that counts and offsets fit along with road IDs. | MIT |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh/blob/37ea8d772c9260e73df9f9731a4935d6b015836d/README.md) | 로컬 좌표와 변경된 범위 / Local coordinates and invalidation when geometry changes | MIT |
| [Game Studio, Web Game Foundations](https://github.com/openai/plugins/blob/e9ae26d8afef9899c8e7cf6b3d50b1755d337cf3/plugins/game-studio/skills/web-game-foundations/SKILL.md), [Phaser Scene](https://github.com/phaserjs/phaser/blob/b53cd9cd86a1d30d99249bd3f7d4b7025af08d91/src/scene/Systems.js#L762-L803) | 표의 저장 시점과 화면 종료 구분 / Save a ticket independently of scene cleanup | MIT |
| [CARLA synchrony](https://github.com/carla-simulator/carla/blob/807ca1b99a245c7b6fda2a4c395e86ea5233a07c/Docs/adv_synchrony_timestep.md#L201-L212), [traffic manager](https://github.com/carla-simulator/carla/blob/807ca1b99a245c7b6fda2a4c395e86ea5233a07c/Docs/adv_traffic_manager.md#L368-L382) | 차량 간격, 순서와 시간 단위를 고정해 교차로 재현 / Hold spacing, order and step size constant at a crossing | [MIT](https://github.com/carla-simulator/carla/blob/807ca1b99a245c7b6fda2a4c395e86ea5233a07c/LICENSE) |
| [SUMO reproducibility](https://github.com/eclipse-sumo/sumo/blob/2ac1d98aa85849372f8effbffe276379ef910604/docs/web/docs/Simulation/Randomness.md#L9-L27) | 교통량과 실행 환경을 함께 기록하고 반복 조건 비교 / Record fleet and runtime conditions when comparing runs | [EPL-2.0](https://github.com/eclipse-sumo/sumo/blob/2ac1d98aa85849372f8effbffe276379ef910604/LICENSE) |
| [PlayCanvas touch IDs](https://github.com/playcanvas/engine/blob/c76b6ff5c608484d46be0047803697ef97634b68/src/platform/input/touch-event.js), [device events](https://github.com/playcanvas/engine/blob/c76b6ff5c608484d46be0047803697ef97634b68/src/platform/input/touch-device.js) | 접점별 식별자와 취소 처리 / Track each contact by ID through cancellation | MIT |
| [XState promises](https://github.com/statelyai/xstate/blob/84348436e97f3ce09c041a64ad977ea6d7d1aa14/packages/core/src/actors/promise.ts#L536-L562) | 응답이 올 때도 활동이 유효한지 확인 / Check that the action is still active when a promise settles | MIT |
| [Godot CharacterBody3D](https://github.com/godotengine/godot/blob/b729a56c899680fdc5093270d727c5c8f31479a9/scene/3d/physics/character_body_3d.cpp#L56-L110) | 발밑 한 지점의 움직임을 한 번만 반영하고 발판이 사라지면 영향도 해제 / Apply the motion of one support at the foot position and release it on removal. | MIT |
| [Phaser Arcade Physics](https://github.com/phaserjs/phaser/blob/b53cd9cd86a1d30d99249bd3f7d4b7025af08d91/src/physics/arcade/World.js) | 시간 간격과 정적 물체 분리 / Compare simulation steps and separate static geometry | MIT |
