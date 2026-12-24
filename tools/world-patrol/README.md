# world-patrol

The world patrol of KO-OP. Agents walk the world at eye level like a citizen, write down what is built wrong, check it against real sources, and open fix PRs that carry the evidence and before/after captures.

It checks the world (assets, placement, terrain, data). Rendering quality and performance are out of scope.

## What is inside

| Part | What it does |
|---|---|
| `skills/world-patrol` | How to patrol: walk, look, record a finding, keep up with new commits |
| `agents/patrol-investigator` | Checks findings against real sources (OSM, public data, official pages) and attaches evidence with a verdict and confidence |
| `agents/world-fixer` | Fixes one confirmed finding in a git worktree and opens a draft PR with evidence and before/after captures |
| `scripts/agent-walk.mjs` | The tool: one headless game session, commands to walk, capture, record video, report, recheck, and build a report page |

A finding moves `open` -> `confirmed` / `rejected` / `needs-info` / `needs-decision`, and after a fix its status follows the pull request: `pr-draft` or `pr` (open) -> `pr-merged`, or `pr-closed` when it was closed without a merge (`fixed` means captures exist but no PR). `upstream` refreshes the PR state. It becomes `gone` when someone else's commit removed it, and a fix that is called into question is marked doubted. Each finding stores the commit of the world it was seen on.

## Requirements

