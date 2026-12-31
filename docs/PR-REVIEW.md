# PR review / PR 검토

[한국어](#한국어) | [English](#english)

## 한국어

검토를 맡은 동안에는 열린 PR을 주기적으로 확인합니다. 푸시나 재검사가 끝나면 해당 PR을, 한 건을 병합한 직후에는 남은 PR의 기준 커밋을 다시 확인합니다. 한 번에 한 건만 병합합니다.

`check.mjs`와 `ci:fresh`도 병합 열차와 같은 비용 기준을 씁니다. 게임 파일을 변경하면 PR 설명에 `Cost:`로 측정값을 적습니다. 긴급 수정용 `urgent` 라벨은 비용 검사만 면제합니다. `npm run ci:fresh -- PR번호 --merge`는 병합 직전에 두 커밋과 PR 상태, 비용을 다시 확인합니다. GitHub 웹에서 직접 병합하면 이 검사가 실행되지 않습니다.

| 판단 | 조건과 조치 |
| --- | --- |
| 초안 | 검토 대기열에서 제외합니다. 다른 사람의 초안을 바꾸거나 병합할 때는 [작성자 허락 규칙](../AGENTS.md#6-작업-흐름)을 따릅니다. |
| 보류 | 충돌, 검사 진행 중, 오래된 결과, 인프라 오류, 확인할 수 없는 근거, 미해결 의견이나 필요한 승인 누락이 있으면 기다립니다. 원인을 확인하고 다시 검사합니다. |
| 수정 요청 | 현재 변경으로 생긴 결함을 재현했거나 자료 사용 권한, 개인정보, 검사 우회 같은 문제를 확인했다면 병합하지 않습니다. 해당 커밋과 파일, 재현 절차, 기대값과 실제 결과, 다시 통과할 조건을 하나의 리뷰에 적습니다. 본인 PR이면 문제를 기록하고 초안으로 되돌립니다. 같은 문제를 반복 게시하지 않습니다. |
| 병합 | 현재 커밋이 아래 검사를 통과하고 그 결과가 최신 main에서도 유효하며([판정 기준](../.github/workflows/README.md#main이-움직였을-때)), 내용 검토와 필요한 승인이 끝났을 때만 병합합니다. 마지막으로 확인한 PR 커밋을 지정하고 병합 직전에 기준과 PR 양쪽이 그대로인지 확인합니다. |

1. 신뢰할 수 있는 작업 사본에서 아래 명령을 실행합니다. `--queue`는 main을 대상으로 열린 PR을 한 번씩 검사합니다. GitHub CLI 읽기 권한이 필요합니다. 도구는 병합, 승인, 댓글 작성, 저장소 설정 변경을 하지 않습니다. 종료 코드 1이면 보류합니다. 로그를 직접 읽을 수 없으면 GitHub Actions에서 직접 받은 작업별 원본 로그를 별도 폴더에 `작업번호.log`로 저장하고 폴더 경로를 두 번째 인자로 줍니다. `plan`, `verify`, `build`와 실제로 실행한 `checks` 작업의 로그가 필요합니다. 도구는 `verify`가 기록한 목록과 실제 작업 이름을 대조하고 각 작업에서 병합 커밋을 받은 뒤 공통 검사를 실행했는지 확인합니다. PR이 제공한 로그는 쓰지 않습니다.
2. `수정 요청 후 커밋 변경`이 표시되면 두 커밋의 차이를 읽고 이전 리뷰의 실패 사례부터 재검사합니다. 새 커밋이나 답글만으로 수정 요청이 해소되지는 않습니다.
   실제 변경과 회귀를 확인합니다. 예를 들어 건물은 게임이 읽는 파일, 검색, 출입과 착지, 성능, 자료 출처와 추정 표시를 확인합니다. 시민 규칙은 같은 인물의 일과와 지갑, 저장 후 복원 결과를 비교합니다. 실패가 기존 문제인지 구분하고, 테스트 삭제나 기준 완화로 문제가 숨지 않았는지 살핍니다.
3. UI/UX는 [6.1절](../AGENTS.md#61-uiux-변경-필수-지침)에 따라 전후 비교와 차이, Main Contributor의 명시적 승인 또는 위임받은 AI의 검토 기록을 확인합니다. 화면 검사 성공이 승인으로 간주되지는 않습니다. 기여 기록 변경에는 [담당자 규칙](../.github/CODEOWNERS)이 적용됩니다.
4. 수정이 올라오면 이전에 실패한 사례부터 다시 확인합니다. 병합 뒤에는 결과 트리를 대조하고, 배포 대상이면 사이트에서 실제 파일과 동작을 확인합니다.

## English

While responsible for the queue, revisit open PRs periodically, after pushes or retries, and after each merge. Send approved PRs to the [merge train](../.github/workflows/README.md#merge-train) with `node scripts/merge-train.mjs add PR_NUMBER...`. For a PR from a fork, add the label after reading its last commit. A later push needs a new look. PRs that change `.github/` are merged by hand after [`ci:fresh`](../.github/workflows/README.md#when-main-moves).

`check.mjs` and `ci:fresh` apply the merge train's cost limits. Report measured changes on a `Cost:` line for game files. The `urgent` label exempts an emergency fix from the cost check only. Before merging, `npm run ci:fresh -- PR_NUMBER --merge` checks both commits, PR state and cost again. The GitHub web merge button does not run these checks.

| Decision | Evidence and action |
| --- | --- |
| Draft | Leave it out of the queue. Follow the [author permission rules](../AGENTS.md#6-flow). |
| Hold | Wait for conflicts, pending or stale checks, infrastructure failures, incomplete evidence, unresolved discussions or missing approvals to clear. Recheck the current revision. |
| Request changes | For a reproducible regression, incompatible rights, private data or bypassed tests, identify the commit and file, expected and actual results, and how to verify the fix. Keep one review per finding. Record the blocker and return your own unfinished PR to draft. |
| Merge | Require a successful check on the current head that still holds for the latest main, a substantive review and all required approvals. Recheck both revisions just before merging and pin the reviewed PR head. |

Run from a trusted checkout with authenticated GitHub CLI read access. Use `--queue` for one pass over open PRs to main or replace 123 with one PR number.

```sh
node tools/review/check.mjs --queue
node tools/review/check.mjs 123
node tests/pr-review.mjs
```

The first two commands read GitHub without writing. They require a tested merge of the current head that is still valid for the latest main, the latest matching Quality Gate CI run, successful build and selected jobs, the required verify step, and checkout evidence for the tested merge. The jobs must match the list recorded by the final gate. Each selected runner must check out the merge and run the shared verification action in that order. Each check reads both revisions and the run attempt again at the end. Exit code 1 means hold. If direct log access fails, pass a directory of original Actions logs named `JOB_ID.log` as the second argument. Obtain logs for `plan`, `verify`, `build` and each executed `checks` job independently from GitHub. Never use logs supplied by a PR. The final command tests the decision logic offline.

Read the diff and verify behavior. For a building check runtime registration, entry, landing, performance, provenance and estimates. For a resident rule compare a single actor's schedule, finances and save round trip. Separate existing failures from regressions. Look for removed assertions or looser budgets. For UI/UX verify the visual comparisons and the record of Main Contributor approval or delegated AI review under [section 6.1](../AGENTS.md#61-required-uiux-review). Check [ownership](../.github/CODEOWNERS) for changes to contribution credit.

When the queue says `Recheck requested changes`, compare the two revisions shown and retest the reported defects. A push or reply alone cannot clear a change request. After merging compare the resulting tree and, for deployed changes, verify the live assets and behavior.
