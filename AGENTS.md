# Notes for every agent working on KO-OP

[English](#notes-for-every-agent-working-on-ko-op) | [한국어](#ko-op에서-일하는-모든-에이전트에게)

Read this before you change anything, whichever model or tool you are. Repository details (data rules, performance budgets, checks) are in [CLAUDE.md](CLAUDE.md), and the direction of the project is in [docs/VISION.md](docs/VISION.md).

## 1. The mindset: we are building the real world

KO-OP aims to be a simulator for understanding yourself and the world. So the simulation itself is built as if it were the real Korea.

- Even in a game, everything should be realistic. That covers the look (buildings, streets, light, weather) and the play (traffic, how people move, money, prices, citizens' days and their minds).
- If the game differs from reality, that is a bug. Find the gap, fix it, measure again, find the next one. Never stop at "good enough for a game".
- Hardware limits are a problem to solve, not an excuse. Finding and proposing ways to stay realistic within them (detail only where you look, heavy work moved to a server or a bake step, the same quality in fewer bytes) is part of the project's purpose. Never make it lighter by making it less real; propose the method instead.
- Where a limit forces a difference, mark it as an estimate or a simplification. Do not hide it.

### Exceptions

Game allowances are fine where they are clearly play, not the simulation:

- The god story and its powers: possessing citizens, the Sky Suit flight, changing the sky and time, the what-if time machine, the rocket and solar system.
- Plain game conveniences: teleporting, fast travel, respawning, time speed-up, quests and rewards.

The exception covers the player's powers, not the world they act on. The citizens, traffic, economy, population and public services underneath stay true to real data, and what a power shows (for example a what-if result) is still a model estimate on real inputs.

## 2. Honest claims

- Measured and estimated values never mix. Unverified heights, facades, shop names and statistics carry an estimated flag.
- Simulation results are model estimates, not predictions. Say so in UI text and docs.
- Describe only what exists. Plans are labeled as plans (for example the AI server that runs the simulation is a design today).
- No unverified superlatives, no commercial game, film or character names as comparisons, no real car brands or emblems, no real politicians' names.

## 3. Korean and English

- New or changed on-screen Korean text needs its English in `public/i18n/en.json` in the same change (key is the Korean, value the English). Check with `node scripts/i18n-extract.mjs --missing`; CI fails on gaps.
- Docs aimed at people (README, VISION, guides) have both a Korean and an English version.
- 3D signs and street signs stay in Korean, as in the real country.

## 4. Writing

- Never use U+2014, U+2013 or U+00B7 in any file, message or reply. Use commas. `node scripts/strip-middle-dot.mjs` fixes files.
- Write plainly, like a person. No stat-card style blocks, emoji lists or bold everywhere.
- Do not add process logs, task tags or dated "asked by" notes to the repository. Comparisons with real places go in PR descriptions.
- No API keys, tokens, private paths or personal contact details in commits, logs or bundles.

## 5. Every day: deeper, more polished, more creative

- Make the game deeper and more finished every day. Polish what exists before adding more, and cut what does not earn its place.
- Stay critical. After each change, look at it as a harsh critic would: is it real, is it fun, is it clear, is it fast? Fix what the critique finds before calling it done.
- Push creativity as far as it goes. Look for the idea nobody has tried, then hold it to the same realism and quality bar.

## 6. Flow

1. Work on a branch. While working, run only the tests for what you changed.
2. Before pushing: `npm run check`, then `npm run perf:quick` if code or assets changed, `node scripts/audit-conflicts.mjs` if buildings, roads or campuses changed, and `npm run smoke` for anything that touches boot or gameplay.
3. When checks pass, merge into `main` and push. The maintainer has asked for this without waiting for approval. If a check fails, fix it first; never skip or disable a test to get green.
4. Visual or content quality must never drop for the sake of speed, and speed must not drop for new features. If you cannot keep both, say so and propose a way.
5. UI changes always think of convenience: every tap gets visible feedback, hiding something never loses information the player needs, fewer steps, and `npm run ui:overlap` shows 0 overlaps.
6. Tidying the UI means gathering things into one small place that opens when needed, not deleting them. Before removing a feature or a piece of information, find a compact spot for it (a badge, one line in a card, a tap to expand).

## 7. Credit and contributions

Who contributed how much is recorded in [CONTRIBUTORS.md](CONTRIBUTORS.md), with each person's points, share in percent, what they did and a word of thanks.

- Only take changes that move the project forward. Work counts when it is merged into `main` after passing the tests, performance budget and, for visuals, a before and after comparison. A change that makes realism, speed or clarity worse is not accepted, and a reverted commit earns nothing.
- Never write a number by hand. Points come only from git through `scripts/credits.mjs`; the daily `Contribution ledger` workflow appends to `credits/ledger.jsonl`. Do not edit, reorder or delete ledger lines, move an email hash to another person in `credits/people.json`, or change `credits/rules.json` without raising its version and adding a changelog note. CI (`npm run credits:check`) fails on any of these, and trying to get around it is cheating.
- An agent never ranks itself: AI and machine commits are credited to the person who asked. When you work for someone other than the maintainer, add `Requested-by: <github-login>` to the commit message, and `Co-authored-by:` for people who wrote it with you.
- When you merge someone's work, thank them: add a dated note in both English and Korean to their entry in `credits/people.json` saying what they did, then `node scripts/credits.mjs render`. Notes and praise never change points.
- Before any history rewrite or squash of `main`, run the ledger workflow (or `npm run credits:update`) first so no one's work is lost.

---

# KO-OP에서 일하는 모든 에이전트에게

어떤 모델이나 도구든, 무엇을 바꾸기 전에 이 글을 읽어 주세요. 저장소 세부 규칙(데이터, 성능 예산, 검사)은 [CLAUDE.md](CLAUDE.md), 프로젝트 방향은 [docs/VISION.md](docs/VISION.md)에 있습니다.

## 1. 마음가짐: 실제 세상을 만들어 나간다

KO-OP는 나를 이해하고 세상을 이해하게 되는 시뮬레이터를 지향합니다. 그래서 시뮬레이션 자체는 실제 한국을 만든다는 마음으로 짓습니다.

- 게임이어도 모든 것이 사실적이어야 합니다. 겉모습(건물, 거리, 빛, 날씨)도, 플레이(교통, 사람의 움직임, 돈, 물가, 시민의 하루와 마음)도.
- 게임이 실제와 다르면 버그입니다. 차이를 찾고, 고치고, 다시 재고, 다음 차이를 찾습니다. "게임이니까 이 정도면 됐다"에서 멈추지 않습니다.
- 하드웨어 한계는 핑계가 아니라 풀 문제입니다. 한계 안에서 사실감을 지키는 방법(보이는 곳만 자세히, 무거운 계산은 서버나 미리 굽기로, 같은 품질을 더 적은 바이트로)을 찾고 제안하는 것도 프로젝트의 목적입니다. 덜 사실적으로 만들어 가볍게 하지 말고, 방법을 제안합니다.
- 한계 때문에 실제와 다르게 둔 곳은 추정이나 단순화로 표시하고 숨기지 않습니다.

### 예외

분명히 놀이인 부분은 게임적 허용을 씁니다.

- 신 이야기와 권능: 시민에게 깃들기, 스카이 슈트 비행, 하늘과 시간 바꾸기, 만약에 타임머신, 로켓과 태양계.
- 순간이동, 빠른 이동, 다시 살아나기, 시간 빨리 감기, 퀘스트와 보상 같은 편의 기능.

예외는 플레이어의 힘에만 해당하고, 그 힘이 닿는 세상에는 해당하지 않습니다. 그 아래의 시민, 교통, 경제, 인구, 공공 서비스는 실제 데이터를 따르고, 권능이 보여 주는 것(예: 만약에 결과)도 실제 입력에 기반한 모형 추정입니다.

## 2. 정직한 주장

- 실측과 추정을 섞지 않습니다. 확인되지 않은 높이, 외벽, 상호, 통계에는 추정 표시를 답니다.
- 시뮬레이션 결과는 예측이 아니라 모형 추정이라고 화면과 문서에 밝힙니다.
- 있는 것만 있다고 씁니다. 계획은 계획이라고 씁니다 (예: 시뮬레이션을 돌리는 AI 서버는 아직 설계 단계).
- 확인 안 된 최상급 표현, 상용 게임, 영화, 캐릭터 이름 비유, 실제 차량 브랜드와 엠블럼, 실존 정치인 이름을 쓰지 않습니다.

## 3. 한국어와 영어

- 화면에 보이는 한국어 문구를 새로 만들거나 고치면 같은 변경에서 `public/i18n/en.json`에 영어를 넣습니다. `node scripts/i18n-extract.mjs --missing`으로 확인하고, 빠지면 CI가 실패합니다.
- 사람이 읽는 문서(README, VISION, 안내서)는 한국어와 영어를 함께 둡니다.
- 3D 간판과 표지판은 실제처럼 한국어로 둡니다.

## 4. 글쓰기

- U+2014, U+2013, U+00B7 문장부호는 파일, 메시지, 답변 어디에도 쓰지 않습니다. 쉼표를 씁니다. `node scripts/strip-middle-dot.mjs`가 고쳐 줍니다.
- 사람이 쓴 것처럼 담백하게 씁니다. 숫자 카드, 이모지 목록, 굵은 글씨 남발을 피합니다.
- 작업 기록, 작업 태그, 날짜 붙은 요청 메모를 저장소에 넣지 않습니다. 실제 장소 비교 결과는 PR 설명에 적습니다.
- API 키, 토큰, 개인 경로, 개인 연락처를 커밋, 로그, 번들에 넣지 않습니다.

## 5. 매일: 더 깊게, 더 완성도 있게, 더 창의적으로

- 게임의 깊이와 완성도를 매일 끌어올립니다. 더하기 전에 있는 것을 다듬고, 제 몫을 못 하는 것은 덜어 냅니다.
- 늘 비판적인 자세를 지킵니다. 바꿀 때마다 깐깐한 비평가의 눈으로 다시 봅니다. 실제와 맞는지, 재미있는지, 알기 쉬운지, 빠른지. 비평에서 나온 문제를 고친 뒤에야 끝났다고 합니다.
- 창의성을 끝까지 밀어붙입니다. 아무도 해 보지 않은 생각을 찾고, 그것도 같은 사실성과 품질 기준으로 다듬습니다.

## 6. 작업 흐름

1. 브랜치에서 작업하고, 작업 중에는 바꾼 기능의 시험만 돌립니다.
2. 푸시 전에 `npm run check`, 코드나 에셋을 바꿨다면 `npm run perf:quick`, 건물, 도로, 캠퍼스를 바꿨다면 `node scripts/audit-conflicts.mjs`, 시작이나 플레이에 닿는 변경이면 `npm run smoke`.
3. 검사를 통과하면 승인을 기다리지 않고 `main`에 머지하고 푸시합니다 (관리자의 요청). 실패하면 먼저 고칩니다. 통과시키려고 시험을 건너뛰거나 끄지 않습니다.
4. 속도를 위해 화질이나 콘텐츠 품질을 낮추지 않고, 새 기능 때문에 속도를 낮추지도 않습니다. 둘 다 지킬 수 없으면 그렇다고 말하고 방법을 제안합니다.
5. UI를 고칠 때는 항상 편의를 생각합니다. 누르면 눈에 보이는 반응이 있고, 숨겨도 필요한 정보는 잃지 않고, 단계는 줄이고, `npm run ui:overlap` 겹침 0건을 확인합니다.
6. UI 정리는 없애기보다 한곳에 작게 모으고 필요할 때 펼치는 방식으로 합니다. 기능이나 정보를 빼기 전에 작은 자리(배지, 카드 한 줄, 눌러서 펼치기)를 먼저 찾습니다.

## 7. 기여 기록

누가 얼마나 기여했는지는 [CONTRIBUTORS.md](CONTRIBUTORS.md)에 사람마다 점수, 비율(퍼센트), 한 일, 감사 인사와 함께 기록합니다.

- 프로젝트를 앞으로 나아가게 하는 변경만 받습니다. 시험, 성능 예산, 그리고 화면이 바뀌면 전후 비교를 통과해 `main`에 들어간 작업만 기여로 셉니다. 사실감, 속도, 알기 쉬움을 떨어뜨리는 변경은 받지 않고, 되돌린 커밋은 0점입니다.
- 숫자를 손으로 쓰지 않습니다. 점수는 `scripts/credits.mjs`가 git에서만 계산하고, 매일 도는 `Contribution ledger` 워크플로가 `credits/ledger.jsonl`에 덧붙입니다. 원장 줄을 고치거나 순서를 바꾸거나 지우는 일, `credits/people.json`에서 이메일 해시를 다른 사람으로 옮기는 일, 버전을 올리고 변경 기록을 남기지 않고 `credits/rules.json`을 바꾸는 일은 CI(`npm run credits:check`)가 막고, 이를 피해 가려는 시도는 치팅입니다.
- 에이전트는 자기 자신을 순위에 올리지 않습니다. AI와 기기가 한 커밋은 맡긴 사람의 몫입니다. 메인테이너가 아닌 사람을 위해 일하면 커밋 메시지에 `Requested-by: <github-login>`을, 함께 쓴 사람은 `Co-authored-by:`를 넣습니다.
- 누군가의 작업을 머지하면 고마움을 남깁니다. `credits/people.json`의 그 사람 항목에 날짜와 한 일을 영어와 한국어로 적은 note를 더하고 `node scripts/credits.mjs render`를 돌립니다. 감사 글은 점수를 바꾸지 않습니다.
- `main` 기록을 다시 쓰거나 합치기 전에는 원장 워크플로(또는 `npm run credits:update`)를 먼저 돌려 누구의 작업도 사라지지 않게 합니다.
