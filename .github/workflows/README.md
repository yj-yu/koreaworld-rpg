# KO-OP CI

[한국어](#최소-검사-원칙), [English](#minimum-ci-coverage)

## 최소 검사 원칙

**변경으로 깨질 수 있는 동작을 확실하게 잡는 가장 작은 검사를 사용합니다.** 일반 PR의 목표는 5분 이내입니다. 시간을 맞추려고 합격 기준을 낮추거나 실패한 검사를 건너뛰지 않습니다.

1. **무엇이 깨지면 실패해야 하는지 먼저 정합니다.** 기존 검사가 같은 오류를 잡으면 재사용합니다. 빠진 조건만 기존 검사에 추가하고 빌드, 브라우저 기동, 작업을 중복하지 않습니다.
2. **변경된 기능과 영향을 받는 경로만 선택합니다.** 공통 코드는 영향을 받는 기능을 함께 검사합니다. 직접 참조로 찾기 어려운 기능은 [검사 선택 규칙](../../scripts/ci-tests.mjs)에 연결합니다.
3. **대표 사례와 필요한 경계값만 남깁니다.** 시뮬레이션은 필수 동작을 관측하면 끝냅니다. 상한까지 관측하지 못하면 실패합니다. 성능 측정에 필요한 표본과 기존 허용치는 유지합니다.
4. **비용을 확인합니다.** `npm run ci:plan`으로 관련 검사 선택을 확인하고 `npm run ci:related`로 실행합니다. 범위를 늘릴 때는 기존 검사가 놓치는 오류와 추가 소요 시간을 PR에 적습니다.

예를 들어 비행 검사는 각 방향에서 지도 반영 10회 이상, 목표 속도, 업로드와 자원 해제를 모두 확인하면 다음 방향으로 넘어갑니다. 장거리 비행은 수동 `flight-stress`에서 확인합니다.

### 실행 범위

[PR 검사](ci.yml)는 먼저 `plan`이 바뀐 파일 목록만 읽어 필요한 검사를 고릅니다. 그다음 `build`(빌드, 용량, 기동, 에셋, 번역)와 고른 렌더링, 비행, UI, 기능 검사가 각자 러너에서 동시에 시작합니다. 화면 검사는 [공통 작업](../actions/verify/action.yml)으로 직접 빌드합니다. 다른 작업의 빌드를 기다리는 것보다 빠르기 때문입니다. 이미 `render`를 실행하고 `build`가 장면 비용과 메모리 증가를 모두 검사할 때는 선택된 비행 버퍼와 시민 모델 누락 검사도 `render`가 맡습니다. 네 검사가 모두 선택됐는데 렌더링 작업이 없고 화면 검사가 집만 다루는 경우에는 집 화면을 확인한 뒤 같은 빌드로 비행 버퍼를 검사합니다. 비행 표본은 항상 단독으로 측정합니다. 기능 검사가 짧으면 `build`가 함께 돌리고, 길면 소요 시간에 맞춰 `tests-1`~`tests-3`으로 나눕니다. 프레임 시간을 재는 검사는 `tests-1`에서 하나씩 먼저 돌립니다. 검사가 읽지 않는 검토 사진과 원자료 폴더는 내려받지 않습니다. 나머지 파일은 Pages가 하루 한 번 저장한 `main` 사본에서 시작해 새로 바뀐 것만 받습니다. 선택한 검사가 모두 성공해야 verify가 통과합니다. 일반 PR과 엔진 PR 모두 5분, 야간은 15~20분이 목표입니다. 실제 소요 시간은 변경 범위와 러너에 따라 다릅니다.

게임 스킬이나 공용 스킬 연결(`.agents/skills/koop`), `AGENTS.md`, `CLAUDE.md`, `docs/GAME-SKILLS.md` 또는 `package.json`을 바꾸면 기존 `build`에서 의존성을 설치하기 전에 `node scripts/game-skills.mjs --check`를 실행합니다. 예제에 쓰는 파일을 옮기거나 지울 때도 경로와 양쪽 언어의 명령을 검사합니다. 문서 안의 명령은 실행하지 않습니다.

`claude/` 브랜치는 병합을 청하기 전까지 푸시마다 `build`만 짧게 돌립니다(이름 `quick`). `ready to merge` 라벨이나 `full check` 라벨을 붙이면 전체 검사가 시작되고, `verify`는 전체 검사에만 나옵니다. 다른 브랜치와 포크는 푸시마다 전체 검사를 돌립니다. 새 푸시는 같은 PR의 옛 검사를 취소합니다. 5분이 지나도 끝나지 않는 기능 검사는 멈추고 이름을 남깁니다.

### 병합 열차

`node scripts/merge-train.mjs add PR번호`(또는 `ready to merge` 라벨)로 탑니다. 검사가 도는 중에 타도 되고, 통과하면 저절로 병합됩니다.

1. [병합 열차](merge-train.yml)는 자기 검사를 통과한 PR을 모두 최신 `main` 위에 합치고, 합친 결과 하나에 [PR과 같은 검사](checks.yml)를 돌립니다. PR이 열 개여도 검사는 한 번입니다. 빠지는 검사는 없습니다. `src/`, `public/`, `data/shaders/`를 바꾸는 PR은 설명에 `Cost:` 한 줄이 필요합니다 (예: `Cost: none`, `Cost: +1 draw, +0.05 ms`). 고른 60 fps가 될 때까지 그리기 2회, 0.1 ms, 2 MB를 넘게 더하는 PR은 태우지 않습니다. 같은 PR이나 이미 병합된 PR에서 줄인 만큼은 뺍니다 (예: `Cost: +5 draws, -6 draws (PR 749)`). `urgent` PR은 예외입니다. 삼각형은 [장면 검사](../../tests/scene-cost.mjs)에서 모바일 최저 화질을 모사해 검사합니다. 각 방향에서 문화재 실측 모델을 제외한 뒤 한 장소의 12방향 중앙값이 설계 목표인 100만을 넘으면 경고하고 150만을 넘으면 실패합니다.
2. 통과하면 PR마다 병합 커밋을 남기며 한꺼번에 `main`에 들어갑니다. 열리는 중이거나 놀이 중인 사람을 덜 건드리도록 사이트 배포는 20분에 한 번까지만 합니다. 급한 수정은 `urgent` 라벨도 붙이면 따로 한 묶음으로 먼저 검사하고, 들어가는 즉시 배포합니다. 배포한 뒤에는 실제 사이트를 PC와 휴대폰 설정으로 켜 보고, 두 번 다 켜지지 않으면 직전 정상판을 다시 올립니다 (`scripts/live-check.mjs`).
3. 기능 검사가 실패하면 [짧은 작업](merge-train-blame.yml)이 실패한 검사만 다시 돌리며 PR을 반씩 나눠 원인 PR을 모두 찾습니다. 다른 이유로 실패하면 반으로 나눠 다시 검사합니다. 원인 PR만 라벨이 떨어지고 이유가 댓글로 달립니다. 나머지는 계속 갑니다. `main`만으로도 실패하는 검사는 누구 탓도 하지 않습니다. 모두 자리를 지키고, 고치는 PR이 타면 함께 다시 검사합니다.
4. 검사하는 동안 다른 병합이 `main`에 들어왔으면, 통과한 묶음은 그대로 두고 새 변경과 겹치는 검사만 새 `main`에서 다시 돌립니다. 겹치지 않으면 바로 들어갑니다.

한 번에 두 묶음까지만 검사해 러너를 남겨 둡니다. 두 묶음은 서로 기다리지 않습니다. 앞 묶음이 도는 동안 세 개 이상이 준비되면 앞 묶음 위에 이어 붙여 바로 검사합니다. 앞 묶음이 실패하면 뒤 묶음의 결과는 버리고 다시 합치며, 누구 탓도 하지 않습니다. 먼저 탄 PR과 같은 줄을 고친 PR은 다음 열차를 기다립니다. 포크에서 온 PR은 라벨을 붙인 뒤 새 커밋이 올라오면 내립니다. `.github/`를 바꾸는 PR은 태우지 않습니다. `node scripts/merge-train.mjs list`는 기다리는 PR을, `node scripts/merge-train.mjs remove PR번호`는 내리기입니다. 검사 중에 내리면 1분 안에 그 검사를 멈추고 나머지끼리 다시 시작합니다. 쓰기 권한이 있는 작업은 `main`의 스크립트만 실행하고 PR 코드는 읽기 권한만 있는 검사에서 실행합니다.

병합 뒤 코드가 예전 상태로 돌아갔다는 안내를 받으면 표시된 두 커밋 사이의 변경과 PR을 비교합니다. 오래된 메인을 첫 부모로 삼고 더 최신 메인을 이미 포함한 브랜치를 합치면 충돌 없이도 기능이 사라질 수 있습니다. `git diff --stat origin/main...HEAD`에서 의도하지 않은 삭제를 확인합니다. 빠진 동작과 검사만 복원하고 양쪽의 기능을 확인한 뒤 다시 합류합니다.

### main이 움직였을 때

직접 병합하는 PR에만 해당합니다.


통과한 뒤 `main`에 다른 PR이 들어가도 처음부터 다시 돌리지 않습니다. `npm run ci:fresh -- PR번호`가 검사한 병합 이후 `main`과 PR이 바꾼 것을 비교합니다.

| 결과 | 조건 | 할 일 |
|---|---|---|
| 병합 가능 | `main`이 관련 없는 파일만 바꿈 | 바로 병합 |
| 겹치는 검사 필요 | 같은 파일, 기능 검사, 렌더링이나 비행 예산, `src`, 번역 사전, 빌드 도구가 겹침 | `npm run ci:fresh -- PR번호 --run`이 합친 결과에서 겹치는 검사만 돌림 (빌드와 기동, 기능 검사, 필요한 예산). 통과하면 병합. `--merge`는 통과하자마자 병합까지 함 |
| 새 CI 필요 | 의존성이나 검사 작업이 바뀜, 겹치는 기능 검사가 10분을 넘음, 결과가 하루를 넘김 | `main`을 병합하고 CI를 다시 통과 |

돌리는 동안 `main`이 또 움직이면 통과한 지점부터 새로 들어온 변경만 다시 비교합니다. 이미 통과한 부분은 되풀이하지 않습니다.

`--run`은 PR의 코드를 내 컴퓨터에서 실행하므로 내용을 읽은 PR에만 씁니다. 외부 PR은 CI를 다시 돌립니다. 배포 전에는 Pages가 실제 `main`에서 빌드, 용량, 기동, 번역을 한 번 더 검사하고 실패하면 배포하지 않습니다. 나머지 조합은 야간 검사가 확인합니다.

GitHub Actions에서 게임 화면을 여는 검사는 최저화질과 그림자 끄기로 시작합니다. PC는 `touch=0&lowspec=1`, 터치는 `touch=1&lowspec=1`을 사용합니다. 화질 전환은 GPU가 없는 단위 검사에서 확인하며, 로컬 브라우저의 화질 전환 검사와 성능 비교는 그대로 유지합니다.

| 변경 또는 실행 방식 | 추가 검사 |
|---|---|
| UI, 번역, NPC | 공용 UI와 번역은 PC와 모바일에서 한국어와 영어로 검사합니다. 의상, 아바타, 걸음걸이, 발 그림자 등 등록된 외형 모듈만 바꾸면 해당 Node 검사만 추가합니다. 다른 NPC 파일은 기존 UI 검사를 유지합니다. |
| 북부 지도와 DMZ | 독립된 기능 검사와 전용 데이터는 해당 기능만 검사합니다. 공용 로더, 지도 색인, 미등록 지도 데이터는 `north-map`을 실행합니다. 야간과 수동 전체 검사는 통합 범위를 유지합니다. |
| 서울 청크와 생성 데이터 | 청크와 지형은 운동장, 도로와 건물 청크는 디지털 트윈, 지형 타일은 한강 반사를 검사합니다. 랜드마크 목록은 도감과 한강 반사, 교통 차량 팩은 야간 등화를 검사합니다. 트윈이 읽는 연구 표 세 문서도 검사 대상입니다. |
| 도로 GeoJSON 변환 | SHP와 XLSX 변환은 기존 임시 샘플로, HD 타일 내보내기는 합성 타일 한 장으로 검사합니다. |
| 차량 모델 생성기와 팩, 차량 관리, 지역 지형 | 각각 전조등과 외형, 택시 승하차, 고속 이동 중 해안 높이 검사 |
| `package.json`의 보조 명령 | `pc:*`, `test:pc-*`는 PC 호환성을 검사합니다. `test`나 `test:*`에서 `node tests/파일명.mjs` 항목만 추가하거나 빼면 해당 검사만 선택합니다. 다른 파일은 각자 필요한 검사를 유지합니다. 의존성, 잠금 파일, 빌드 명령이나 알 수 없는 변경에는 전체 UI, 렌더링, 비행 검사를 적용합니다. |
| 렌더러, 카메라, 셰이더 | `npm run perf -- --render-only`로 PC,모바일 그리기 비용, 카메라, 시간대,차량 교체 시 GPU 메모리 확인 |
| 청크, 스트리밍, GPU 업로드 | `npm run perf -- --flight-only`로 세 방향의 짧은 비행 확인 |
| 공통 엔진, 성능 검사 코드 또는 두 영역을 모두 변경 | 두 검사 각 1회 |
| 매일 02:17 KST 또는 수동 `nightly` | 모든 기능의 대표 사례, UI 전체, 온라인 지형 표본, Blender, 장면,모바일,메모리 검사와 통과 후 짧은 비행 |
| 수동 `full` | 원래 지역과 시뮬레이션 범위, 전체 지형, Blender, UI 전체, 장면 통과 후 방향별 600틱 장거리 비행 |

생성 결과가 오래됐다면 해당 명령만 실행하고 변경된 파일을 함께 커밋합니다. 운동장은 `node scripts/build-playgrounds.mjs`, 트윈은 `node scripts/build-twin-validation.mjs`, 한강 반사는 `node scripts/patches/han-water.mjs --write`, 도감은 Playwright Chromium이 설치된 환경에서 `python3 scripts/project-atlas/render.py`를 사용합니다. 차량 등화는 모델의 실제 렌즈 위치와 대조한 뒤 `node tests/regional-night-lights.mjs`로 확인합니다.

야간에는 기존 두 러너를 함께 사용합니다. `verify`에서 병렬 실행을 허용한 검사와 나머지 단독 검사를 실행합니다. `browser`에서는 브라우저 검사가 끝난 뒤 지역과 교통 검사를 하나씩 실행합니다. 로컬에서 각각 `npm run ci:nightly -- --hosted verify`와 `npm run ci:nightly -- --hosted browser`로 재현할 수 있습니다. 공통 빌드와 전용 검사는 별도입니다.

예약된 야간 검사가 실패하면 `report`가 실패한 단계와 테스트를 적은 이슈를 엽니다. 이미 열린 이슈가 있으면 댓글을 달고, 다음 야간 검사가 통과하면 닫습니다. 수동 실행은 이슈를 만들지 않습니다. `GITHUB_REPOSITORY=yj-yu/koreaworld-rpg GITHUB_RUN_ID=번호 node scripts/nightly-issue.mjs`는 이슈를 만들지 않고 내용만 보여 줍니다.

[Full regression](full.yml)의 `scenes`는 장면,모바일,메모리만, `flight-stress`는 장거리 비행만 실행합니다. `diagnostic`은 전체 Node 검사와 장면 검사를 실행하고 장면 실패 시에도 짧은 비행을 시도합니다. 로컬 Node 검사는 `npm run ci:nightly`와 `npm run ci:full`로 비교합니다. 온라인 지형을 별도로 재현하려면 `node scripts/ci-tests.mjs terrain nightly` 또는 `node scripts/ci-tests.mjs terrain full`을 실행합니다.

**작업이 끝난 일반 PR만 머지합니다.** Draft는 `verify`가 통과해도 머지하지 않습니다. 현재 PR 커밋에서 Quality Gate CI의 `verify`가 통과하고 병합 열차나 `npm run ci:fresh`가 최신 `main`과도 유효하다고 한 뒤에만 머지합니다. 새 커밋을 올리면 그 결과를 다시 확인합니다. UI/UX 변경에는 [AGENTS.md 6.1절](../../AGENTS.md#61-uiux-변경-필수-지침)의 검토 절차도 적용됩니다.

Adding `ready to merge` keeps the current full run. Only a `claude/` branch without `full check` needs promotion from quick. Adding `full check` still requests the checks normally left to the train. On runners with four or more available cores, feature shards can use a third worker for read-only tests already allowed to run in parallel nightly. Frame samples finish first.

`ready to merge`를 붙여도 기존 전체 검사를 유지합니다. `full check`가 없는 `claude/` 브랜치만 간이 검사에서 전체 검사로 전환합니다. `full check`를 붙이면 통합 검사에 맡긴 항목까지 실행합니다. 가용 코어가 4개 이상인 기능 검사 러너에서는 프레임 측정을 마친 뒤 야간 병렬 실행이 허용된 읽기 전용 테스트에 세 번째 워커를 쓸 수 있습니다.

## Minimum CI coverage

**Use the smallest check that reliably catches the regression.** Ordinary PRs target five minutes. Keep pass criteria intact and never skip a failing check to meet that target.

1. **Define the failure first.** Reuse a check that catches the same bug. Extend it only for missing conditions. Avoid duplicate builds, browser launches and jobs.
2. **Select affected paths.** Include consumers of changed shared code. Add a [selection rule](../../scripts/ci-tests.mjs) for features that direct references cannot identify.
3. **Use representative cases and essential boundaries.** Stop simulations once all required events occur. Fail if the limit is reached first. Preserve the samples needed for reliable performance measurements and the existing thresholds.
4. **Check the cost.** Inspect `npm run ci:plan` and run `npm run ci:related`. When expanding coverage, describe the missed failure and added runtime in the PR.

For example, the flight check advances only after at least ten map updates in the current direction, target speed, uploads and resource disposal. Use the manual `flight-stress` mode for long flights.

### When checks run

In the [PR workflow](ci.yml), `plan` reads only the list of changed files and selects the checks. `build` (build, size, boot, assets, translations) and the selected rendering, flight, UI and feature checks then start together on their own runners. Browser jobs make their own build through the [shared action](../actions/verify/action.yml), which is faster than waiting for another job. When `render` already runs and `build` checks both scene cost and memory growth, `render` takes any selected flight buffer and missing people checks after rendering. If there is no render job and all four probes are selected, a UI job covering only the home takes the flight sample after its screen checks. The flight runs alone. Short feature tests join `build`. Longer sets are divided by run time into `tests-1` to `tests-3`. Tests with a frame budget run first and alone in `tests-1`. Folders of review pictures and source data that no check reads are not downloaded. The rest starts from a copy of `main` that Pages saves once a day, so Git fetches only newer files. The verify gate requires every selected check to pass. Targets are five minutes for ordinary and engine PRs and fifteen to twenty for nightly runs. Actual times depend on the runner and changes.

The existing `build` job runs `node scripts/game-skills.mjs --check` before installing dependencies when game skills, the shared skill link (`.agents/skills/koop`), `AGENTS.md`, `CLAUDE.md`, `docs/GAME-SKILLS.md` or `package.json` change. It also checks links and commands in both languages when example files move or disappear. It never runs commands from Markdown.

Until a `claude/` branch asks to be merged, each push runs only `build` (shown as `quick`). The label `ready to merge` or `full check` starts every check, and only that run has a `verify` job. Other branches and forks always get every check. A new push cancels the older run of the same PR. A feature test that has not ended after 5 minutes is stopped and named.

### Merge train

Join with `node scripts/merge-train.mjs add PR_NUMBER` (or the label `ready to merge`). You can join while the checks are still running. The PR lands by itself once they pass.

1. The [merge train](merge-train.yml) joins every PR that passed its own checks onto the latest `main` and runs the [same checks as a PR](checks.yml) once on the combined result. Ten PRs need one run, and no check is left out. A PR that changes `src/`, `public/` or `data/shaders/` needs a `Cost:` line in its description, such as `Cost: none` or `Cost: +1 draw, +0.05 ms`. Until the game runs at an even 60 fps, one that adds more than 2 draws, 0.1 ms or 2 MB does not board. What this PR or a merged one saves is subtracted, such as `Cost: +5 draws, -6 draws (PR 749)`. `urgent` PRs are exempt. The [scene test](../../tests/scene-cost.mjs) measures triangles separately in a browser emulating a phone at low quality. It subtracts surveyed heritage models from each view and checks the median across 12 directions at each sampled location. A median above 1,000,000 triggers a warning and one above 1,500,000 fails the check.
2. If it passes, all of them reach `main` together, each with its own merge commit. The site is published at most every 20 minutes, to disturb fewer people who are loading or playing. Add the label `urgent` as well to check a fix first, in a group of its own, and to publish it as soon as it lands. After each deploy the real page is started on a desktop and a phone setting. If it fails twice, the last good build is put back (`scripts/live-check.mjs`).
3. If feature tests fail, a [short job](merge-train-blame.yml) reruns only those tests and halves the group until every PR that breaks them is named. For any other failure the group is halved and checked again. Only a PR that breaks something loses its label and gets a comment with the reason. The rest go on. A test that already fails on `main` is held against nobody. Everyone keeps their place, and the group is checked again once a PR that repairs `main` joins.
4. If something else was merged into `main` meanwhile, the group that passed stays together and repeats only the checks that see both sides, on the new `main`. If none do, it lands at once.

At most two groups are checked at once to leave runners free. They do not wait for each other. When three or more PRs become ready while a group is checked, they are joined onto that group and checked at once. If the group ahead fails, the result behind it is thrown away, blamed on nobody, and those PRs are joined again. A PR that edits the same lines as an earlier one waits for the next train. A PR from a fork leaves when new commits arrive after the label. PRs that change `.github/` do not board. `node scripts/merge-train.mjs list` shows who is waiting and `node scripts/merge-train.mjs remove PR_NUMBER` leaves. If one leaves during a check, that check stops within a minute and the others start again. The job that can write runs scripts from `main` only. Code from PRs runs in the checks, which can only read.

If the train reports that a merge restored old versions of files, compare the range it gives with your PR. Merging a topic that already contains newer main into an older first parent can lose features without a conflict. Check `git diff --stat origin/main...HEAD` for unexpected removals. Restore the missing behaviour and tests, exercise both features and join again.

### When main moves

This applies only to PRs that are merged by hand.


A green PR does not start over because another PR was merged. `npm run ci:fresh -- PR_NUMBER` compares what `main` and the PR changed since the tested merge.

| Answer | Condition | Action |
|---|---|---|
| Merge | `main` only changed unrelated files | Merge now |
| Repeat | Both reach the same file, feature test, rendering or flight budget, `src`, the English dictionary or the build tools | `npm run ci:fresh -- PR_NUMBER --run` repeats only those checks on the combined tree (build and boot, feature tests, the budgets involved). Merge if they pass. `--merge` merges as soon as they do |
| Update the branch | Dependencies or the check workflow changed, the shared feature tests take over ten minutes, or the result is over a day old | Merge `main` and pass CI again |

If `main` moves again during a repeat, only the newer commits are compared from the point that passed. Nothing that passed is repeated.

`--run` executes the PR's code on your machine, so use it only on a PR you have read. Run CI again for outside PRs. Before every deployment Pages checks the build, size, boot and translations of the real `main` and stops on a failure. The nightly run covers the remaining combinations.

Game sessions in GitHub Actions use Low with shadows disabled. Desktop uses `touch=0&lowspec=1` and touch uses `touch=1&lowspec=1`. A renderer stub checks preset transitions. Local browser tours still exercise quality changes and support high quality comparisons.

| Change or mode | Coverage |
|---|---|
| UI, translations and NPCs | Shared UI and locale changes run Korean and English desktop and mobile checks. Listed clothing, avatar, gait and foot shadow modules select focused Node tests. Other NPC paths retain UI coverage. |
| Northern map and DMZ | Standalone feature tests and dedicated packs select their own checks. Shared loaders, the atlas and unknown map data select `north-map`. Nightly and manual full runs keep the integration suite. |
| Seoul chunks and generated data | Chunks and terrain select playgrounds. Road and building chunks select the digital twin, height tiles select Han reflections, landmark metadata selects the atlas and reflections, and the traffic pack selects night lights. The three research tables used by the twin also select its check. |
| Road GeoJSON exporters | SHP and XLSX use temporary survey fixtures. The HD exporter uses one synthetic tile. |
| Vehicle generator or pack, fleet manager, regional terrain | Lamps and exterior, taxi trips, or coastline heights at speed, respectively |
| Helper commands in `package.json` | `pc:*` and `test:pc-*` select PC compatibility. Adding or removing direct `node tests/name.mjs` entries in `test` or `test:*` selects those tests. Other paths keep their own checks. Dependency, lockfile, build or unrecognized changes retain full UI, rendering and flight checks. |
| Renderer, camera or shaders | `npm run perf -- --render-only` checks desktop and mobile draw calls, camera and GPU memory across lighting and vehicle swaps |
| Chunks, streaming or GPU uploads | `npm run perf -- --flight-only` checks short flights in three directions |
| Shared engine, performance checks or changes to both areas | Both probes once each |
| Daily at 02:17 KST or manual `nightly` | Representative cases for every feature, all UI, sampled online terrain, Blender, scenes, mobile and memory, then a short flight if scenes pass |
| Manual `full` | Original location and simulation coverage, full terrain, Blender, all UI and a 600-tick flight per direction after scenes pass |

Regenerate only stale outputs and commit them with the inputs. Use `node scripts/build-playgrounds.mjs` for playgrounds, `node scripts/build-twin-validation.mjs` for the twin, `node scripts/patches/han-water.mjs --write` for reflections and `python3 scripts/project-atlas/render.py` with Playwright Chromium for the atlas. Compare vehicle lamp anchors with the actual vehicle lenses and run `node tests/regional-night-lights.mjs`.

Nightly runs reuse both runners. `verify` runs the allowlisted parallel checks and the remaining serial checks. After browser probes finish, `browser` runs the regional and transport serial checks one at a time. Reproduce the two Node groups with `npm run ci:nightly -- --hosted verify` and `npm run ci:nightly -- --hosted browser`. Common build and dedicated checks run separately.

When the scheduled nightly run fails, `report` opens an issue that names the failed steps and tests. If one is already open it adds a comment, and the next green night closes it. Manual runs open nothing. `GITHUB_REPOSITORY=yj-yu/koreaworld-rpg GITHUB_RUN_ID=NUMBER node scripts/nightly-issue.mjs` prints the text without posting it.

[Full regression](full.yml) also offers `scenes` for scenes, mobile and memory, `flight-stress` for long flights alone and `diagnostic` for full Node coverage and a short flight even after scene failure. Compare the local Node suites with `npm run ci:nightly` and `npm run ci:full`. Run online terrain separately with `node scripts/ci-tests.mjs terrain nightly` or `node scripts/ci-tests.mjs terrain full`.

**Never merge a draft**, even if `verify` passes. Once the author marks the PR ready for review, merge only after Quality Gate CI’s `verify` passes on the current PR head and the merge train or `npm run ci:fresh` confirms the result against the latest `main`. Check the new result after each push. UI/UX changes also require review under [AGENTS.md §6.1](../../AGENTS.md#61-required-uiux-review).
