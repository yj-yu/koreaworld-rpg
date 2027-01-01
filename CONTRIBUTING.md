# Contributing

Anyone can help, with or without code. Most useful of all is what only locals know: the real color of a building, the shop on its first floor, a market that is missing.

## The standard

Even in a game, everything should be realistic: the look of streets and buildings, and also how traffic, people, money and citizens' days behave. If something differs from reality, that is a bug worth fixing, in the look or in the play. Hardware limits are real, and a way to stay realistic within them (less memory, fewer bytes, work moved off the device) is a welcome contribution in itself. Game allowances such as the god powers, teleporting and quests are the exception; the simulation underneath is built as the real world. See [docs/VISION.md](docs/VISION.md). Agents (AI coding tools) should also read [AGENTS.md](AGENTS.md).

## Ways to help

| What | How | Needs git |
|---|---|---|
| Fix a building color or sign where you stand | Press `O` in the [game](https://yj-yu.github.io/koreaworld-rpg/) and send the form. It opens a GitHub issue. | No |
| Send a 3D model (GLB, OBJ, FBX) | Use the [upload page](https://yj-yu.github.io/koreaworld-rpg/contribute/) and attach the zip to the issue it opens | No |
| Add a place or building as one JSON file | `npm run contrib:new`, see [contributions/](contributions/README.md) | Yes |
| Add a campus, landmark or prop | Follow the [asset guide](docs/CONTRIBUTING-ASSETS.md) | Yes |
| Work on the engine or the citizen simulation | `npm install && npm run dev`, then `npm run check` before the pull request | Yes |

Small tasks are labeled [good first issue](https://github.com/yj-yu/koreaworld-rpg/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

## Before a pull request

```bash
npm run check        # contributions, assets, data contracts, text rules (under a minute)
npm run perf:quick   # production build and bundle size budget
```

Please keep signs and descriptions free of phone numbers, emails, ads, private homes and insults. `npm run contrib:check` blocks most of these. Assets must be your own work or CC0, CC BY or MIT, with no logos or brand designs.

Code is AGPL-3.0-or-later ([LICENSE](LICENSE)). Own-work 3D models are CC-BY-SA-4.0, and map data and third-party assets keep the license of their source, listed in [LICENSE-DATA.md](LICENSE-DATA.md) and [docs/ASSETS.md](docs/ASSETS.md).

## Pull request status

See [how reviewers check the current merge and report regressions](docs/PR-REVIEW.md#english).

Open a **Draft PR** if work is still in progress. Drafts must stay unmerged even when CI passes. When your work is complete, select **Ready for review** or open a regular PR directly. If more work is needed, select **Convert to draft**.

A regular PR is ready to merge once [`verify` passes on the latest changes](.github/workflows/README.md) and any required [UI/UX review](AGENTS.md#61-required-uiux-review) is recorded. AI agents need the author's explicit permission to mark another person's draft ready or merge it.

## Credit

Every contribution merged into `main` is counted in [CONTRIBUTORS.md](CONTRIBUTORS.md): your points, your share of the whole project in percent, what you did and a thank you. Points grow with steady, real work that passes the quality checks; splitting commits or padding lines does not help, and reverted work counts zero. Reach 10 points to join the thanks list, 100 to become a core contributor. There is a weekly board too, so you can top it in your first week. Use the same email in your commits (GitHub's private noreply address links to your account automatically), add `Co-authored-by:` when you pair, and `Requested-by: your-login` if an AI agent commits for you. The whole system, with worked examples: [docs/OPEN-SOURCE-CREDITS.md](docs/OPEN-SOURCE-CREDITS.md).

---

# 기여 안내

코드를 몰라도 참여할 수 있습니다. 동네 건물의 실제 색, 1층 가게, 빠진 시장처럼 그 동네 사람만 아는 정보가 가장 큰 도움이 됩니다.

게임이어도 모든 것이 사실적이어야 한다는 것이 기준입니다. 거리와 건물의 모습뿐 아니라 차와 사람, 돈, 시민의 하루가 움직이는 방식도 실제와 다르면 고칠 대상입니다. 하드웨어 한계 안에서 사실감을 지키는 방법(메모리 줄이기, 바이트 줄이기, 계산을 기기 밖으로 옮기기)도 그 자체로 반가운 기여입니다. 신의 권능, 순간이동, 퀘스트 같은 게임적 허용은 예외이고, 그 아래의 시뮬레이션은 실제 세상처럼 짓습니다. [docs/VISION.md](docs/VISION.md) 참고. AI 코딩 도구는 [AGENTS.md](AGENTS.md)도 읽어 주세요.

| 하고 싶은 일 | 방법 | git 필요 |
|---|---|---|
| 지금 서 있는 곳의 건물 색, 간판 고치기 | [게임](https://yj-yu.github.io/koreaworld-rpg/)에서 `O`를 눌러 양식을 보내면 GitHub 이슈가 열립니다 | 아니요 |
| 3D 모델 보내기 (GLB, OBJ, FBX) | [업로드 페이지](https://yj-yu.github.io/koreaworld-rpg/contribute/)에서 만든 zip을 이슈에 붙입니다 | 아니요 |
| 명소나 건물을 JSON 파일 하나로 추가 | `npm run contrib:new`, [contributions/](contributions/README.md) 참고 | 예 |
| 캠퍼스, 랜드마크, 소품 추가 | [에셋 기여 안내](docs/CONTRIBUTING-ASSETS.md#한국어) | 예 |
| 엔진, 시민 시뮬레이션 | `npm install && npm run dev`, PR 전에 `npm run check` | 예 |

PR 전에는 `npm run check`와 `npm run perf:quick`을 돌려 주세요. 간판과 설명에 전화번호, 이메일, 광고, 개인 주택, 비방을 넣지 말아 주세요. 에셋은 직접 만든 것이거나 CC0, CC BY, MIT여야 하고, 로고나 브랜드 디자인은 넣지 않습니다.

코드는 AGPL-3.0 이상([LICENSE](LICENSE)), 자체 제작 3D 모델은 CC-BY-SA-4.0을 따르며, 지도 데이터와 외부 에셋은 [LICENSE-DATA.md](LICENSE-DATA.md)와 [docs/ASSETS.md](docs/ASSETS.md)에 적힌 각 원출처 라이선스를 유지합니다.

### PR 상태

[병합 검사와 수정 요청 기준](docs/PR-REVIEW.md#한국어)을 참고하세요.

작업 중이면 **Draft PR**로 열어 주세요. Draft는 CI가 통과해도 머지하지 않습니다. 작업을 마치면 작성자가 **Ready for review**로 전환하거나 처음부터 일반 PR로 엽니다. 추가 작업이 필요하면 **Convert to draft**로 되돌려 주세요.

일반 PR은 [최신 변경에 대한 `verify` 검사](.github/workflows/README.md)를 통과하고 필요한 [UI/UX 검토 결과](AGENTS.md#61-uiux-변경-필수-지침)을 기록한 뒤 머지할 수 있습니다. AI 에이전트가 다른 사람의 Draft를 해제하거나 해당 PR을 머지하려면 작성자의 명시적 허락이 필요합니다.

### 기여 기록

`main`에 들어간 모든 기여는 [CONTRIBUTORS.md](CONTRIBUTORS.md)에 점수, 프로젝트 전체에서 차지하는 비율(퍼센트), 한 일, 감사 인사로 남습니다. 품질 검사를 통과한 꾸준한 진짜 작업일수록 점수가 오르고, 커밋을 쪼개거나 줄을 부풀려도 늘지 않으며, 되돌린 작업은 0점입니다. 10점이면 감사 명단, 100점이면 핵심 기여자에 오릅니다. 이번 주 순위도 있어서 첫 주에 1등을 할 수 있습니다. 커밋에는 같은 이메일을 쓰고(GitHub 비공개 noreply 주소는 자동으로 계정에 연결), 함께 작업했다면 `Co-authored-by:`, AI 에이전트가 대신 커밋하면 `Requested-by: 내-아이디`를 넣어 주세요. 예시까지 담은 전체 설명: [docs/OPEN-SOURCE-CREDITS.md](docs/OPEN-SOURCE-CREDITS.md#한국어).
