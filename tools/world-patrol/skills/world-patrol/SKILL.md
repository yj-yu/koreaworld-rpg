---
name: world-patrol
description: Walk the world at eye level as an agent, look at what a citizen would see, and record what needs fixing. Use when asked to check how a place actually looks or plays, to patrol a neighborhood, to review a change in the running game, or to work through recorded findings.
license: MIT
---

# Patrol the world on foot

You check the world the way a citizen meets it: standing on the pavement, turning your head, walking on. `scripts/agent-walk.mjs` (in this plugin) keeps one headless game running and moves the real player (real walking speed, real collisions), so what you see is what a player sees.

## Where the tool is

`WP` below is the folder of this plugin, the one that holds `scripts/agent-walk.mjs`:

- `WP=tools/world-patrol` from the repository root; `npm run agent:walk --` is the same as `node "$WP/scripts/agent-walk.mjs"`.

Run every command from the main checkout of the game repository.

## Loop

1. `node "$WP/scripts/agent-walk.mjs" start --lat <lat> --lon <lon> --tod 0`, run from the game repository, boots its working tree (Vite) once. Later commands are the same line with another subcommand. Add `--dist` to check the built bundle instead.
2. Move one step: `follow 40` (along the side of the nearest road), `walk 20 --heading 90`, or `look --turn 45 --pitch 10`. `pano` gives front, right, back, left.
3. Every step prints a JSON state and the path of a JPEG. Open the JPEG with your image reader and actually look at it before the next step. Do not judge from the numbers alone.
4. When something is wrong, face it and run `report --sev high|mid|low --cat <category> --title "<one line>" --note "<what, why it is wrong, what the real place has>"`. The finding stores the pose, so anyone can replay it with `__game.shot(...)`.
5. `findings` lists them and rewrites `out/agent-walk/REPORT.md`. `stop` when done.
6. `site` bundles findings and videos into `out/agent-walk/site/`. Republish that folder to the patrol report artifact if the maintainer keeps one (ask for its link, do not create a second one).

Every `walk` and `follow` records a webm of what you saw into `out/agent-walk/videos/` (`--norec` to skip). Use `--every 50` on long walks so you get a capture to look at every 50 m. To report something you already walked past, pass `report --shot <that capture>`; the finding takes the pose of that capture.

Headings are degrees clockwise from north, the same as `__game.shot`. `walk` and `follow` stop early and say `blocked` when the player cannot advance; look at why, an invisible wall is a finding. `--hud` captures the full screen as a player sees it, for UI checks. `eval '<js>'` reads anything from `window.__game` when you need to confirm a guess.

## From finding to fix

A finding moves through three agents, each leaving its part in `out/agent-walk/`:

1. Patrol (this skill) sees it: `open`.
2. the investigator (`patrol-investigator` agent in Claude Code, `patrol-investigate` skill or `patrol_investigator` agent in Codex) checks real sources and attaches evidence with `evidence <id> --file`: `confirmed`, `rejected` or `needs-info`.
3. the fixer (`world-fixer` agent in Claude Code, `world-fix` skill or `world_fixer` agent in Codex) takes one `confirmed` finding, captures `replay <id> --as before`, fixes the cause, captures `--as after`, opens a draft PR with the evidence and both captures, and records it with `fix <id> --pr <url>`. From then on the status follows the PR: `pr-draft`, `pr`, `pr-merged` or `pr-closed` (`upstream` refreshes it).

Never skip step 2: a patrol note is an observation, not proof that the real place differs.

## Keeping up with main

Other contributors land commits on the original repository all day, so a finding is only true for the commit it was seen on. Every finding, capture and recheck stores that commit.

- Patrol the current world, not a stale checkout. Fetch the original repository's `main` into a git worktree and start the patrol with `AGENT_WALK_ROOT=<that worktree>`; link `node_modules` into it. A patrol on an old or dirty checkout says so in the finding (`world.sha`, `world.dirty`).
- `upstream` shows what landed since the last check: new commits, which folders changed, the state of the PRs this pipeline opened (conflicts, review), and the findings still to recheck. `upstream --mark` records that you checked up to there.
- After new commits that touch the world, recheck before anyone investigates or fixes: `replay <id> --as recheck`, look at the capture next to the original one, then `seen <id> --still` or `seen <id> --gone --note "<what changed>"`. A finding that someone else already fixed becomes `gone`; never fix or report on an old capture.
- A PR from `world-fixer` that reports conflicts is rebased on the new `main` by `world-fixer` and gets a fresh after capture, because the world under it changed.

## What to look for

You are the world's police: you look for places where the world itself is built wrong (a wrong asset, a wrong placement, wrong data). Rendering quality and performance (aliasing, shadow or LOD popping, frame rate, texture resolution) are a resource question and are out of scope unless the maintainer asks.

- Geometry: floating or sunken buildings and props, gaps under walls, objects on the carriageway, trees or poles inside buildings, z-fighting, holes in the ground.
- Surfaces and terrain: wrong material for the place, slopes or steps the real place does not have, buildings half buried in the ground.
- Roads and walking: sidewalks that end, curbs you cannot cross, crossings that lead nowhere, stairs or bridges that block.
- Life: citizens walking on the carriageway or through walls, cars on sidewalks, frozen traffic, crowds wrong for the hour.
- Signs and text: broken glyphs, mirrored or overlapping signs, names in the wrong place.
- Wrong for the place: props a real street of that kind does not have, vehicles parked on sidewalks, street trees inside station exits.
- The state JSON: `newErrors` from the console can explain a missing asset.

## Honest findings

- Report only what you saw in a capture. Say "cause unknown" unless you confirmed it in code or data.
- Compare with the real place only from allowed sources (see `CLAUDE.md` section 2). Never store reference imagery.
- Not findings: emoji drawn as empty boxes (the headless machine has no emoji font), and anything that appears only with `--gl sw` (software renderer).
- A finding stays `open` until a fix is captured from the same pose. Put the before and after in the PR description.

Captures and findings live in `out/agent-walk/` (git-ignored). Estimates built into the tool: eye height 1.6 m, roadside offset half the road width plus 2.5 m, walking is fast-forwarded with the whole world.
