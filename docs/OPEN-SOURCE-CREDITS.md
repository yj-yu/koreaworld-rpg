# How open source credit works

[English](#how-open-source-credit-works) | [한국어](#한국어)

KO-OP is built by many hands. Every piece of work that lands in `main` is counted, shown on a public leaderboard and thanked by name. This page explains exactly how, so you can predict your own points and check ours.

Where you can see it:

- The leaderboard on the [project page](https://yj-yu.github.io/koreaworld-rpg/project/#leaderboard) and in the game menu (Home tab).
- The top ten in the [README](../README.md).
- Everyone, with what they did and a thank you, in [CONTRIBUTORS.md](../CONTRIBUTORS.md).
- The raw numbers in [`public/data/credits.json`](../public/data/credits.json), the same file the pages read.

## What counts

Only work that is merged into `main`. To get there a change passes the tests, the performance budget and, when it changes what you see, a before and after comparison. So the leaderboard measures changes that made KO-OP more real, faster or clearer, never attempts.

| You did | How it is counted |
|---|---|
| Code, shaders, tests, tools | every changed line, up to 400 per file for your whole day; deleted lines count half |
| Lines that only move (a big file split into modules, a block indented) | zero, when they leave one place and arrive in another in the same commit |
| Docs, translations, config | half a line per line |
| 3D models, textures, generated data | per file (a model counts the same whether it is 1 MB or 10 MB) |
| Reverted work | zero, and so is the revert |
| A commit that changes more than 1,000 text files | zero: that is the whole tree written again (main copied into a branch without a merge, or everything deleted and restored), and those lines are other people's work |
| Lockfiles, chunks, the credit files themselves | zero |

Then each person's work is added up per day (Korean time) and scored on a square root curve:

```
day points = 2 x sqrt(weighted lines / 10) + min(15, 3 x sqrt(asset files))
```

Examples for one day of work:

| One day | Points |
|---|---:|
| 40 lines of a bug fix | 4.0 |
| 250 lines of a feature with its test | 10.0 |
| 1,000 lines | 20.0 |
| One new GLB landmark with its 20 line manifest | 5.0 |
| The same 250 lines split into 25 commits | still 10.0 |
| 2,000 lines in one file, in one commit or in five | 12.6 either way |
| A 2,000 line file split into five files, nothing else changed | 0 |

Why a square root per day: splitting one change into many commits gains nothing, and padding a change four times only doubles it. Steady work over many days counts most. A week of 250 lines a day (70 points) beats one day of 5,000 lines (45 points).

What this cannot tell apart: new code written straight into five files counts more than the same code in one file (up to 400 lines each), because well divided modules are normal good work and look the same. The curve keeps the difference small: five times the lines is 2.2 times the points. Code copied without removing the original, or moved with the removal in a different commit, also still counts as new lines. Reviewers watch for those.

The daily cap and the rule for moved lines apply to work recorded from rules version 3 (2026-12-23). Earlier ledger lines keep the points they had.

## Recognition

| Points | Recognition |
|---:|---|
| 10 | Thanks list: your name in CONTRIBUTORS.md, the README and the leaderboards |
| 100 | Core contributor |
| 500 | Pillar |

The leaderboard also has a **This week** view, the last seven days, so a newcomer can top it in their first week. When your work is merged, the maintainer (or the agent merging it) adds a dated thank you note in English and Korean that says what you did. Notes never change points.

## Make sure you get credit

- Commit with an email GitHub knows. GitHub's private address (`12345+you@users.noreply.github.com`) is linked to your account automatically.
- Writing together? Add `Co-authored-by: Name <email>` lines. Co-authors share the commit equally.
- Using an AI coding agent is fine. Agents are never ranked themselves. When you are the commit author and the agent is only a `Co-authored-by`, the whole commit is yours. When the agent commits under its own name, please add `Requested-by: your-github-login` to the message: without it nobody can tell whose work it is, and it is counted for the maintainer.
- Bring `main` into your branch with a merge (`git merge origin/main` or `node scripts/merge-main.mjs`). Do not copy the tree of `main` into an ordinary commit, and do not delete everything and restore it: such a commit earns nothing, and your own lines inside it are lost with it.
- Sending a 3D model through the [upload page](https://yj-yu.github.io/koreaworld-rpg/contribute/) without git: the intake bot commits it in your name, so it counts like any commit.
- Not counted yet: issue reports and reviews. They are real help, and we are looking for a way to count them that cannot be gamed.

## Why you can trust the numbers

Nobody, human or AI, types a number. `scripts/credits.mjs` computes everything from git, and a daily workflow appends new commits to `credits/ledger.jsonl`.

- The ledger is append-only and every line carries a hash of the line before it. Editing, reordering or deleting a line breaks the chain and CI fails.
- Each line can be recomputed from its commit. The daily job does that for the whole ledger before it adds anything.
- People are matched by a hash of their email (no emails are stored). Once a hash belongs to someone it can never move to someone else.
- Changing the scoring rules (`credits/rules.json`) needs a higher version and a changelog note, and the rules, script and workflow need the maintainer's review (`.github/CODEOWNERS`).
- CONTRIBUTORS.md, the README table and `credits.json` must match the ledger exactly.

Check it yourself:

```bash
git clone https://github.com/yj-yu/koreaworld-rpg && cd koreaworld-rpg
node scripts/credits.mjs check --full     # recompute every line from git
```

History before 2026-12-12 was squashed. That founding work, done by the maintainer alone with AI agents, is one line measured from the whole tree as it stood then.

---

# 한국어

KO-OP는 여러 사람의 손으로 짓습니다. `main`에 들어간 모든 작업은 점수로 세고, 공개 리더보드에 올리고, 이름을 불러 감사합니다. 자기 점수를 미리 계산하고 우리 계산을 검증할 수 있도록 방식을 그대로 적습니다.

볼 수 있는 곳:

- [프로젝트 페이지](https://yj-yu.github.io/koreaworld-rpg/project/?lang=ko#leaderboard)와 게임 메뉴(홈 탭)의 리더보드
- [README](../README.md#한국어)의 상위 10명
- 모두의 한 일과 감사 인사가 담긴 [CONTRIBUTORS.md](../CONTRIBUTORS.md#기여자)
- 페이지들이 읽는 원본 숫자 [`public/data/credits.json`](../public/data/credits.json)

## 무엇을 세나

`main`에 머지된 작업만 셉니다. 머지되려면 시험, 성능 예산, 그리고 화면이 바뀌면 전후 비교를 통과해야 합니다. 그래서 리더보드는 시도가 아니라 KO-OP를 더 사실적이고, 빠르고, 알기 쉽게 만든 변경을 잽니다.

| 한 일 | 세는 법 |
|---|---|
| 코드, 셰이더, 시험, 도구 | 바뀐 줄 모두, 하루에 파일당 400줄까지, 지운 줄은 절반 |
| 자리만 옮긴 줄 (큰 파일을 모듈로 나누기, 들여쓰기) | 한 커밋에서 한곳에서 빠져 다른 곳으로 들어가면 0점 |
| 문서, 번역, 설정 | 한 줄에 절반 |
| 3D 모델, 텍스처, 생성 데이터 | 파일 수 (1 MB든 10 MB든 모델 하나는 같음) |
| 되돌린 작업 | 0점, 되돌린 커밋도 0점 |
| 텍스트 파일을 1,000개 넘게 바꾼 커밋 | 0점. 트리 전체를 다시 쓴 것(main을 병합 없이 브랜치에 복사했거나 전부 지웠다 되살림)이고, 그 줄은 다른 사람의 작업입니다 |
| 잠금 파일, 청크, 기여 기록 파일 자체 | 0점 |

그다음 사람마다 하루(한국 시간)치 작업을 합쳐 제곱근 곡선으로 점수를 매깁니다.

```
하루 점수 = 2 x sqrt(가중 줄 수 / 10) + min(15, 3 x sqrt(에셋 파일 수))
```

하루 작업 예:

| 하루 | 점수 |
|---|---:|
| 버그 고침 40줄 | 4.0 |
| 시험까지 갖춘 기능 250줄 | 10.0 |
| 1,000줄 | 20.0 |
| 20줄 매니페스트를 갖춘 새 랜드마크 GLB 하나 | 5.0 |
| 같은 250줄을 커밋 25개로 쪼갬 | 그대로 10.0 |
| 한 파일에 2,000줄, 커밋 하나든 다섯이든 | 똑같이 12.6 |
| 2,000줄 파일을 다섯 파일로 나누기만 함 | 0 |

하루 단위 제곱근을 쓰는 이유: 한 변경을 여러 커밋으로 쪼개도 늘지 않고, 네 배로 부풀려도 두 배뿐입니다. 여러 날의 꾸준한 작업이 가장 크게 셉니다. 하루 250줄씩 일주일(70점)이 하루 5,000줄(45점)보다 큽니다.

구분하지 못하는 것: 처음부터 다섯 파일에 나누어 쓴 새 코드는 한 파일에 쓴 것보다 더 셉니다(파일마다 400줄까지). 모듈을 잘 나누는 것은 정상적인 좋은 작업이고 겉으로 똑같아 보이기 때문입니다. 곡선 덕분에 차이는 작아서 줄이 다섯 배여도 점수는 2.2배입니다. 원본을 지우지 않고 복사한 코드나, 지우는 일을 다른 커밋으로 미룬 이동도 아직 새 줄로 셉니다. 이런 것은 검토하는 사람이 봅니다.

하루 상한과 옮긴 줄 규칙은 규칙 버전 3(2026-12-23)부터 기록되는 작업에 적용합니다. 그전 원장 줄은 받은 점수를 그대로 둡니다.

## 인정 단계

| 점수 | 인정 |
|---:|---|
| 10 | 감사 명단: CONTRIBUTORS.md, README, 리더보드에 이름 |
| 100 | 핵심 기여자 |
| 500 | 기둥 |

리더보드에는 최근 7일만 보는 **이번 주** 순위도 있어서, 처음 온 사람도 첫 주에 1등을 할 수 있습니다. 작업이 머지되면 메인테이너(또는 머지하는 에이전트)가 날짜와 한 일을 영어와 한국어로 적은 감사 글을 남깁니다. 감사 글은 점수를 바꾸지 않습니다.

## 기여가 빠짐없이 세어지게

- GitHub가 아는 이메일로 커밋하세요. GitHub 비공개 주소(`12345+아이디@users.noreply.github.com`)는 자동으로 계정에 연결됩니다.
- 함께 작업했다면 `Co-authored-by: 이름 <이메일>` 줄을 넣으세요. 공동 작성자는 커밋을 똑같이 나눕니다.
- AI 코딩 에이전트를 써도 됩니다. 에이전트 자신은 순위에 오르지 않습니다. 내가 커밋 작성자이고 에이전트가 `Co-authored-by`로만 붙으면 커밋 전체가 내 작업입니다. 에이전트가 자기 이름으로 커밋할 때는 메시지에 `Requested-by: 내-github-아이디`를 꼭 넣어 주세요. 없으면 누구 작업인지 알 수 없어 메인테이너 몫으로 셉니다.
- `main`은 병합으로 가져오세요 (`git merge origin/main` 또는 `node scripts/merge-main.mjs`). `main`의 트리를 일반 커밋으로 복사하거나 전부 지웠다 되살리지 마세요. 그런 커밋은 0점이고, 그 안에 든 내 줄도 함께 빠집니다.
- git 없이 [업로드 페이지](https://yj-yu.github.io/koreaworld-rpg/contribute/)로 3D 모델을 보내면 접수 봇이 내 이름으로 커밋하므로 다른 커밋처럼 셉니다.
- 아직 세지 않는 것: 이슈 제보와 리뷰. 분명한 도움이라, 조작할 수 없게 세는 방법을 찾고 있습니다.

## 숫자를 믿을 수 있는 이유

사람이든 AI든 숫자를 직접 쓰지 않습니다. `scripts/credits.mjs`가 git에서 모두 계산하고, 매일 도는 워크플로가 새 커밋을 `credits/ledger.jsonl`에 덧붙입니다.

- 원장은 덧붙이기만 되고, 줄마다 앞 줄의 해시를 품습니다. 한 줄을 고치거나 순서를 바꾸거나 지우면 사슬이 끊겨 CI가 실패합니다.
- 줄마다 그 커밋에서 다시 계산할 수 있습니다. 매일 작업은 덧붙이기 전에 원장 전체를 다시 계산해 맞춰 봅니다.
- 사람은 이메일의 해시로 구분합니다(이메일은 저장하지 않음). 한번 누군가의 것이 된 해시는 다른 사람에게 옮길 수 없습니다.
- 점수 규칙(`credits/rules.json`)을 바꾸려면 버전을 올리고 변경 기록을 남겨야 하고, 규칙, 스크립트, 워크플로는 메인테이너 검토를 거칩니다(`.github/CODEOWNERS`).
- CONTRIBUTORS.md, README 표, `credits.json`은 원장과 정확히 같아야 합니다.

직접 확인하기:

```bash
git clone https://github.com/yj-yu/koreaworld-rpg && cd koreaworld-rpg
node scripts/credits.mjs check --full     # 원장 전체를 git에서 다시 계산
```

2026-12-12 이전 기록은 합쳐져 사라졌습니다. 메인테이너가 AI 에이전트와 함께 혼자 한 창업 작업은 그때의 트리 전체로 잰 한 줄로 남아 있습니다.
