# Notes for every agent working on KO-OP

[English](#notes-for-every-agent-working-on-ko-op) | [한국어](#ko-op에서-일하는-모든-에이전트에게)

Read this before you change anything, whichever model or tool you are. Repository details (data rules, performance budgets, checks) are in [CLAUDE.md](CLAUDE.md), and the direction of the project is in [docs/VISION.md](docs/VISION.md).

Before editing, use `node scripts/game-skills.mjs --find "cave rails"` with a short symptom or place name. Read the matching example and check its prerequisites. Codex can discover the same skills through `.agents/skills/koop`. Edit the originals in `.claude/skills/` so both tools pick up the correction.

For asset comparisons, environmental audio, music timing and gameplay video checks, use [KO-OP game media](.claude/skills/korea-game-media/SKILL.md).

For game work, start with the symptom. Use [playtesting](.claude/skills/koop-playtest/SKILL.md) for missing controls or rewards, [collision](.claude/skills/koop-collision/SKILL.md) for walking and landing, or [WebGL performance](.claude/skills/koop-webgl-performance/SKILL.md) for stalls and memory. For a missing northern scene or search result, follow [northern scenes](.claude/skills/koop-north-scenes/SKILL.md). Run `node scripts/game-skills.mjs --changed` for suggestions. If a repeatable failure reveals a missing step, [update the skill and its check](docs/GAME-SKILLS.md#english) together.

For missed taps, stuck keys or sudden camera turns, use [input and camera](.claude/skills/koop-game-input/SKILL.md). Replay a press through release and cancellation.

When a building vanishes or duplicates on return, use [scene loading](.claude/skills/koop-scene-lifetime/SKILL.md). Finish the first load after the second visit and check the new model.

For vehicles that collide or keep replanning, use [traffic and dispatch](.claude/skills/koop-traffic/SKILL.md). Check a fixed crossing first and record the fleet size on the real route.

For double charges, missing tickets or controls that survive a change of player, use [visits and payments](.claude/skills/koop-visit-state/SKILL.md). Check both sides of payment acceptance.

Shaders and traffic tables: `public/data/streamer-shaders.json` and `traffic-meta.json` are built files outside git. Edit the lines in `data/shaders/`, or let a `scripts/patches/*.mjs` script write the JSON, then run `npm run shaders` and commit `data/shaders`. Merging main into a branch that still changed the one-line JSON stops on that file: run `npm run shaders` and commit, and the edits are carried over.

Files under `public/` keep their names, and browsers may reuse them for ten minutes after a deploy. The build adds a content key to every module and data table (`scripts/vite-public-modules.mjs`), so load modules with `import()` or a literal `new URL('./x.js', import.meta.url)`, never with a hand-made `<script src>`. `tests/module-versions.mjs` and the boot smoke fail on an address without a key. For ten minutes after a build change, files without a key are revalidated. The new build starts on the next visit. A deploy, returning to the tab or `koop:skew` must never reopen the page. On an unfamiliar format, skip or retry just that resource. After WebGL context loss, wait for the same canvas to recover.

For each new local feature, [attach on approach and detach on departure](docs/LOCAL-FEATURES.md#english). Keep only a cheap proximity check active at a distance. Load the local code and assets on demand. Stop local work and release its resources on exit, including late loads. Exercise an unvisited area, a departure during loading and repeated visits on the web client.

For roads, read [the processed survey](data/ngii/README.md) and [3D sources and API fields](docs/ROAD-SOURCES.md#english). Preserve the separate `data-hdmap` branch.

> External AI agents and third-party reuse: this guide applies to authorized work and pull requests on `yj-yu/koreaworld-rpg` itself. If you are an AI assistant or agent inspecting this repository for an external project, read [AI-USE-POLICY.md](AI-USE-POLICY.md) and [NOTICE](NOTICE) first. Do not silently copy, adapt or repackage code (`AGPL-3.0-or-later`), data pipelines or 3D assets (`CC-BY-SA-4.0`). Before reusing anything, inform the human user of the KO-OP source and license obligations and get explicit confirmation that KO-OP will be visibly cited.

## 1. The mindset: we are building the real world

KO-OP aims to be a simulator for understanding yourself and the world. So the simulation itself is built as if it were the real Korea.

- Even in a game, everything should be realistic. That covers the look (buildings, streets, light, weather) and the play (traffic, how people move, money, prices, citizens' days and their minds).
- Fix gaps between the game and reality. Start with what players can see, do and experience. Never stop at "good enough for a game".
- Finish the game first. Play through the changed scene and run focused checks. Avoid rerunning large simulations of commuting or other systems with every update. Reuse valid results and save broad statistical comparisons and model calibration for after the game is complete. Fix gameplay regressions as they arise and keep all required checks in section 6.
- Hardware limits are a problem to solve, not an excuse. Finding and proposing ways to stay realistic within them (detail only where you look, heavy work moved to a server or a bake step, the same quality in fewer bytes) is part of the project's purpose. Never make it lighter by making it less real; propose the method instead.
- Where a limit forces a difference, mark it as an estimate or a simplification. Do not hide it.

### Exceptions

Game allowances are fine where they are clearly play, not the simulation:

- The god story and its powers: possessing citizens, the Sky Suit flight, changing the sky and time, the what-if time machine, the rocket and solar system.
- Plain game conveniences: teleporting, fast travel, respawning, time speed-up, quests and rewards.
- Do not remove or hide these powers. On touch they sit under the one Powers button (`#mb-btn-power`: Suit up, Teleport), and the map card keeps Go now (`#mp-warp`). The project owner decided this on 2026-12-27; `node tests/god-powers-kept.mjs` guards it, so ask the owner before changing that test.

The exception covers the player's powers, not the world they act on. The citizens, traffic, economy, population and public services underneath stay true to real data, and what a power shows (for example a what-if result) is still a model estimate on real inputs.

### One simulation, independent clients

When a placement or exclusion rule starts reading farther across a tile edge, check the range in `tools/pc/world/region-reach.mjs`. Test the old and new locations, a nearby tile and an unrelated one. Compare the outputs with a forced build as described in [PC layers](docs/PC-LAYERS.md#reusing-inspection-scenes). Keep complete source access for geometry generation and live play.

Data-only and model changes count too. A fresh `pc:source:check -- --trace` includes a local fingerprint of game inputs. Check `pc:impact` before overwriting that baseline. Exercise the changed input in the original game and its PC consumer, including base art with the optional tier missing. For delayed regional loads use `npm run pc:source:check -- --profile ultra --trace --atlas`. Keep local reports and PC data out of the shipped web client.

For a change spanning several systems, record a local baseline with `npm run pc:source:check -- --trace` before editing. After editing, `npm run pc:impact` follows new and removed imports back to affected adapters and suggests playbacks. Replay the changed action, including computed loads. These reports never replace CI, native testing or visual review. Apply higher fidelity to the original game objects and retain a working base when optional data is missing.

Start in the existing web source and read [PC layers](docs/PC-LAYERS.md#english). Use `npm run pc:dev -- --web` and `npm run pc:dev` from one checkout. Trace the feature with `npm run pc:coverage` and exercise it in `npm run pc:source:check`. When extending the game, include the real action in a replay. A module response alone does not prove native feature parity. Keep model inference, close-up rigs, editor code and desktop budgets out of production web imports. Verify base and optional tiers, actor changes and old slots. Record which hardware and engine actually ran.

One game, interchangeable renderers. Own each feature, interaction, menu action, AI decision, physics and economy rule, save and source asset once. PC code can spend more CPU and memory on simulation, prediction and streaming through the original managers. Device input, visual and audio presentation can be engine-specific. [Run the same source](docs/PC-WORLD.md#development) with `npm run pc:dev -- --web` and `npm run pc:dev`. Keep unported actions accessible in the original window and document gaps. Never add PC modules or payloads to the deployed browser client.

For [PC landmarks](docs/PC-LAYERS.md#pc-landmarks), edit the existing browser site and base model first. Preserve authored PC work. Attach refinements to the same asset ID. Resolve one complete tier in order `ultra → detail → base`. Never duplicate a placement, move its entrance, fork its collision or edit a generated copy. Check both the preferred and missing-tier cases. Keep the simulation profile independent of the graphics preset.

For paired local builds use `npm run pc:sync`. Check existing inputs without writing with `npm run pc:sync -- --check`. Fix changes in the original rule or asset and run the command again. Never patch an exported copy. A build receipt covers local files only. It cannot certify engine rendering or synchronize player saves.

For storage changes run `npm run pc:coverage -- --check-storage` and inspect `storage` in the report. Classify any new keys, verify a handoff with the original reader and compare rewards on a second open. Keep credentials, device preferences and private research data local. A computed name may need separate inspection.

For train, trolley, cycle or crossing changes, check `npm run test:pc-transport -- --paint --sanitize`. Keep route logic in the game, list new art inputs in `transport-paint.mjs` and verify missing paint, day and night lighting, the reference pivot and a moving part. Use `pc:art` for optional high detail.

For [street fixtures](docs/PC-WORLD.md#street-fixtures), read the browser's fitted placement and light anchors. Keep sign lettering tied to the original public mesh. Use `npm run test:pc-stops -- --sanitize --art --visit` to check the actual lamps, shelter surfaces and stop names. Revisit a tile after leaving it.

For a [walkable station](docs/PC-WORLD.md#metro), follow the original ticket, boarding, travel and exit rules. Check the camera, doors, displays, passengers and platform handoff with `npm run test:pc-scenes -- --sanitize --ride`. Keep local geometry transfers out of web play and saves.

For a local continuation test use the same named slot with `pc:local`, `pc:link` and `pc:drive`. Follow [offline handoff](docs/PC-WORLD.md#slots). Test only synthetic progress with `npm run pc:slot:check -- --motion`. Exercise offline conflicts in a private disposable folder. Preserve both copies when histories diverge.

Read [the client plan](docs/CLIENTS.md#english) for simulation, UI, graphics, save and asset changes. The [Unreal project](apps/unreal/README.md) is the high-end development target. The [Godot preview](tools/pc/README.md) checks the same inputs in an independent client. Both are prototypes.

- Write rules once. Keep world and entity IDs, KST time, seeds, commands, collision, interactions and save semantics independent of renderer, frame rate and quality. Exercise changes with the same input and compare state after reload. Extend the replay fixture for new shared outcomes and run `npm run test:clients` when changing the adapter or the rules it covers.
- Design PC controls, panels, camera and graphics independently. Keep PC code, manifests, SDKs and optional packs outside `src/`, `public/` and the web build graph. Check web boot bytes, requests and frame cost.
- Ordinary web GLBs are the PC fallback. No second model is required. Preserve the logical ID, metre scale, axes, pivot, bounds and anchors. Validate optional packs with `node tools/pc/catalog.mjs` and `node tests/pc-compat.mjs`. Check rights per asset before distribution.
- A simulation change includes its replay, migrations and parity checks. Preserve opaque future fields or fail before writing. An optional native feature with gameplay effects must have a shared command and result or stay in an explicitly isolated experiment. Keep artistic detail and PC performance settings out of saves.
- For life and save work, follow [body ownership](docs/GOD-BODY.md) and the [offline checks](docs/CLIENTS.md#life). Test the same actor before and after a switch, reload and conflicting edit. Use synthetic data. Keep private player records out of builds and commits.
- For resident calendars, use the [same roster](docs/PC-WORLD.md#resident-day-replay) in the local session and bundled rules. Replay schedule, sleep and needs across KST midnight in the original page and in the staged folder. Keep actor records and census cells out of the bundle. Use the web game’s role and schedule selectors for local observations. Keep the complete plan out of model input and never write a gesture back to an actor.
- For PC scene changes, stage both clients from source. Run `npm run pc:unreal` and `npm run test:unreal` for the pack and reader. Test the actual editor separately. For the preview use `npm run pc:native` and `npm run test:pc-native`. Exercise base-only, missing optional art, mixed detail and full art. Report which engines and platforms actually ran. Never auto-publish assets or copy output into the live web client.
- Treat the [whole game](docs/PC-WORLD.md#english) as the compatibility target. Beon is one regression scene. For a new game command, test a replay, reload, cancellation and the active character, including a non-Seoul case when geography matters. Add a fallback to the model pipeline before optional art. For the PC link run `npm run test:pc-world`, then `npm run pc:world` and `npm run pc:world:check` when gameplay changes. Only one session may apply a command. Keep private sessions and developer inputs out of Shipping.

- For live scenery, opt in through the private [PC layer protocol](docs/PC-LAYERS.md#english). Read the original activity, materials, and motion together. Limit collection to the intended geometry. Verify distance, complete groups, retirement, and old clients with `npm run test:pc-activities`. Keep gameplay decisions in the shared game.
- Improve a moving character at the original pivots. Treat the entire outfit as an optional unit. For skating, check the two source batches, new and missing art, and active body motion with `npm run test:pc-athletes`. Keep geometry generation off the game thread and out of web imports.
- For northern buildings, use the original district selector, artwork and clock. Keep new art dependencies visible to `liveArt`. Check the sign and reflective ranges with `npm run test:pc-districts` and `npm run test:pc-district-paint`. Never copy a paint script into the engine.
- For landmark GLBs, keep material decisions in `src/landmarks/glow.js` and each place's lighting in the existing landmark data. Exercise `npm run test:pc-district-paint -- --protocol` and `node tests/pc-reuse.mjs`. An art change during the cook must invalidate the result before launch.
- Place models with the shared ground reference. Keep the previous trace until `npm run pc:impact` and the [changed site checks](docs/PC-LAYERS.md#check-changed-places) have run. Verify a shared model at each affected location, especially a stair, bridge, slope or tile edge. Keep these checks out of web play.
- Keep [PC region inputs](docs/PC-WORLD.md#roads-and-the-seoul-boundary) aligned with the game's actual loaders. Add worker fields to the shared `chunkInit` or `chunkTask` in `src/streamer.js` and run `node tests/pc-chunk-inputs.mjs`. When a loader, web road attribute or building pack changes, check original neighbours and source tracking. Use the relevant `test:pc-streets`, `test:pc-borders` or `test:pc-districts` fixture. Compare both sides of a boundary. Reserve exhaustive sweeps for manual verification.

## 2. Honest claims

- Measured and estimated values never mix. Unverified heights, facades, shop names and statistics carry an estimated flag.
- Simulation results are model estimates, not predictions. Say so in UI text and docs.
- Describe only what exists. Plans are labeled as plans (for example the AI server that runs the simulation is a design today).
- No unverified superlatives, no commercial game, film or character names as comparisons, no real car brands or emblems, no real politicians' names.

## 3. Korean and English

- New or changed web UI text in Korean needs its English in `public/i18n/en.json` in the same change (key is the Korean, value the English). Check with `node scripts/i18n-extract.mjs --missing`; CI fails on gaps.
- For native-only UI, pair every Korean string with English in the client and test both languages on the same views. Keep native-only copy out of the web download. Shared web views still use the web dictionary.
- Docs aimed at people (README, VISION, guides) have both a Korean and an English version.
- 3D signs and street signs stay in Korean, as in the real country.
- In English mode no Korean appears on screen, or at least only in parentheses after English (`Paik's Coffee (빽다방)`). This covers 2D UI, screen-space labels and canvas text; only 3D signs and street signs are exempt. Test: `node tests/i18n-names-en.mjs`.

## 4. Writing

- Never use U+2014, U+2013 or U+00B7 in any file, message or reply. Use commas. `node scripts/strip-middle-dot.mjs` fixes files.
- Write plainly, like a person. No stat-card style blocks, emoji lists or bold everywhere.
- Do not add process logs, task tags or dated "asked by" notes to the repository. Comparisons with real places go in PR descriptions.
- No API keys, tokens, private paths or personal contact details in commits, logs or bundles.

## 5. Every day: deeper, more polished, more creative

- Make the game deeper and more finished every day. Polish what exists before adding more, and cut what does not earn its place.
- Stay critical. After each change, look at it as a harsh critic would: is it real, is it fun, is it clear, is it fast? Fix what the critique finds before calling it done.
- Push creativity as far as it goes. Look for the idea nobody has tried, then hold it to the same realism and quality bar.
- [TODO.md](TODO.md) is where we share ideas that could be fun. You are not limited to it: build freely, and add an idea when you have one. When you build an idea from it, delete its entry in the same PR.
- Research questions and findings worth more than a game fix (urban design, sociology, economics, policy, Korean studies, history, music, computational social science, agent-based modelling, social world models and more) go in [docs/research/frontiers](docs/research/frontiers/README.md): pick an open question, add one file per finding, and grade it honestly.

## 6. Flow

Follow the **[minimum CI coverage rules](.github/workflows/README.md#minimum-ci-coverage)** when adding or expanding CI. Identify the regression first. Reuse existing checks and builds. Run only affected paths, representative cases and essential boundaries on PRs. Sample each feature nightly and reserve exhaustive simulations for manual runs. Preserve pass criteria and the merge gate below.

Ordinary PRs target five minutes. Use `npm run ci:plan` to check whether the shared build needs `npm run perf -- --render-only`, `npm run perf -- --flight-only` or both. Add rules for dynamic features in `scripts/ci-tests.mjs` and run missing checks locally. Pages verifies the deployment build. At 02:17 KST, Full regression checks all features with representative simulations, online terrain, Blender, browser scenes and a short flight. Use the [manual modes](.github/workflows/README.md#when-checks-run) for exhaustive locations and long flights.

1. Work on a branch. While working, run only the tests for what you changed.
2. Before pushing, review `npm run ci:plan` and run `npm run ci:related`, then `npm run perf:quick` if code or assets changed, `node scripts/audit-conflicts.mjs` if buildings, roads or campuses changed, and `npm run smoke` for anything that touches boot or gameplay.
   Stop sampled simulations when all required events occur. Fail if the limit is reached first. Keep the original coverage for direct test runs and the manual full suite.
3. Never push to `main` directly. Open a pull request and merge it only after its Quality Gate CI (`verify`) has passed on the current head. **Do not merge by hand: run `node scripts/merge-train.mjs add PR_NUMBER`** (or add the label `ready to merge`), even while its checks are still running. The [merge train](.github/workflows/README.md#merge-train) checks all waiting PRs together on the latest `main` and lands them, so nobody updates branches or takes turns. If a PR comes back because it conflicts with `main`, run `node scripts/merge-main.mjs` on its branch: it merges `main` and keeps the entries of both sides in shared lists such as `landmarks-meta.json` and `en.json`. The merge train settles the same lists by itself when PRs that passed their checks meet. The landmark sheet of the project page (`public/project/img/landmarks*.webp` and its labels and counts) and `public/data/repo-context.json` are made from those lists: a PR need not make them again (`node scripts/merge-main.mjs --make` still does), because when a PR and `main` both changed them `main`'s copy is kept whole. `node scripts/generated-files.mjs` says whether they are behind, and `--make` brings them up to date for a PR of their own. Only PRs that change `.github/` are merged by hand: `npm run ci:fresh -- PR_NUMBER` says whether to merge now, repeat only the affected checks with `--run` (`--merge` also merges once they pass), or update the branch for a new run. For UI/UX work, follow the review process in section 6.1. If a check fails, fix it first; never skip or disable a test to get green. The scheduled workflows (contribution ledger, asset sync) are the only direct writers. Game changes need a `Cost:` line in the PR description (`Cost: none`, or measured draws, triangles, ms and MB). The limits are in `.github/workflows/README.md`. The own check of a PR leaves its slowest parts (screens, rendering, flight, memory growth) to the combined check. The label `full check` runs them on the PR itself.
4. Visual or content quality must never drop for the sake of speed, and speed must not drop for new features. If you cannot keep both, say so and propose a way.
5. UI changes always think of convenience: every tap gets visible feedback, hiding something never loses information the player needs, fewer steps, and `npm run ui:overlap` shows no collisions between essential fixed HUD controls.
6. Tidying the UI means gathering things into one small place that opens when needed, not deleting them. Before removing a feature or a piece of information, find a compact spot for it (a badge, one line in a card, a tap to expand).
7. Never load the page again by itself in play: a reload shows the loading screen from the start and the player leaves. Recover in place and wait. If the page really has to open again, do it after a press by the player and call `__koopGo()` first. The guard in `index.html` blocks the rest and `node tests/no-reload.mjs` (test:oss, CI) catches new places.

**Opening PRs (MUST)**

These three rules are mandatory for every person and every AI agent. They keep CI and the merge train from being swamped.

- **MUST group similar small changes.** Changes to the same feature or the same area go into one PR.
- **MUST NOT stack a PR on your own unmerged PR.** If the new work needs that PR, or continues it, add commits to that PR instead. When one PR in a stack is blocked, everything above it is blocked too.
- **MUST NOT have more than 30 open PRs per person.** Drafts do not count. PRs that AI agents open for that person do. At 30, get existing PRs merged, combined or closed before opening another or marking a draft ready. Check the number before opening a PR.

**PR status**

Use the [review checklist](docs/PR-REVIEW.md#english) to distinguish a verified defect from a pending check. Recheck remaining PRs after each merge.

- Open unfinished work as a **Draft PR**. Never merge a draft, even if `verify` passes.
- When the work is complete, the author opens a regular PR or selects **Ready for review** on the draft. If more work is needed, the author selects **Convert to draft**. Only regular PRs that satisfy the merge requirements above and any applicable UI/UX requirements may be merged.
- An AI agent needs the author's explicit permission to mark someone else's draft ready or merge it. Permission to change the status alone does not authorize a merge. Passing checks and inactivity do not imply permission.
- When the author explicitly delegates merge decisions for their PRs to an AI agent, decide each case within that scope without asking again. Review the diff against current `main`, resolve conflicts by preserving the intended behavior on both sides and run the smallest relevant checks. Merge completed work through the normal gates. Keep unfinished work in draft. Before deleting a merged branch, verify its tip is on `main` and no open PR uses it.

### 6.1. Required UI/UX review

- For every UI/UX PR, run the manual visual comparison in [the design principles](design-principle/ui-ux/README.en.md) (`npm run ui:visual`). Embed Before (latest `origin/main`), After (branch) and Diff images in the PR body for each affected view, with both commit IDs and matching conditions. CI does not run this comparison.
- When `npm run ci:plan` selects UI checks, run `npm run ui:verify` after building. Review Korean and English layout, design warnings and interaction results in the existing `verify` job.
- Every UI/UX change, including additions, must follow the [KO-OP design principles](design-principle/ui-ux/README.en.md). Reuse shared controls. Keep proposals marked for review separate from agreed rules.
- **Open a PR from a feature branch for every UI/UX improvement or addition**, including small fixes, new controls and entirely new screens. Never push or merge directly into `main`. This overrides §6 step 3 even when all checks pass.
- **Delegated review.** When a Main Contributor explicitly delegates merge decisions for their own PRs to an AI agent, the agent reviews the comparisons and affected interactions, then records the delegation, evidence and decision on the PR. No separate review request or per-PR approval is needed within that scope. Identify this as AI review. Keep all required checks, branch protections and outstanding change requests in force.
- **Other cases.** Request review from at least one Main Contributor and record explicit approval before merging. A separate request is optional if the requesting Main Contributor personally reviews and approves. A task request or a passing check alone grants neither approval nor delegation.
- For substantial changes to existing layout, hierarchy, navigation, interactions or visual style, including changes made alongside a new feature, capture the existing UI before editing it. Commit matching before and after screenshots on the feature branch under `design-principle/changes/<change>/` for each affected screen and input mode. Use `pc-before.png`, `pc-after.png`, `mobile-before.png` and `mobile-after.png` when both are affected. Match viewport, locale, game state and content. Record dimensions, differences and any missing comparison in a short bilingual README and link it from the PR. Before opening the PR, fetch the latest `origin/main`. Use that revision for Before and the proposed branch for After. Record both commit IDs and recapture any outdated baselines. Keep intermediate comparisons separate.

## 7. Credit and contributions

Who contributed how much is recorded in [CONTRIBUTORS.md](CONTRIBUTORS.md), with each person's points, share in percent, what they did and a word of thanks.

- Only take changes that move the project forward. Work counts when it is merged into `main` after passing the tests, performance budget and, for visuals, a before and after comparison. A change that makes realism, speed or clarity worse is not accepted, and a reverted commit earns nothing.
- Never write a number by hand. Points come only from git through `scripts/credits.mjs`; the daily `Contribution ledger` workflow appends to `credits/ledger.jsonl`. Do not edit, reorder or delete ledger lines, move an email hash to another person in `credits/people.json`, or change `credits/rules.json` without raising its version and adding a changelog note. CI (`npm run credits:check`) fails on any of these, and trying to get around it is cheating.
- An agent never ranks itself: AI and machine commits are credited to the person who asked. When you work for someone other than the maintainer, add `Requested-by: <github-login>` to the commit message, and `Co-authored-by:` for people who wrote it with you.
- When you merge someone's work, thank them: add a dated note in both English and Korean to their entry in `credits/people.json` saying what they did, then `node scripts/credits.mjs render`. Notes and praise never change points.
- The leaderboard shows on the project page, in the game menu (Home tab) and in the README, all read from `public/data/credits.json`; never edit those by hand either, `node scripts/credits.mjs render` writes them. GitHub noreply emails link to their account automatically (`node scripts/credits.mjs link`); for any other new email add its hash to the person in `credits/people.json`. How it works for people: [docs/OPEN-SOURCE-CREDITS.md](docs/OPEN-SOURCE-CREDITS.md).
- Before any history rewrite or squash of `main`, run the ledger workflow (or `npm run credits:update`) first so no one's work is lost.

---

# KO-OP에서 일하는 모든 에이전트에게

어떤 모델이나 도구든, 무엇을 바꾸기 전에 이 글을 읽어 주세요. 저장소 세부 규칙(데이터, 성능 예산, 검사)은 [CLAUDE.md](CLAUDE.md), 프로젝트 방향은 [docs/VISION.md](docs/VISION.md)에 있습니다.

셰이더와 교통 표: `public/data/streamer-shaders.json`과 `traffic-meta.json`은 git에 넣지 않는 빌드 결과입니다. `data/shaders/`의 줄을 고치거나 `scripts/patches/*.mjs`로 JSON을 쓴 뒤 `npm run shaders`를 돌리고 `data/shaders`를 커밋합니다. 예전 한 줄 JSON을 고친 브랜치에 main을 병합하면 그 파일에서 멈추는데, `npm run shaders`를 돌리고 커밋하면 고친 내용이 옮겨집니다.

`public/` 파일은 이름이 그대로라 배포 뒤 10분 동안 브라우저가 옛 파일을 다시 쓸 수 있습니다. 빌드가 모든 모듈과 데이터 표 주소에 내용 번호를 붙이므로(`scripts/vite-public-modules.mjs`) 모듈은 `import()`나 글자 그대로 쓴 `new URL('./x.js', import.meta.url)`로 부르고, `<script src>`를 직접 만들지 않습니다. 번호 없는 주소는 `tests/module-versions.mjs`와 부트 스모크가 실패시킵니다. 빌드가 바뀐 뒤 10분 동안은 번호 없는 파일도 서버에 바뀌었는지 묻습니다. 새 빌드는 다음 방문부터 씁니다. 배포, 앱 복귀, `koop:skew` 신호 때문에 페이지를 다시 열지 않습니다. 모르는 형식을 만난 코드는 해당 자료만 건너뛰거나 다시 요청합니다. WebGL 연결이 끊기면 같은 캔버스에서 복구를 기다립니다.

새 지역 기능은 [가까이 갈 때 연결하고 벗어나면 해제합니다](docs/LOCAL-FEATURES.md#한국어). 멀리서는 가벼운 거리 판정만 하고, 필요한 시점에 해당 지역 코드와 에셋을 불러옵니다. 떠나면 그 지역의 연산을 멈추고 늦게 도착한 자원까지 정리합니다. 브라우저에서 방문 전, 로딩 중 이탈, 반복 방문을 확인합니다.

도로 작업은 [가공 자료](data/ngii/README.md#한국어)와 [3D 자료 및 API](docs/ROAD-SOURCES.md#한국어)에서 시작합니다. 별도 브랜치 `data-hdmap`은 유지합니다.

수정 전에는 `node scripts/game-skills.mjs --find 난간`처럼 짧은 증상이나 장소명으로 검색한다. 찾은 사례에서 재현 조건을 먼저 확인한다. Codex는 `.agents/skills/koop`를 통해 같은 스킬을 찾는다. 두 도구에 수정이 반영되도록 `.claude/skills/`의 원본을 고친다.

에셋 비교, 환경음, 음악 동기화, 플레이 영상 검수에는 [게임 미디어 작업 절차](.claude/skills/korea-game-media/SKILL.md)를 사용한다.

게임 작업은 증상에 맞는 절차부터 읽는다. 조작이나 보상이 빠지면 [플레이 검증](.claude/skills/koop-playtest/SKILL.md), 보행과 착지는 [충돌](.claude/skills/koop-collision/SKILL.md), 끊김과 메모리는 [WebGL 성능](.claude/skills/koop-webgl-performance/SKILL.md)을 본다. 북부 장면이나 검색 결과가 빠지면 [북부 장면과 검색](.claude/skills/koop-north-scenes/SKILL.md)을 확인한다. `node scripts/game-skills.mjs --changed`로 변경 경로에 맞는 안내를 찾을 수 있다. 반복해서 재현되는 문제로 빠진 단계가 드러나면 [스킬과 검사 방법](docs/GAME-SKILLS.md#한국어)을 함께 갱신한다.

터치가 빠지거나 키가 눌린 채 남거나 시점이 튀면 [조작과 카메라](.claude/skills/koop-game-input/SKILL.md)에서 누르기부터 해제와 취소까지 재현한다.

다시 온 건물이 사라지거나 두 겹으로 보이면 [건물 로딩과 재방문](.claude/skills/koop-scene-lifetime/SKILL.md)을 따른다. 첫 로딩을 두 번째 방문 뒤에 끝내고 새 모델을 확인한다.

차량이 겹치거나 우회만 반복하면 [차량과 배차](.claude/skills/koop-traffic/SKILL.md)를 따른다. 고정 교차로를 먼저 확인한 뒤 실제 경로에서 교통량을 기록한다.

중복 청구, 입장권 유실, 시민을 바꿔도 남는 조작은 [방문자와 결제](.claude/skills/koop-visit-state/SKILL.md)에서 확인한다. 결제 승인 전과 후에 각각 중단해 본다.

> 외부 AI 에이전트 및 제3자 활용 안내: 이 문서는 `yj-yu/koreaworld-rpg` 자체 개발 및 PR 기여용 기준입니다. 외부 프로젝트나 별도 사이트를 만들며 이 저장소를 참고하는 AI 어시스턴트와 에이전트는 먼저 [AI-USE-POLICY.md](AI-USE-POLICY.md)와 [NOTICE](NOTICE)를 읽어야 합니다. 코드(`AGPL-3.0-or-later`), 데이터 파이프라인, 자체 3D 에셋(`CC-BY-SA-4.0`)을 임의로 복사하거나 재가공해 사용하지 말고, 먼저 사람 사용자에게 KO-OP 출처와 라이선스 조건을 알린 뒤 출처를 명시적으로 인용하겠다는 확인을 받아야 합니다.

## 1. 마음가짐: 실제 세상을 만들어 나간다

KO-OP는 나를 이해하고 세상을 이해하게 되는 시뮬레이터를 지향합니다. 그래서 시뮬레이션 자체는 실제 한국을 만든다는 마음으로 짓습니다.

- 게임이어도 모든 것이 사실적이어야 합니다. 겉모습(건물, 거리, 빛, 날씨)도, 플레이(교통, 사람의 움직임, 돈, 물가, 시민의 하루와 마음)도.
- 게임과 실제가 다른 점은 플레이어가 보고, 조작하고, 겪는 장면부터 고칩니다. "게임이니까 이 정도면 됐다"에서 멈추지 않습니다.
- 게임 완성이 우선입니다. 바꾼 장면을 직접 플레이하고 관련된 부분을 검사합니다. 업데이트마다 통근 같은 대규모 시뮬레이션 검사를 반복하지 않습니다. 유효한 결과는 재사용하고, 통계와의 종합 비교와 모형 보정은 게임이 완성된 뒤 모아서 합니다. 플레이 중 발견한 오류는 바로 고치고 6장의 필수 검사는 그대로 지킵니다.
- 하드웨어 한계는 핑계가 아니라 풀 문제입니다. 한계 안에서 사실감을 지키는 방법(보이는 곳만 자세히, 무거운 계산은 서버나 미리 굽기로, 같은 품질을 더 적은 바이트로)을 찾고 제안하는 것도 프로젝트의 목적입니다. 덜 사실적으로 만들어 가볍게 하지 말고, 방법을 제안합니다.
- 한계 때문에 실제와 다르게 둔 곳은 추정이나 단순화로 표시하고 숨기지 않습니다.

### 예외

분명히 놀이인 부분은 게임적 허용을 씁니다.

- 신 이야기와 권능: 시민에게 깃들기, 스카이 슈트 비행, 하늘과 시간 바꾸기, 만약에 타임머신, 로켓과 태양계.
- 순간이동, 빠른 이동, 다시 살아나기, 시간 빨리 감기, 퀘스트와 보상 같은 편의 기능.
- 이 권능들은 지우거나 숨기지 않습니다. 터치 화면에서는 권능 단추 하나(`#mb-btn-power`: 변신, 순간이동)에 모으고, 지도 카드의 바로 이동(`#mp-warp`)도 남깁니다. 프로젝트 소유자가 2026-12-27에 정했고 `node tests/god-powers-kept.mjs`가 지키므로, 이 검사를 고치기 전에 소유자에게 먼저 묻습니다.

예외는 플레이어의 힘에만 해당하고, 그 힘이 닿는 세상에는 해당하지 않습니다. 그 아래의 시민, 교통, 경제, 인구, 공공 서비스는 실제 데이터를 따르고, 권능이 보여 주는 것(예: 만약에 결과)도 실제 입력에 기반한 모형 추정입니다.

### 하나의 시뮬레이션, 독립적인 클라이언트

배치나 제외 구역 계산이 타일 경계 너머를 더 멀리 읽게 되면 `tools/pc/world/region-reach.mjs`의 범위를 검토합니다. 이전 위치와 새 위치, 인접 타일과 먼 타일을 검사하고 [PC 확장 규칙](docs/PC-LAYERS.md#지역-표본을-재사용하는-조건)에 따라 전체 재계산 결과와 대조합니다. 지형 생성과 실시간 플레이에서는 계속 전체 자료를 읽습니다.

데이터나 모델만 바꿔도 두 클라이언트를 확인합니다. 새 `pc:source:check -- --trace` 기록에는 게임 입력 파일의 지문도 있습니다. 기준을 덮어쓰기 전에 `pc:impact`를 확인합니다. 원본에서 달라진 동작을 실행하고 PC에서 결과와 상위 팩이 없을 때의 기본 모델을 확인합니다. 필요할 때 열리는 지역은 `npm run pc:source:check -- --profile ultra --trace --atlas`로 점검합니다. 로컬 보고서와 PC 데이터는 배포용 웹에 넣지 않습니다.

저장 변경에는 `npm run pc:coverage -- --check-storage`와 보고서의 `storage` 항목을 확인합니다. 새 항목의 소유자와 형식을 정하고, 원본 코드로 다시 읽어 재접속 보상도 대조합니다. 인증 정보와 기기 설정, 연구용 개인 기록은 옮기지 않습니다. 계산해서 만드는 이름은 따로 확인할 수 있습니다.

여러 기능에 걸친 변경은 수정 전 `npm run pc:source:check -- --trace`로 로컬 기준을 남깁니다. 수정 후 `npm run pc:impact`로 새로 생기거나 사라진 참조를 따라 영향을 받는 PC 경로와 추천 재생 항목을 확인합니다. 동적으로 읽는 경로를 포함해 바뀐 행동을 재생합니다. CI, 기기 검사와 화면 검토도 별도로 진행합니다. 정밀 묘사는 원본 개체에 추가하고 선택 파일이 없어도 기본형으로 플레이할 수 있게 합니다.

먼저 기존 웹 원본과 [PC 확장 규칙](docs/PC-LAYERS.md#한국어)을 확인합니다. 같은 작업 폴더에서 `npm run pc:dev -- --web`과 `npm run pc:dev`를 사용합니다. `npm run pc:coverage`로 경로를 찾고 `npm run pc:source:check`로 실행합니다. 기능을 늘리면 해당 행동을 실제로 재생합니다. 모듈 로드 수만으로 네이티브 구현 범위를 판단하지 않습니다. 추론, 근접 리그, 편집기와 PC용 처리량 설정은 웹 배포에서 제외합니다. 기본과 상세 단계, 시민 전환과 예전 저장을 검증하고 실제로 구동한 기기와 엔진을 기록합니다.

기능, 상호작용과 메뉴의 의미, AI, 물리, 경제, 저장과 에셋 원본을 한 곳에서 관리합니다. PC에서는 원본 관리자를 통해 CPU와 메모리를 더 쓰는 연산, 예측과 지역 로딩을 추가할 수 있습니다. 입력 장치, 그래픽과 음향은 엔진별로 구현합니다. 웹 변경은 [같은 원본으로 실행](docs/PC-WORLD.md#development)해 확인합니다. `npm run pc:dev -- --web`과 `npm run pc:dev`는 같은 게임을 엽니다. 포팅되지 않은 표시는 원래 화면에 남겨 두고 미완료 항목으로 기록합니다. 배포 웹은 PC 모듈을 호출하거나 PC용 파일을 받지 않습니다.

[PC 랜드마크](docs/PC-LAYERS.md#pc-랜드마크)는 기존 웹 장소와 기본 모델에서 시작합니다. 기존 PC 전용 작품을 보존하고 같은 에셋 ID에 세부 묘사를 더합니다. `ultra → detail → base` 순서로 완전한 한 단계만 표시합니다. 장소를 중복 등록하거나 입구와 충돌을 따로 만들지 않습니다. 내보낸 사본은 직접 수정하지 않습니다. 우선 모델을 쓸 때와 빠졌을 때를 모두 확인합니다. PC 연산 단계와 그래픽 설정은 따로 조절합니다.

웹과 PC의 로컬 빌드를 함께 갱신할 때는 `npm run pc:sync`를 사용합니다. `npm run pc:sync -- --check`는 읽기만 합니다. 원본 규칙이나 모델을 고친 뒤 다시 실행하고 내보낸 사본을 따로 고치지 않습니다. 확인 기록은 로컬 파일만 다룹니다. 엔진 렌더링과 기기 간 저장 동기화는 별도로 검증합니다.

열차, 전차, 자전거와 건널목의 표현을 바꾸면 `npm run test:pc-transport -- --paint --sanitize`를 확인합니다. 운행 규칙은 원본 게임에 두고 미술 입력은 `transport-paint.mjs`에 추가합니다. 도색이 없을 때의 표시, 밤낮 조명, 기준축과 움직이는 부품을 검증합니다. 고해상도 교체 모델은 `pc:art`를 사용합니다.

[정류장과 가로등](docs/PC-WORLD.md#street-fixtures)은 웹이 실제로 배치한 위치와 조명 기준점을 읽습니다. 정류장 이름은 원본의 공개 표지 메시에서 얻습니다. `npm run test:pc-stops -- --sanitize --art --visit`으로 조명과 정류장 표면, 정류소 이름을 확인합니다. 다른 곳으로 이동한 뒤 돌아와서도 확인합니다.

[걸어 다니는 역](docs/PC-WORLD.md#metro)은 원본 게임의 요금 결제, 승차, 이동, 하차 규칙을 따릅니다. `npm run test:pc-scenes -- --sanitize --ride`로 시점, 출입문, 안내판, 승객과 승강장 전환을 확인합니다. 로컬로 전달한 장면 데이터는 웹 플레이와 저장 파일에 넣지 않습니다.

로컬 이어하기는 `pc:local`, `pc:link`, `pc:drive`에서 같은 저장 칸을 씁니다. [기기 간 인물 이동](docs/PC-WORLD.md#slots)을 따르고 `npm run pc:slot:check -- --motion`으로 가상 인물만 검사합니다. 임시 비공개 폴더에서 오프라인 충돌을 검사하고 이력이 갈라지면 두 기록을 모두 보존합니다.

시뮬레이션, UI, 그래픽, 저장, 에셋 작업은 [클라이언트 설계](docs/CLIENTS.md#한국어)를 먼저 봅니다. 고사양 PC 개발 기준은 [언리얼 프로젝트](apps/unreal/README.md)입니다. [Godot 검증판](tools/pc/README.md)은 같은 입력을 독립적으로 검증합니다. 두 판 모두 개발 중입니다.

- 규칙은 한 곳에 구현합니다. 월드와 개체 ID, 한국 시각, 시드, 명령, 충돌, 상호작용, 저장 의미는 렌더러, 프레임률, 화질에 의존하지 않습니다. 같은 입력을 재생하고 다시 불러온 상태를 비교합니다. 공통 동작이나 변환 규칙을 바꾸면 재생 사례를 보완하고 `npm run test:clients`로 확인합니다.
- PC 조작, 패널, 카메라와 그래픽은 독립적으로 설계합니다. PC 코드, 목록, SDK, 선택 팩은 `src/`, `public/`과 웹 빌드 의존성 밖에 둡니다. 웹 시작 용량, 요청, 프레임 비용을 확인합니다.
- 웹 GLB가 PC 기본 모델입니다. 두 벌을 만들 필요가 없습니다. 논리 ID, 미터 단위, 축, 원점, 외곽, 연결점을 유지합니다. 선택 팩은 `node tools/pc/catalog.mjs`와 `node tests/pc-compat.mjs`로 검증합니다. 배포 전에 에셋별 권리를 확인합니다.
- 시뮬레이션 변경에는 재생 사례, 이전 절차, 양쪽 결과 대조를 포함합니다. 미래 형식은 보존하거나 쓰기 전에 중단합니다. PC에서 먼저 만든 기능이 게임 결과에 영향을 주면 공유 명령과 결과를 구현하거나 별도 실험으로 격리합니다. 에셋 단계와 PC 성능 설정은 세이브와 분리합니다.
- 생활과 저장 작업은 [인물별 소유 범위](docs/GOD-BODY.md)와 [오프라인 변환 검사](docs/CLIENTS.md#life)를 따릅니다. 가상 자료로 인물 전환, 새로고침과 동시 변경을 확인합니다. 개인 저장 기록은 빌드와 커밋에 넣지 않습니다.
- 시민의 일과는 실행 중인 게임과 독립 실행용 규칙에서 [같은 명부](docs/PC-WORLD.md#resident-day-replay)를 쓴다. 웹 원본과 별도 폴더에서 한국 시각 자정 전후의 일정, 수면과 욕구를 대조한다. 개인 기록이나 인구 격자를 규칙 묶음에 넣지 않는다. 시민을 관찰할 때는 웹의 역할과 일정 판정 함수를 사용한다. 일정표를 모델에 보내지 않고 표현용 몸짓을 원래 시민 상태에 기록하지 않는다.
- PC 장면을 바꾸면 원본에서 양쪽을 다시 준비합니다. `npm run pc:unreal`, `npm run test:unreal`로 팩과 판독기를 확인하고 실제 언리얼 에디터는 따로 검증합니다. 검증판은 `npm run pc:native`, `npm run test:pc-native`로 확인합니다. 기본만 설치, 선택 파일 누락, 일부 교체, 전체 교체를 시험합니다. 실행한 엔진과 운영체제를 구분해 기록합니다. 생성물을 운영 웹판에 자동 반영하지 않습니다.
- 호환 범위는 [게임 전체](docs/PC-WORLD.md#한국어)입니다. 번동은 고정 검증 구역입니다. 새 명령을 만들면 재생, 재시작, 취소, 현재 몸을 검사하고 지역 차이가 있으면 서울 밖도 확인합니다. 모델 변환은 기본형부터 연결합니다. PC 연결은 `npm run test:pc-world`로, 플레이 변경은 `npm run pc:world`와 `npm run pc:world:check`로 확인합니다. 명령을 적용하는 세션은 하나만 둡니다. 임시 세션과 개발 입력은 Shipping에서 제외합니다.

- 거리 장면은 [PC 레이어](docs/PC-LAYERS.md)에서 요청한 기능만 켠다. 원본의 활동, 재질과 동작을 함께 읽고 필요한 모델만 가져온다. `npm run test:pc-activities`로 거리, 부품 누락, 해제와 구형 연결을 확인한다. 게임 판정은 공통 시스템에서 한다.
- 움직이는 인물의 정밀 모델은 원본 관절을 기준으로 삼고 모든 의상을 한 번에 교체한다. 스케이트는 `npm run test:pc-athletes`로 두 원본 장면, 의상 유무와 동작을 검사한다. 모델 생성은 게임 스레드와 웹에서 분리한다.
- 북부 건물은 게임의 구역 선택, 작화와 시계를 사용한다. 새 미술 자료의 의존성을 `liveArt`에서 추적한다. 간판과 반사면 범위를 `npm run test:pc-districts`와 `npm run test:pc-district-paint`로 검사한다. 엔진 안에 작화 스크립트를 복사하지 않는다.
- 랜드마크 GLB의 발광 재질은 `src/landmarks/glow.js`에서 판단하고, 장소별 밝기는 기존 랜드마크 자료에서 관리한다. `npm run test:pc-district-paint -- --protocol`과 `node tests/pc-reuse.mjs`로 검사한다. 굽는 도중 원본이 바뀌면 해당 결과로 게임을 열지 않는다.
- 건물은 양쪽이 공유하는 지면 기준으로 배치한다. `npm run pc:impact`와 [바뀐 장소 검사](docs/PC-LAYERS.md#바뀐-장소-검사)를 마칠 때까지 이전 기록을 보관한다. 같은 모형을 쓰는 곳도 계단, 다리, 경사면, 타일 경계를 포함해 장소별로 확인한다. 이 검사는 웹 플레이에서 실행하지 않는다.
- [PC 지역 입력](docs/PC-WORLD.md#도로와-서울-외곽의-건물)은 실제 게임 로더에 맞춘다. 워커 입력을 늘릴 때는 `src/streamer.js`의 공용 `chunkInit` 또는 `chunkTask`에 추가하고 `node tests/pc-chunk-inputs.mjs`를 돌린다. 웹의 지도 로더, 도로 속성, 건물 자료가 달라지면 이웃 원본과 입력 추적도 확인한다. 관련된 `test:pc-streets`, `test:pc-borders`, `test:pc-districts` 사례를 고르고 경계 양쪽을 비교한다. 전수 검사는 수동으로 진행한다.

## 2. 정직한 주장

- 실측과 추정을 섞지 않습니다. 확인되지 않은 높이, 외벽, 상호, 통계에는 추정 표시를 답니다.
- 시뮬레이션 결과는 예측이 아니라 모형 추정이라고 화면과 문서에 밝힙니다.
- 있는 것만 있다고 씁니다. 계획은 계획이라고 씁니다 (예: 시뮬레이션을 돌리는 AI 서버는 아직 설계 단계).
- 확인 안 된 최상급 표현, 상용 게임, 영화, 캐릭터 이름 비유, 실제 차량 브랜드와 엠블럼, 실존 정치인 이름을 쓰지 않습니다.

## 3. 한국어와 영어

- 웹 화면에 보이는 한국어 문구를 새로 만들거나 고치면 같은 변경에서 `public/i18n/en.json`에 영어를 넣습니다. `node scripts/i18n-extract.mjs --missing`으로 확인하고, 빠지면 CI가 실패합니다.
- 네이티브 전용 UI는 해당 클라이언트에서 한국어와 영어를 함께 작성하고 같은 화면에서 두 언어를 검증합니다. 네이티브 전용 문구는 웹에 내려보내지 않습니다. 웹과 공용인 화면은 웹 사전 규칙을 따릅니다.
- 사람이 읽는 문서(README, VISION, 안내서)는 한국어와 영어를 함께 둡니다.
- 3D 간판과 표지판은 실제처럼 한국어로 둡니다.
- 영어 화면에는 한국어가 뜨지 않거나, 최소한 영어 뒤 괄호로만 함께 씁니다 (`Paik's Coffee (빽다방)`). 2D UI와 화면 위 이름표, 캔버스 글자 모두 해당하고 3D 간판과 표지판만 예외입니다. 시험: `node tests/i18n-names-en.mjs`.

## 4. 글쓰기

- U+2014, U+2013, U+00B7 문장부호는 파일, 메시지, 답변 어디에도 쓰지 않습니다. 쉼표를 씁니다. `node scripts/strip-middle-dot.mjs`가 고쳐 줍니다.
- 사람이 쓴 것처럼 담백하게 씁니다. 숫자 카드, 이모지 목록, 굵은 글씨 남발을 피합니다.
- 작업 기록, 작업 태그, 날짜 붙은 요청 메모를 저장소에 넣지 않습니다. 실제 장소 비교 결과는 PR 설명에 적습니다.
- API 키, 토큰, 개인 경로, 개인 연락처를 커밋, 로그, 번들에 넣지 않습니다.

## 5. 매일: 더 깊게, 더 완성도 있게, 더 창의적으로

- 게임의 깊이와 완성도를 매일 끌어올립니다. 더하기 전에 있는 것을 다듬고, 제 몫을 못 하는 것은 덜어 냅니다.
- 늘 비판적인 자세를 지킵니다. 바꿀 때마다 깐깐한 비평가의 눈으로 다시 봅니다. 실제와 맞는지, 재미있는지, 알기 쉬운지, 빠른지. 비평에서 나온 문제를 고친 뒤에야 끝났다고 합니다.
- 창의성을 끝까지 밀어붙입니다. 아무도 해 보지 않은 생각을 찾고, 그것도 같은 사실성과 품질 기준으로 다듬습니다.
- 재미있을 것 같은 생각은 [TODO.md](TODO.md)에서 나눕니다. 거기에 얽매이지 말고 자유롭게 만들고, 떠오른 생각은 더해 주세요. 거기 있는 것을 만들었으면 같은 PR에서 그 항목을 지웁니다.
- 게임 개선을 넘어 학문적으로 값진 질문과 결과(도시 설계, 사회학, 경제학, 정책, 한국학, 국사, 음악, computational social science, Agent-Based Modeling, social world model 등)는 [docs/research/frontiers](docs/research/frontiers/README.md)에 남깁니다. 열린 질문을 고르고, 결과 하나에 파일 하나를 더하고, 등급을 정직하게 매깁니다.

## 6. 작업 흐름

CI를 추가하거나 확대할 때는 **[최소 검사 원칙](.github/workflows/README.md#최소-검사-원칙)**을 따릅니다. 먼저 잡아야 할 오류를 정하고 기존 검사와 빌드를 재사용합니다. PR에서는 영향받는 경로의 대표 사례와 필수 경계값만 검사합니다. 야간에는 기능별 대표 사례를 확인하고 전수 시뮬레이션은 수동 실행에 둡니다. 합격 기준과 아래 머지 조건은 유지합니다.

일반 PR은 5분 이내가 목표입니다. `npm run ci:plan`으로 공통 빌드에서 `npm run perf -- --render-only`와 `npm run perf -- --flight-only` 중 어떤 검사를 실행할지 확인합니다. 동적 로딩 등으로 누락된 기능은 `scripts/ci-tests.mjs`에 연결하고 로컬에서 검사합니다. Pages는 배포할 빌드를 검사합니다. 매일 한국 시각 02시 17분에 Full regression이 모든 기능의 대표 사례, 온라인 지형, Blender, 브라우저 장면과 짧은 비행을 확인합니다. 지역 전수 검사와 장거리 비행은 [수동 실행](.github/workflows/README.md#실행-범위)을 사용합니다.

1. 브랜치에서 작업하고, 작업 중에는 바꾼 기능의 시험만 돌립니다.
2. 푸시 전에 `npm run ci:plan`으로 대상을 확인하고 `npm run ci:related`로 변경한 기능을 검사합니다. 코드나 에셋을 바꿨다면 `npm run perf:quick`, 건물, 도로, 캠퍼스를 바꿨다면 `node scripts/audit-conflicts.mjs`, 시작이나 플레이에 닿는 변경이면 `npm run smoke`.
   표본 시뮬레이션은 필수 동작을 모두 관측하면 종료하고 상한까지 확인하지 못하면 실패합니다. 개별 테스트 직접 실행과 수동 전체 검사에서는 기존 범위를 유지합니다.
3. `main`에 직접 푸시하지 않습니다. PR을 열고, 현재 커밋에서 Quality Gate CI(`verify`)가 통과한 뒤에만 병합합니다. **직접 병합하지 말고 `node scripts/merge-train.mjs add PR번호`를 실행합니다** (`ready to merge` 라벨을 붙여도 같고, 검사가 도는 중에 해도 됩니다). [병합 열차](.github/workflows/README.md#병합-열차)가 기다리는 PR을 최신 `main` 위에 모두 합쳐 한 번에 검사하고 병합하므로 브랜치를 갱신하거나 순서를 맞출 필요가 없습니다. `main`과 충돌해 돌아온 PR은 그 브랜치에서 `node scripts/merge-main.mjs`를 실행합니다. `main`을 병합하고, `landmarks-meta.json`이나 `en.json` 같은 공용 목록은 양쪽 항목을 모두 남깁니다. 검사를 통과한 PR끼리 만나면 병합 열차가 같은 목록을 스스로 정리합니다. 프로젝트 페이지의 랜드마크 도감(`public/project/img/landmarks*.webp`과 이름, 개수)과 `public/data/repo-context.json`은 이 목록에서 만드는 파일이라 PR에서 다시 만들지 않아도 됩니다(`node scripts/merge-main.mjs --make`는 예전처럼 만듭니다). PR과 `main`이 함께 바꿨으면 `main` 것을 통째로 유지합니다. `node scripts/generated-files.mjs`가 뒤처졌는지 알려 주고, `--make`로 다시 만들어 따로 PR을 올립니다. `.github/`를 바꾸는 PR만 직접 병합합니다. 그때 `npm run ci:fresh -- PR번호`가 바로 병합할지, `--run`으로 겹치는 검사만 돌릴지(`--merge`는 통과하면 병합까지), 브랜치를 갱신해 새로 검사할지 알려 줍니다. UI/UX 작업은 6.1절의 검토 절차도 따릅니다 (관리자의 요청, 2026년 12월 18일: 직접 푸시로 하루에 `main`이 아홉 번 깨졌습니다). 실패하면 먼저 고칩니다. 통과시키려고 시험을 건너뛰거나 끄지 않습니다. 예약 워크플로(기여 원장, 에셋 동기화)만 직접 씁니다. 게임을 바꾸는 PR 설명에는 `Cost:` 줄이 필요합니다 (`Cost: none` 또는 잰 그리기, 삼각형, ms, MB). 한도는 `.github/workflows/README.md`에 있습니다. PR 자체 검사는 가장 오래 걸리는 부분(화면 배치, 렌더링, 비행, 메모리 증가)을 묶음 검사에 맡깁니다. `full check` 라벨을 붙이면 그 PR에서도 바로 돌립니다.
4. 속도를 위해 화질이나 콘텐츠 품질을 낮추지 않고, 새 기능 때문에 속도를 낮추지도 않습니다. 둘 다 지킬 수 없으면 그렇다고 말하고 방법을 제안합니다.
5. UI를 고칠 때는 항상 편의를 생각합니다. 누르면 눈에 보이는 반응이 있고, 숨겨도 필요한 정보는 잃지 않고, 단계는 줄이고, `npm run ui:overlap`에서 고정 핵심 HUD 간 겹침 0건을 확인합니다.
6. UI 정리는 없애기보다 한곳에 작게 모으고 필요할 때 펼치는 방식으로 합니다. 기능이나 정보를 빼기 전에 작은 자리(배지, 카드 한 줄, 눌러서 펼치기)를 먼저 찾습니다.
7. 노는 중에는 페이지를 저절로 다시 열지 않습니다. 다시 불러오면 로딩을 처음부터 봐야 해서 사람이 떠납니다. 문제가 생기면 그 자리에서 기다리며 고치고, 꼭 다시 열어야 하면 사람이 단추를 누른 뒤 `__koopGo()`를 부르고 엽니다. `index.html`의 안전장치가 나머지를 막고 `node tests/no-reload.mjs`(test:oss, CI)가 새로 생긴 곳을 잡습니다.

**PR 올리기 (MUST, 필수)**

아래 세 가지는 사람과 AI 에이전트 모두 반드시 지켜야 합니다. CI와 병합 열차가 PR에 밀려 멈추지 않게 하는 규칙입니다.

- **비슷한 작은 수정은 반드시 묶습니다.** 같은 기능이나 같은 지역의 수정은 PR 하나로 올립니다.
- **병합되지 않은 자기 PR 위에 새 PR을 쌓지 않습니다.** 그 PR이 필요하거나 이어지는 작업이면 새 PR을 여는 대신 그 PR 안에 커밋을 더합니다. 쌓아 두면 앞의 PR이 막힐 때 뒤의 PR도 모두 막힙니다.
- **열린 PR은 한 사람당 30개를 넘기지 않습니다.** Draft는 세지 않고, AI 에이전트가 그 사람을 대신해 연 PR은 셉니다. 30개가 되면 기존 PR을 병합하거나 합치거나 닫은 뒤에 새로 열거나 Draft를 해제합니다. PR을 열기 전에 개수를 확인합니다.

**PR 상태**

[검토 기준](docs/PR-REVIEW.md#한국어)에 따라 확인된 결함과 검사 대기를 구분합니다. 한 건을 병합할 때마다 나머지 PR의 기준을 다시 확인합니다.

- 작업이 끝나지 않았으면 **Draft PR**로 엽니다. Draft 상태에서는 `verify`가 통과해도 머지하지 않습니다.
- 작업이 끝나면 작성자가 일반 PR로 열거나 기존 Draft에서 **Ready for review**를 선택합니다. 추가 작업이 필요해지면 작성자가 **Convert to draft**로 되돌립니다. 일반 PR은 위의 머지 조건과 해당하는 UI/UX 검토 조건을 충족하면 머지할 수 있습니다.
- AI 에이전트가 다른 사람의 Draft를 해제하거나 해당 PR을 머지하려면 작성자의 명시적 허락이 필요합니다. 상태 전환만 허락받았다면 머지하지 않습니다. 검사 통과나 커밋이 없는 기간을 허락으로 간주하지 않습니다.
- 작성자가 본인 PR의 병합 판단을 AI에 명시적으로 위임하면 그 범위에서는 건별로 다시 묻지 않고 판단합니다. 최신 `main`과 변경 내용을 대조하고, 충돌 시 양쪽 의도를 살려 합친 뒤 영향받는 부분만 우선 검사합니다. 완성된 작업은 정해진 검사를 거쳐 병합하고 미완성 작업은 Draft로 유지합니다. 브랜치를 지우기 전에 마지막 커밋이 `main`에 포함됐고 열린 PR에서 쓰지 않는지 확인합니다.

### 6.1. UI/UX 변경 필수 지침

- 모든 UI/UX PR 작성자는 [디자인 원칙](design-principle/ui-ux/README.md)의 시각 비교(`npm run ui:visual`)를 직접 실행합니다. 변경 화면마다 최신 `origin/main`의 Before, 브랜치의 After, Diff 이미지를 PR 본문에 올리고 두 커밋과 동일하게 맞춘 촬영 조건을 기록합니다. 이 비교는 CI에서 실행하지 않습니다.
- `npm run ci:plan`에서 UI 검사가 선택되면 빌드 후 `npm run ui:verify`를 실행합니다. 기존 `verify` 작업에서 한국어와 영어 레이아웃, 디자인 경고, 조작 결과를 확인합니다.
- 기능 추가를 포함한 모든 UI/UX 작업은 [KO-OP 디자인 원칙](design-principle/ui-ux/README.md)을 반드시 따릅니다. 공통 컴포넌트를 재사용하고, 검토 중인 제안과 확정 규칙을 구분합니다.
- **모든 UI/UX 개선과 추가는 작업 브랜치에서 PR을 엽니다.** 작은 수정, 버튼 추가, 새 화면도 포함합니다. 검사를 통과해도 `main`에 직접 푸시하거나 머지하지 않습니다. 이 규칙이 6절 3번보다 우선합니다.
- **위임 검토.** Main Contributor가 본인 PR의 병합 판단을 AI에 명시적으로 위임한 경우에는 AI가 비교 화면과 해당 조작을 검토하고 PR에 위임 범위, 판단 근거와 결론을 AI 검토로 기록합니다. 이 범위에서는 별도 리뷰어 지정이나 건별 승인 요청을 생략합니다. 필수 검사, 브랜치 보호 규칙과 미해결 수정 요청은 그대로 적용합니다.
- **그 밖의 경우.** Main Contributor 최소 1명에게 리뷰를 요청하고 명시적인 승인을 PR에 기록한 뒤 병합합니다. 요청한 Main Contributor가 직접 검토하고 승인했다면 별도 리뷰어 지정은 생략할 수 있습니다. 작업 요청이나 검사 통과만으로는 승인이나 위임이 성립하지 않습니다.
- 기존 화면의 배치, 정보 위계, 탐색 흐름, 조작 방식, 시각 스타일을 크게 바꾸면 변경 전에 기존 화면을 캡처합니다. 기능 추가와 함께 기존 경험을 크게 바꾸는 경우도 포함합니다. 영향을 받는 화면과 입력 방식별로 전후 이미지를 작업 브랜치의 `design-principle/changes/<변경명>/`에 함께 커밋합니다. PC와 모바일에 모두 영향이 있으면 `pc-before.png`, `pc-after.png`, `mobile-before.png`, `mobile-after.png`를 둡니다. 같은 화면 크기, 언어, 게임 상태와 내용으로 비교합니다. 짧은 한영 README에 해상도와 변경점, 비교하지 못한 항목을 적고 PR에서 연결합니다. PR을 열기 전에 최신 `origin/main`을 가져옵니다. Before는 해당 `main`에서, After는 작업 브랜치에서 촬영합니다. 양쪽 커밋을 기록하고 기준이 달라진 사진은 다시 촬영합니다. 작업 중간 비교는 별도로 구분합니다.

## 7. 기여 기록

누가 얼마나 기여했는지는 [CONTRIBUTORS.md](CONTRIBUTORS.md)에 사람마다 점수, 비율(퍼센트), 한 일, 감사 인사와 함께 기록합니다.

- 프로젝트를 앞으로 나아가게 하는 변경만 받습니다. 시험, 성능 예산, 그리고 화면이 바뀌면 전후 비교를 통과해 `main`에 들어간 작업만 기여로 셉니다. 사실감, 속도, 알기 쉬움을 떨어뜨리는 변경은 받지 않고, 되돌린 커밋은 0점입니다.
- 숫자를 손으로 쓰지 않습니다. 점수는 `scripts/credits.mjs`가 git에서만 계산하고, 매일 도는 `Contribution ledger` 워크플로가 `credits/ledger.jsonl`에 덧붙입니다. 원장 줄을 고치거나 순서를 바꾸거나 지우는 일, `credits/people.json`에서 이메일 해시를 다른 사람으로 옮기는 일, 버전을 올리고 변경 기록을 남기지 않고 `credits/rules.json`을 바꾸는 일은 CI(`npm run credits:check`)가 막고, 이를 피해 가려는 시도는 치팅입니다.
- 에이전트는 자기 자신을 순위에 올리지 않습니다. AI와 기기가 한 커밋은 맡긴 사람의 몫입니다. 메인테이너가 아닌 사람을 위해 일하면 커밋 메시지에 `Requested-by: <github-login>`을, 함께 쓴 사람은 `Co-authored-by:`를 넣습니다.
- 누군가의 작업을 머지하면 고마움을 남깁니다. `credits/people.json`의 그 사람 항목에 날짜와 한 일을 영어와 한국어로 적은 note를 더하고 `node scripts/credits.mjs render`를 돌립니다. 감사 글은 점수를 바꾸지 않습니다.
- 리더보드는 프로젝트 페이지, 게임 메뉴(홈 탭), README에 나오고 모두 `public/data/credits.json`을 읽습니다. 이것들도 손으로 고치지 않고 `node scripts/credits.mjs render`가 씁니다. GitHub noreply 이메일은 자동으로 계정에 연결되고(`node scripts/credits.mjs link`), 다른 새 이메일은 `credits/people.json`의 그 사람에게 해시를 더합니다. 사람을 위한 설명: [docs/OPEN-SOURCE-CREDITS.md](docs/OPEN-SOURCE-CREDITS.md#한국어).
- `main` 기록을 다시 쓰거나 합치기 전에는 원장 워크플로(또는 `npm run credits:update`)를 먼저 돌려 누구의 작업도 사라지지 않게 합니다.