- Run from the repository root with `npm install` done (the tool uses the game's own Vite).
- Node 20+, and Node Playwright with Chromium: `npm i -g playwright && npx playwright install chromium`. A GPU is used when available, SwiftShader otherwise.
- GPU: Vulkan on Linux, Metal on macOS (checked on Apple silicon). `--gl hw` or `AGENT_WALK_GL=hw` starts only on a GPU and refuses when the renderer turns out to be software; `--gl sw` forces SwiftShader.
- macOS: the game's own Playwright is enough. After `npm ci`, only `npx playwright install chromium` is needed.
- Sandboxed agents: inside the Codex sandbox on macOS the browser does not start (checked with Codex CLI 0.180), so run `start` outside the sandbox. The other commands work from inside it when the sandbox allows network access, because they talk to the session over loopback.
- `gh` logged in, for `upstream` and for the fixer's PRs.

## Use

From the repository root:

```bash
npm run agent:walk -- start --lat 37.5663 --lon 126.9779 --tod 0
npm run agent:walk -- follow 200 --every 50      # walk the roadside, capture every 50 m, record a video
npm run agent:walk -- report --sev mid --cat prop-overlap --title "..." --note "..."
npm run agent:walk -- help
```

The instructions are plain Markdown for coding agents, packaged for two of them:

- **Claude Code**: `claude --plugin-dir tools/world-patrol` loads the skills and the `patrol-investigator` and `world-fixer` agents for one session (`.claude-plugin/`, `agents/`, `skills/`).
- **Codex**: the same three roles are skills (`world-patrol`, `patrol-investigate`, `world-fix`). Link them where Codex looks, `ln -s "$PWD/tools/world-patrol/skills" .agents/skills`, or copy the agent role files from `codex/agents/*.toml` into `.codex/agents/`. `.codex-plugin/plugin.json` is the Codex plugin manifest.

Other agents can read the files directly.

Captures, videos and findings are written to `out/agent-walk/` in the game checkout, which the game repository ignores. Nothing is uploaded by the tool itself.

- `AGENT_WALK_ROOT`: patrol another worktree (for example a fix branch) while records stay in the main checkout.
- `AGENT_WALK_HOME`: the checkout that holds the records, when it is not the repository of the current directory.
- `AGENT_WALK_OUT`: another records folder.
- `AGENT_WALK_ID`: the letters finding ids start with (default `F`, so `F001`). When more than one machine patrols for the same fork, give each its own, or ids and the captures published to `patrol-shots` collide. Set it once per checkout with `git config world-patrol.id M` instead of the variable if you prefer.

## Rules the agents follow

- A patrol note is an observation, not proof. Nothing is fixed before the investigator attaches sources.
- Only data the game is allowed to use; street-level imagery is looked at, never stored.
- One finding is one commit; fixes are bundled into as few branches and draft PRs as possible. The fixer never merges.
- PR bodies and comments are written in English and Korean.

---

# world-patrol (한국어)

KO-OP 의 world 순찰입니다. agent 가 시민처럼 눈높이로 world 를 걸어 다니며 잘못 만들어진 곳을 적고, 실제 자료로 확인한 뒤, 근거와 before/after capture 가 담긴 수정 PR 을 엽니다.

world 자체(asset, 배치, 지형, data)의 오류를 봅니다. 화질과 성능은 범위 밖입니다.

## 들어 있는 것

| 부분 | 하는 일 |
|---|---|
| `skills/world-patrol` | 순찰하는 법: 걷기, 보기, finding 기록, 새 commit 따라가기 |
| `agents/patrol-investigator` | finding 을 실제 자료(OSM, 공공데이터, 공식 발표)와 대조하고 판정, 확신 정도와 함께 evidence 를 붙임 |
| `agents/world-fixer` | 확인된 finding 한 건을 git worktree 에서 고치고 evidence 와 before/after capture 가 담긴 draft PR 을 엶 |
| `scripts/agent-walk.mjs` | 도구: headless 게임 하나를 켜 두고 걷기, capture, 영상 녹화, report, recheck, 보고 페이지 만들기 |

finding 은 `open` -> `confirmed` / `rejected` / `needs-info` / `needs-decision` 으로 움직이고, 고친 뒤의 상태는 PR 을 따릅니다: `pr-draft` 또는 `pr`(열림) -> `pr-merged`, merge 없이 닫히면 `pr-closed` (`fixed` 는 전후 capture 는 있지만 PR 이 없는 상태). PR 상태는 `upstream` 이 다시 읽습니다. 다른 사람의 commit 으로 사라지면 `gone`, 수정이 의심스러워지면 doubted 표시가 붙습니다. finding 마다 어느 commit 의 world 에서 봤는지 남습니다.

## 필요한 것

- `npm install` 을 마친 저장소 root 에서 실행합니다 (게임의 Vite 를 그대로 씁니다).
- Node 20 이상, Node Playwright 와 Chromium: `npm i -g playwright && npx playwright install chromium`. GPU 가 있으면 쓰고 없으면 SwiftShader 로 돕니다.
- GPU: Linux 는 Vulkan, macOS 는 Metal 로 그립니다 (Apple silicon 에서 확인). `--gl hw` 나 `AGENT_WALK_GL=hw` 는 GPU 로만 켜고, 켜고 보니 소프트웨어 renderer 이면 시작하지 않습니다. `--gl sw` 는 SwiftShader 로만 돕니다.
- macOS: 게임 저장소의 Playwright 로 충분합니다. `npm ci` 뒤 `npx playwright install chromium` 만 하면 됩니다.
- sandbox 안의 agent: macOS 의 Codex sandbox 안에서는 browser 가 켜지지 않습니다 (Codex CLI 0.180 에서 확인). `start` 는 sandbox 밖에서 실행합니다. 나머지 명령은 session 과 loopback 으로 통신하므로, sandbox 가 network 를 허용하면 안에서도 동작합니다.
- `upstream` 명령과 fixer 의 PR 에는 로그인된 `gh` 가 필요합니다.

## 쓰는 법

저장소 root 에서:

```bash
npm run agent:walk -- start --lat 37.5663 --lon 126.9779 --tod 0
npm run agent:walk -- follow 200 --every 50      # 길가를 따라 걷고 50 m 마다 capture, 영상 녹화
npm run agent:walk -- report --sev mid --cat prop-overlap --title "..." --note "..."
npm run agent:walk -- help
```

지침은 coding agent 가 읽는 Markdown 이고, 두 가지 agent 사양으로 묶여 있습니다.

- **Claude Code**: `claude --plugin-dir tools/world-patrol` 로 한 session 에 skill 과 `patrol-investigator`, `world-fixer` agent 를 불러옵니다 (`.claude-plugin/`, `agents/`, `skills/`).
- **Codex**: 같은 세 역할이 skill 입니다 (`world-patrol`, `patrol-investigate`, `world-fix`). Codex 가 찾는 자리에 연결하거나(`ln -s "$PWD/tools/world-patrol/skills" .agents/skills`), `codex/agents/*.toml` 의 agent role 파일을 `.codex/agents/` 로 복사합니다. `.codex-plugin/plugin.json` 은 Codex plugin manifest 입니다.

다른 agent 는 파일을 직접 읽으면 됩니다.

capture, 영상, finding 은 게임 checkout 의 `out/agent-walk/` 에 쌓이고, 게임 저장소는 이 폴더를 ignore 합니다. 도구가 스스로 어디에 올리는 것은 없습니다.

- `AGENT_WALK_ROOT`: 다른 worktree(예: 수정 branch)의 world 를 순찰하고 기록은 원래 checkout 에 남깁니다.
- `AGENT_WALK_HOME`: 기록이 쌓이는 checkout. 현재 폴더의 저장소가 아닐 때 지정합니다.
- `AGENT_WALK_OUT`: 기록 폴더를 따로 지정합니다.
- `AGENT_WALK_ID`: finding id 의 머리글자입니다 (기본 `F`, 그래서 `F001`). 여러 기계가 같은 fork 로 순찰하면 기계마다 다르게 줍니다. 같으면 id 와 `patrol-shots` 에 올린 capture 가 겹칩니다. 변수 대신 그 checkout 에 한 번 `git config world-patrol.id M` 으로 정해 둘 수도 있습니다.

## agent 가 지키는 규칙

- 순찰 기록은 관찰이지 증거가 아닙니다. investigator 가 출처를 붙이기 전에는 고치지 않습니다.
- 게임이 쓸 수 있는 data 만 씁니다. 거리 사진은 눈으로만 보고 저장하지 않습니다.
- finding 하나는 commit 하나이고, 수정은 되도록 적은 branch 와 draft PR 로 묶습니다. fixer 는 merge 하지 않습니다.
- PR 본문과 comment 는 영어와 한국어로 함께 씁니다.

## License

The files in this folder are MIT licensed (see `LICENSE` here). They were first developed at https://github.com/acensia/world-patrol and copied into this repository so that changes are reviewed here.

이 폴더의 파일은 MIT license 입니다 (이 폴더의 `LICENSE`). https://github.com/acensia/world-patrol 에서 처음 만들었고, 변경이 이 저장소에서 review 되도록 옮겨 넣었습니다.
