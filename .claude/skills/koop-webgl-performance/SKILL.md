---
name: koop-webgl-performance
description: Measure and reduce KO-OP WebGL frame cost, streaming stalls, upload waste, memory growth, or startup size. WebGL 프레임 지연, 스트리밍, 메모리 증가, 업로드와 시작 용량을 비교합니다.
---

# KO-OP performance / 성능 점검

[한국어](#한국어) | [English](#english)

## 한국어

WebGPU 유리 반사나 가느다란 난간이 사라지면 `node tests/webgpu-hooks.mjs --target --frames`로 확인한다. 같은 장면을 `node tests/webgpu-hooks.mjs --gl --frames`로 비교한다. 이전 물체의 잔상, 그리기 직전 호출과 늦게 도착한 텍스처도 여기서 검사한다.

WebGPU 그림자가 어긋나거나 간판 글자가 깨지면 `node tests/webgpu-hooks.mjs --target --models`와 `node tests/webgpu-hooks.mjs --gl --models`를 비교한다. 제한 시간에 걸리면 마지막으로 끝난 항목과 그다음 항목을 구분한다. 예를 들어 `bent` 다음은 `points`다. 어댑터가 없어 건너뛴 실행은 통과로 세지 않는다.

비행 중 FPS가 낮으면 `npm run perf -- --flight-only`로 프레임 시간과 GPU 업로드를 측정한다. 버전, 좌표, 카메라 방향, 이동 경로, 품질, 화면 크기, 기기와 렌더러를 고정한다. 처음 로드한 구간과 다시 지나는 구간은 따로 비교한다.

휴대폰 메모리 문제는 `node tests/phone-memory.mjs`로 버퍼 크기와 텍스처 압축을 확인한다. 압축 목록에서 `wide`만 빠지면 `public/lib/tex-pack.js`의 작업이 30초 뒤에도 남았는지 `stats.waiting()`으로 확인한다. 같은 브라우저에서 이 검사만 다시 실행하고, 생략된 항목과 시간 초과를 구분해 기록한다.

1. 아래 표에서 증상에 맞는 검사를 고른다. 빌드를 읽는 검사는 현재 커밋으로 빌드한 뒤 실행한다. `npm run perf:quick`은 정적 예산을 확인한다. 프레임 속도는 브라우저에서 별도로 잰다.
2. 끊기는 프레임은 CPU 프로필과 GPU 작업을 구분해 본다. `renderer.info.render.calls`와 `triangles`로 장면을 비교한다. 여러 패스를 그리면 같은 프레임의 같은 구간에서 측정한다. 텍스처와 지오메트리 개수만으로 사용 바이트를 단정하지 않는다.
3. 한 가지 원인만 바꾼다. 근처 물체를 반복 조회한다면 후보 수와 실제 판정 수를 먼저 센다. 후보를 좁힌 뒤 기존 방식과 같은 접촉 결과가 나오는지 비교한다. 이동, 재배치, 숨김, 지역 이탈 때 캐시가 오래된 물체를 가리키지 않게 한다.
4. 같은 조건에서 다시 측정한다. 반복 횟수, 중앙값, 긴 프레임, 그리기 횟수, 삼각형 수 중 관련 지표와 단위를 적는다. 거리와 대상을 유지한 채 비교한다. CPU만 잰 결과를 GPU나 전체 게임의 개선율로 쓰지 않는다.
5. 회귀가 생기면 변경을 줄이거나 되돌린다. 표본 부족, 시간 초과, 생략, 테스트 실패를 구별한다. 느린 소프트웨어 렌더러와 실제 기기는 별도로 기록한다.

시민 모델에 가까이 갈 때 끊기면 `public/app-ext/north-tiers.js`의 첫 생성과 재사용을 구분한다. `node tests/north-tiers.mjs`로 옷 색 변경, 자세와 해제를 확인한다. 메모리가 계속 남으면 색을 갱신하는 함수가 생성에만 쓴 면과 좌표를 붙잡는지 살핀다.

같은 Node 버전과 같은 측정 파일로 두 리비전에서 `node --expose-gc scripts/north/profile-tiers.mjs`를 실행한다. 변경 전 파일이 없으면 측정 파일만 같은 경로에 복사한다. 3m에서 인덱스, 속성, 자세 배열의 해시를 먼저 비교한다. 한 번 예열 후 새 모델 묶음 7개의 생성 시간과 가비지 수집 후 메모리 증가량(힙과 배열 버퍼)을 본다. 이 수치로 기기의 FPS나 GPU 메모리를 추정하지 않는다.

시민 파일을 다시 받았는데 플레이어만 사라지면 `public/avatar/avatar.js`에서 복구 대기 중 외모를 바꿔 본다. `node tests/avatar-recovery.mjs`로 이전 요청이 새 모델을 지우지 않는지, 복구할 때 최신 외모를 한 번만 입히는지 확인한다. 모델 파일이 든 빌드에서는 `node scripts/people-check.mjs missing`으로 실제 복구도 본다.

첫 실행을 줄일 때는 변경 전후 같은 Node 버전으로 `npm run perf:quick`을 실행한다. `tests/perf-budget.mjs`의 Entry + modulepreload에서 HTML이 요청하는 JS 개수와 압축 바이트를 읽는다. 시작 파일이 작아져도 공통 파일이 커질 수 있다. 워커를 포함하는 부팅 예산과 전체 JS도 대조하고 `npm run smoke`로 첫 이동을 확인한다. 파일 개수만으로 로딩 시간이 줄었다고 판단하지 않는다.

시작 화면에서 목적지를 바꿨는데 이전 거리의 차가 계속 만들어지면 `public/app-ext/street-ahead.js`를 `node tests/street-ahead.mjs`로 확인한다. 차량 파일을 기다리는 동안 시작을 누르거나 부산을 고르고, 데이터 절약 모드도 켜 본다. 대기가 끝난 후 이전 거리 작업과 새 파일 요청이 0건이어야 한다. 이미 만든 차량은 유지한다.

첫 화면이 계속 가려지면 `public/ui/arrive.js`를 `node tests/arrive-cover.mjs`로 검사한다. 전송 대기 타일이 있는 경우와 마지막 그림만 빠진 경우를 구분한다.

데이터 절약 모드에서 시작을 눌러도 차가 늦게 뜨면 `node tests/first-files-return.mjs`로 `public/app-ext/first-files.js`가 누르기 전과 후에 도착하는 경우를 비교한다. 시작 전에는 거리 파일을 추가로 받지 않는다. 시작 단추가 이미 비활성화됐다면 다음 클릭을 기다리지 않고 사람과 차의 파일만 한 번 준비한다.

`scripts/boot-smoke.mjs`에서 제한 시간을 넘기면 게임 시작, W키 누르기, 키 떼기, 휴대폰 저장 위치 복귀 중 어디서 멈췄는지 기록한다. 로딩 비율과 `__game.worldFrames`가 함께 움직이는지 본다. 진단 중 나중에 성공했어도 원래 시간 초과를 기록하고, 같은 커밋의 원격 검사와 구분한다.

평양 모바일 로딩 85%에서 멈추거나 W 키를 떼도 진행이 없으면 같은 빌드에서 `BOOT_TRACE=1 npm run smoke`를 실행한다. `phone`과 `desktop`을 나눠 마지막 두 `[load]` 줄을 비교한다. `world`가 늘고 `draw`가 그대로라면 로딩 화면 뒤에서 그림을 건너뛸 수 있다. `inFlight`와 `queued`가 0이어도 `work`가 남거나 `cars`, `npc`가 아직 준비되지 않을 수 있다. `public/ui/arrive.js`의 종료 조건을 확인한다. `[walk]`는 W 키 상태를 다음 월드 프레임에서 확인했을 때 찍힌다.

## English

WebGPU hooks for glass reflections or disappearing thin rails belong to `node tests/webgpu-hooks.mjs --target --frames`. Compare the same scene with `node tests/webgpu-hooks.mjs --gl --frames`. This group also checks trails, callbacks before a draw and late textures.

For broken WebGPU shadows or sign letters, compare `node tests/webgpu-hooks.mjs --target --models` with `node tests/webgpu-hooks.mjs --gl --models`. On a timeout, separate the last completed sample from the next one. For example, `points` runs after `bent`. Report a missing adapter as a skipped run.

For low FPS while flying, use `npm run perf -- --flight-only` to measure frame times and GPU uploads. Pin the build, coordinates, camera, route, quality, viewport, device and renderer. Compare first visits and warm returns separately.

For mobile memory issues, run `node tests/phone-memory.mjs` to check buffer sizes and texture compression. If only `wide` is missing from the list, inspect `stats.waiting()` after 30 seconds for pending work in `public/lib/tex-pack.js`. Rerun in isolation on the same browser and record skips separately from timeouts.

1. Pick the relevant check below. Rebuild the current commit before a check that reads the build. `npm run perf:quick` measures static budgets. Measure actual frames in a browser.
2. Separate CPU traces from GPU work. Compare `renderer.info.render.calls` and `triangles` at the same point in the frame across render passes. Texture and geometry counts alone cannot tell you the bytes held.
3. Change one cause. For repeated spatial queries, count candidates and exact tests. Compare contact results against the previous path. Move, replace, hide and unload objects to catch stale references.
4. Repeat under the same conditions. Record sample count, median, slow frames, calls or triangles with units as appropriate. Preserve the view and workload. A CPU microbenchmark supports a claim about that operation only.
5. Narrow or revert regressions. Separate insufficient samples, timeout, skipped checks and failures. Report software rendering and device results separately.

For stutter when approaching a citizen model, separate the first build in `public/app-ext/north-tiers.js` from reuse. Check seasonal colour, poses and disposal with `node tests/north-tiers.mjs`. If memory stays high, check whether the repaint callback retains temporary faces and coordinates.

Run `node --expose-gc scripts/north/profile-tiers.mjs` on both revisions with the same Node version and script. Copy just the probe to the same path if the old revision lacks it. Compare the digest of indices, attributes and pose buffers at 3 m first. One warm-up precedes seven fresh batches. Read build time and retained heap plus array buffer growth per batch after garbage collection. These CPU measurements cannot predict device FPS or GPU memory.

If the crowd returns but the player is missing, change the profile in `public/avatar/avatar.js` during the retry delay. Run `node tests/avatar-recovery.mjs` to check that a late result cannot remove a replacement and only the latest profile is worn on recovery. With a build containing the model packs, run `node scripts/people-check.mjs missing` to check real recovery too.

For startup changes run `npm run perf:quick` on both revisions with the same Node version. In `tests/perf-budget.mjs`, Entry + modulepreload reports JS files requested by the HTML and their gzip bytes. A smaller entry can hide a larger shared chunk. Compare the boot budget including workers and total JS too. Check first movement with `npm run smoke`. A count of requests cannot establish elapsed load time.

If the old street keeps loading after changing the starting point on the start screen, check `public/app-ext/street-ahead.js` with `node tests/street-ahead.mjs`. While traffic waits for files, press Start, pick Busan or turn on data saver. After the wait, expect zero new jobs and file requests for the old street. Keep cars already made.

If the loading screen stays up, check `public/ui/arrive.js` with `node tests/arrive-cover.mjs` to distinguish pending tile uploads from a missing final picture.

If cars arrive late in data saver mode, run `node tests/first-files-return.mjs`. Load `public/app-ext/first-files.js` both before and after pressing Start. Check for no extra street downloads before the press. Once the press disables the button, the people and car files should start once without waiting for a second click.

For a timeout in `scripts/boot-smoke.mjs` identify the stage that stopped progressing. Check startup, W press, W release and mobile location recovery separately. Compare the loading percentage with `__game.worldFrames`. Keep the original timeout in the report even if a diagnostic run eventually finishes. Give the remote result for the same commit separately.

If Pyongyang mobile loading stalls at 85% or walking stalls on W release, run `BOOT_TRACE=1 npm run smoke` on the same build. Compare the last two `[load]` lines for `phone` and `desktop` separately. When `world` advances without `draw`, the cover can be skipping pictures. Even with `inFlight` and `queued` at zero, `work` can remain and `cars` or `npc` may still be loading. Check the exit conditions in `public/ui/arrive.js`. A `[walk]` line confirms the W key state in a later world frame.

## 검사 선택 / Choose checks

PR의 `Cost:`에는 변경으로 늘거나 줄어든 양을 부호와 단위로 쓴다. 예를 들어 유지 메모리가 17.5MB에서 17.6MB가 됐다면 `Cost: +0.1 MB`다. 총량, 측정 조건, 한 번만 드는 준비 시간은 본문에 따로 쓴다. 부호가 없는 수치는 증가로 계산된다.

휴대폰 드로콜이 한도를 초과하면 새 빌드에서 `node tests/scene-cost.mjs`를 실행한다. 휴대폰과 PC 각각 네 방향의 최댓값을 본다. 같은 장면도 품질과 화면 픽셀 비율(DPR)이 다르면 그리는 물체가 달라진다. 위치와 방향, 품질, DPR이 같은 표본끼리 비교하고 한도를 넘은 실행도 남긴다.

휴대폰에서 오래 날 때 화면 끊김이 생기면 `node tests/flight-waste.mjs`에서 강남과 평양을 따로 본다. 각 지역의 20초 비행에서 타일이 최소 20개인지, 타일당 미회수 버퍼가 지역별 한도 안에 드는지 모두 확인한다. 타일 표본이 부족하면 같은 빌드에서 다른 브라우저 검사를 멈추고 단독 실행한다.

시야 계산 버퍼가 비행 뒤에도 남으면 `public/props-ext/view-cull.js`의 `toCells`가 만든 배열을 확인한다. `node tests/view-cull.mjs`로 같은 카메라에서 배치 변경 후 보이는 물체를 비교한다. 내부 배열을 반환해도 외부에서 읽는 표와 원본 행렬은 유지해야 한다.

비행 메모리 검사는 `dist`를 읽는다. `flight-waste.mjs`가 선택되면 브랜치를 바꾼 뒤 먼저 빌드한다. 이전 빌드로 검사했다면 새 빌드에서 해당 검사만 다시 실행한다.

Report signed differences with units on the PR's `Cost:` line. A retained heap change from 17.5 MB to 17.6 MB is `Cost: +0.1 MB`. Keep totals, conditions and one-time setup measurements in the body. Unsigned amounts count as increases.

For “scene cost over its ceiling”, run `node tests/scene-cost.mjs` on the current build. Read phone draws and desktop draws separately. Use the largest of the four views for each. Compare the same place, direction, quality and device pixel ratio (DPR). Keep both results if one run exceeded the limit at a different DPR.

For stutter during a long flight on a phone, compare Gangnam and Pyongyang separately in `node tests/flight-waste.mjs`. Each 20 second flight needs at least 20 tiles and must stay within its own buffer limit per tile. If you see “the flight did not run”, record the tile count first. Rerun the same build without competing browser checks before interpreting how much memory per tile waits for the clean up.

If `toCells` in `public/props-ext/view-cull.js` leaves a buffer after flight, use `node tests/view-cull.mjs` to compare visible parts at the same camera after a placement change. An ArrayBuffer transfer may release private tables. Keep borrowed tables and the original matrices readable.

The flight memory test reads `dist`. When `flight-waste.mjs` is selected, build after switching branches. If a test read the previous build, rerun just that test on the current build.

| Question / 확인 대상 | Run from the repository root / 저장소 루트에서 실행 |
| --- | --- |
| Scope / 영향 범위 | `npm run ci:plan -- origin/main` |
| Build and compressed size / 빌드와 압축 크기 | `npm run perf:quick` |
| Startup, controls and mobile resume / 시작, 키 입력과 모바일 저장 위치 복귀 | `npm run smoke` |
| Walking contact cost before and after optimization / 보행 충돌 최적화 전후 비교 | `node scripts/bench-street-decks.mjs` |
| Buffers left by flight / 비행 뒤 남는 버퍼 | `node scripts/ci-tests.mjs only flight-waste.mjs` |
| Render budgets / 렌더링 예산 | `npm run perf -- --render-only` |
| Flight and uploads / 비행과 업로드 | `npm run perf -- --flight-only` |
| Signal clearance and setup / 신호등과 차량 준비 | `npm run shaders`, `node tests/road-graph-size.mjs`, `node scripts/bench-traffic-setup.mjs` |
| Prop contact cost / 소품 발판 비용 | `node scripts/bench-street-tops.mjs` |
| Repeated travel / 반복 이동 | `node tests/memory-growth.mjs` |

`src/traffic/road-graph.js`에서 차량 준비가 느리거나 신호등이 차도에 서면 먼저 좁은 구역의 조각 수와 긴 도로의 좌표 위치가 16비트를 넘는 경우를 검사한다. 비교할 때는 신뢰하는 두 작업 폴더에서 `npm run shaders`를 실행하고 `node scripts/bench-traffic-setup.mjs` 뒤에 기존 폴더 경로를 붙인다. 현재 지도에서 신호등과 정류장, 차도 중앙과 여유 폭 양쪽의 판정을 대조한다. 전체 생성 시간과 가장 긴 작업 구간은 CPU 시간이다. 실제 시작 시간은 같은 기기에서 따로 잰다.

For slow traffic setup or signals in the road, check `src/traffic/road-graph.js` for counts in a dense cell and coordinate offsets on a long road that exceed 16 bits. In two trusted checkouts run `npm run shaders`, then append the baseline path to `node scripts/bench-traffic-setup.mjs`. It uses the current checkout's map to compare signals, stops and clearance at road centres and on both sides of the margin. Total build time and the longest step measure CPU work. Measure actual startup on the same device separately.

보행 측정 명령 끝에 비교할 로컬 작업 폴더를 붙이면 양쪽에서 같은 경로를 걷는다. 신뢰하는 코드만 사용한다. 발, 머리, 손잡이 결과를 대조한 뒤 지붕 수별로 중앙값을 본다. 소품이 드문 곳과 잦은 재배치도 확인한다.

Append a trusted local checkout path to the walking benchmark to replay the same path on both versions. Compare foot, head and grip results before reading median times by roof count. Include sparse scenes and frequent rebuilds.

발판 측정은 같은 충돌 코드에 두 버전의 소품 모듈을 넣고 2,304개 지점에서 높이를 대조한다. `replace`는 32번마다 소품을 다시 배치한다. 고정된 물체에서 빨라져도 재배치가 느려지지 않았는지 따로 확인한다.

The prop benchmark uses one collider implementation for both versions of the prop module. It compares support heights at 2,304 points. Check the `replace` row separately. It changes prop identities every 32 queries to expose the cost of rebuilding cached data.

Read [local lifetimes / 지역별 로드와 해제](../../../docs/LOCAL-FEATURES.md) before adding an update loop. Run timing-sensitive browser checks one at a time. 새 갱신 루프를 넣기 전에 지역별 로드와 해제 규칙을 읽고, 시간에 민감한 브라우저 검사는 하나씩 실행한다.

[Routing, sources and updates / 선택, 출처와 갱신](../../../docs/GAME-SKILLS.md)
