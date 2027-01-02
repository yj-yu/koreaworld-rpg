---
name: koop-scene-lifetime
description: Check KO-OP landmark loading, early departures, returns, duplicate meshes, shader cancellation and shared GPU buffer ownership. 건물 로딩 중 이탈과 재방문, 모델 중복, 셰이더 준비 취소와 버퍼 소유권을 확인합니다.
---

# 건물 로딩과 재방문 / Loading a building twice

## 한국어

코엑스 재방문 때 건물이 사라지거나 두 겹으로 보이면 `node tests/landmark-merge.mjs`부터 실행한다. 저장소 루트에서 프로젝트의 Node 버전과 의존성, 코엑스 모델을 준비한다. 이 검사는 실제 로더와 모의 렌더러를 사용한다. 브라우저의 프레임 시간은 별도로 측정한다.

“건물에 다시 돌아왔더니 사라져요”처럼 복귀 후 모델이 보이지 않으면 `src/landmarks/index.js`에서 확인한다. `node tests/landmark-merge.mjs`는 첫 방문의 셰이더 준비를 보류하고 30km 밖으로 나갔다가 같은 위치로 돌아온다. 새 모델이 연결된 뒤 첫 준비를 끝낸다. 방문 번호와 진행 중인 요청, 화면에 연결된 부품의 개수와 순서, 재질 해제를 확인한다. 이전 방문이 새 모델을 지웠는지는 두 작업이 끝난 뒤 확인한다.

방문을 취소했는데 건물 조립이 계속되거나 공유 버퍼가 비면 `src/landmarks/merge-glb.js`와 `node tests/landmark-merge.mjs`를 확인한다. 첫 부품 전, 조립 중간, 셰이더 준비 중에 각각 중단한다. 취소한 방문이 새로 만들고 아직 공개하지 않은 배열만 비운다. 공유 원본과 이미 공개된 배열은 읽을 수 있어야 한다. `ArrayBuffer.transfer`가 없는 환경에서는 배열 분리 검사를 건너뛴 사실을 기록한다.

건물을 떠나도 셰이더 준비가 계속되면 `node tests/zero-hitch-skip.mjs`에서 `src/zero-hitch.js`의 다음 요청과 완료 확인 횟수를 비교한다. 이미 제출한 작업은 끝날 수 있다. 다른 건물이 쓰는 프로그램과 다음 방문의 재질이 유지되는지 확인한다.

한 건물을 오가면 GPU 메모리가 계속 늘어나는 경우 `public/lib/geometry-rest.js`와 `node tests/webgpu-memory.mjs`에서 같은 카메라로 버퍼 수와 그림 차이를 함께 본다. Chromium과 WebGPU 지원 여부를 적고 실행하지 못한 항목을 구분한다.

브라우저에서는 먼 곳, 첫 접근, 로딩 중 이탈, 같은 곳 복귀, 다시 이탈 순으로 재현한다. 모델이 하나인지, 입구 동작과 충돌이 남거나 사라지지 않았는지도 확인한다.

새 사례를 추가할 때는 먼저 이전 코드에서 실패하는 순서와 중단하지 않은 정상 방문을 기록한다. 한영 예제, 해당 테스트와 `node tests/game-skills.mjs`의 검색 검사를 같이 고친다.

## English

For “Coex vanishes when I come back” or a building appearing twice, run `node tests/landmark-merge.mjs`. Use the project Node version, dependencies and the Coex model from the repository root. The test uses the real loader with a mock renderer. Measure browser frame times separately.

For a return to the same landmark, follow `src/landmarks/index.js` in `node tests/landmark-merge.mjs`. Hold the first shader preparation, move 30 km away, come back and attach the second model. Finish the first request last. Check the visit number, active request, child count and order, and material disposal. Distance alone cannot tell these visits apart.

If cleanup would dispose shared geometry, inspect `src/landmarks/merge-glb.js` with `node tests/landmark-merge.mjs`. Cancel before the first part, midway through a merge and during warm-up. The assertion `release the unpublished merge on cancellation during warm-up` covers private arrays from this attempt. Keep shared source buffers and published geometry readable. Record when the runtime lacks `ArrayBuffer.transfer` and the detachment check did not run.

For startup cancellation during warmup or a player who left during shader warmup, check `src/zero-hitch.js` with `node tests/zero-hitch-skip.mjs`. Check both requests and completion polls. Already submitted work can finish. Keep programs needed by other buildings and materials in the next visit alive.

For GPU memory growth on repeated visits, check `public/lib/geometry-rest.js` and run `node tests/webgpu-memory.mjs` and compare buffer counts and pixel differences with the same camera. Record Chromium and WebGPU support and any skipped cases.

In the browser start far away, approach, leave while loading, return and leave again. Check for one visible model and for doors, prompts and collisions that appear and retire with the site.

For a new case, capture the failing order on the old revision and an uninterrupted visit. Change both language examples, the corresponding test and its lookup in `node tests/game-skills.mjs` together.
