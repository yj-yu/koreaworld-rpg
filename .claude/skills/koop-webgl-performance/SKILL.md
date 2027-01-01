---
name: koop-webgl-performance
description: Measure and reduce KO-OP WebGL frame cost, streaming stalls, upload waste, memory growth, or startup size. WebGL 프레임 지연, 스트리밍, 메모리 증가, 업로드와 시작 용량을 비교합니다.
---

# KO-OP performance / 성능 점검

[한국어](#한국어) | [English](#english)

## 한국어

최적화 전에 화면이 버벅이는 지점을 정한다. 버전, 좌표, 카메라 방향, 이동 경로, 품질, 화면 크기, 기기와 렌더러를 고정한다. 처음 로드한 구간과 다시 지나는 구간은 따로 비교한다.

휴대폰 메모리 문제는 `node tests/phone-memory.mjs`로 버퍼 크기와 텍스처 압축을 확인한다. 압축 목록에서 `wide`만 빠지면 `public/lib/tex-pack.js`의 작업이 30초 뒤에도 남았는지 `stats.waiting()`으로 확인한다. 같은 브라우저에서 이 검사만 다시 실행하고, 생략된 항목과 시간 초과를 구분해 기록한다.

1. 아래 표에서 증상에 맞는 검사를 고른다. 빌드를 읽는 검사는 현재 커밋으로 빌드한 뒤 실행한다. `npm run perf:quick`은 정적 예산을 확인한다. 프레임 속도는 브라우저에서 별도로 잰다.
2. 끊기는 프레임은 CPU 프로필과 GPU 작업을 구분해 본다. `renderer.info.render.calls`와 `triangles`로 장면을 비교한다. 여러 패스를 그리면 같은 프레임의 같은 구간에서 측정한다. 텍스처와 지오메트리 개수만으로 사용 바이트를 단정하지 않는다.
3. 한 가지 원인만 바꾼다. 근처 물체를 반복 조회한다면 후보 수와 실제 판정 수를 먼저 센다. 후보를 좁힌 뒤 기존 방식과 같은 접촉 결과가 나오는지 비교한다. 이동, 재배치, 숨김, 지역 이탈 때 캐시가 오래된 물체를 가리키지 않게 한다.
4. 같은 조건에서 다시 측정한다. 반복 횟수, 중앙값, 긴 프레임, 그리기 횟수, 삼각형 수 중 관련 지표와 단위를 적는다. 거리와 대상을 유지한 채 비교한다. CPU만 잰 결과를 GPU나 전체 게임의 개선율로 쓰지 않는다.
5. 회귀가 생기면 변경을 줄이거나 되돌린다. 표본 부족, 시간 초과, 생략, 테스트 실패를 구별한다. 느린 소프트웨어 렌더러와 실제 기기는 별도로 기록한다.

시민 파일을 다시 받았는데 플레이어만 사라지면 `public/avatar/avatar.js`에서 복구 대기 중 외모를 바꿔 본다. `node tests/avatar-recovery.mjs`로 이전 요청이 새 모델을 지우지 않는지, 복구할 때 최신 외모를 한 번만 입히는지 확인한다. 모델 파일이 든 빌드에서는 `node scripts/people-check.mjs missing`으로 실제 복구도 본다.

`scripts/boot-smoke.mjs`에서 제한 시간을 넘기면 게임 시작, W키 누르기, 키 떼기, 휴대폰 저장 위치 복귀 중 어디서 멈췄는지 기록한다. 로딩 비율과 `__game.worldFrames`가 함께 움직이는지 본다. 진단 중 나중에 성공했어도 원래 시간 초과를 기록하고, 같은 커밋의 원격 검사와 구분한다.

## English

Find a reproducible stutter before optimizing. Pin the build, coordinates, camera, route, quality, viewport, device and renderer. Compare first visits and warm returns separately.

For mobile memory issues, run `node tests/phone-memory.mjs` to check buffer sizes and texture compression. If only `wide` is missing from the list, inspect `stats.waiting()` after 30 seconds for pending work in `public/lib/tex-pack.js`. Rerun in isolation on the same browser and record skips separately from timeouts.

1. Pick the relevant check below. Rebuild the current commit before a check that reads the build. `npm run perf:quick` measures static budgets. Measure actual frames in a browser.
2. Separate CPU traces from GPU work. Compare `renderer.info.render.calls` and `triangles` at the same point in the frame across render passes. Texture and geometry counts alone cannot tell you the bytes held.
3. Change one cause. For repeated spatial queries, count candidates and exact tests. Compare contact results against the previous path. Move, replace, hide and unload objects to catch stale references.
4. Repeat under the same conditions. Record sample count, median, slow frames, calls or triangles with units as appropriate. Preserve the view and workload. A CPU microbenchmark supports a claim about that operation only.
5. Narrow or revert regressions. Separate insufficient samples, timeout, skipped checks and failures. Report software rendering and device results separately.

If the crowd returns but the player is missing, change the profile in `public/avatar/avatar.js` during the retry delay. Run `node tests/avatar-recovery.mjs` to check that a late result cannot remove a replacement and only the latest profile is worn on recovery. With a build containing the model packs, run `node scripts/people-check.mjs missing` to check real recovery too.

For a timeout in `scripts/boot-smoke.mjs` identify the stage that stopped progressing. Check startup, W press, W release and mobile location recovery separately. Compare the loading percentage with `__game.worldFrames`. Keep the original timeout in the report even if a diagnostic run eventually finishes. Give the remote result for the same commit separately.

## 검사 선택 / Choose checks

비행 메모리 검사는 `dist`를 읽는다. `flight-waste.mjs`가 선택되면 브랜치를 바꾼 뒤 먼저 빌드한다. 이전 빌드로 검사했다면 새 빌드에서 해당 검사만 다시 실행한다.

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
| Prop contact cost / 소품 발판 비용 | `node scripts/bench-street-tops.mjs` |
| Repeated travel / 반복 이동 | `node tests/memory-growth.mjs` |

보행 측정 명령 끝에 비교할 로컬 작업 폴더를 붙이면 양쪽에서 같은 경로를 걷는다. 신뢰하는 코드만 사용한다. 발, 머리, 손잡이 결과를 대조한 뒤 지붕 수별로 중앙값을 본다. 소품이 드문 곳과 잦은 재배치도 확인한다.

Append a trusted local checkout path to the walking benchmark to replay the same path on both versions. Compare foot, head and grip results before reading median times by roof count. Include sparse scenes and frequent rebuilds.

발판 측정은 같은 충돌 코드에 두 버전의 소품 모듈을 넣고 2,304개 지점에서 높이를 대조한다. `replace`는 32번마다 소품을 다시 배치한다. 고정된 물체에서 빨라져도 재배치가 느려지지 않았는지 따로 확인한다.

The prop benchmark uses one collider implementation for both versions of the prop module. It compares support heights at 2,304 points. Check the `replace` row separately. It changes prop identities every 32 queries to expose the cost of rebuilding cached data.

Read [local lifetimes / 지역별 로드와 해제](../../../docs/LOCAL-FEATURES.md) before adding an update loop. Run timing-sensitive browser checks one at a time. 새 갱신 루프를 넣기 전에 지역별 로드와 해제 규칙을 읽고, 시간에 민감한 브라우저 검사는 하나씩 실행한다.

[Routing, sources and updates / 선택, 출처와 갱신](../../../docs/GAME-SKILLS.md)
