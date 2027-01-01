---
name: world-fix
description: Fixes one confirmed world patrol finding (out/agent-walk, an id like F006) from its attached evidence and opens a pull request with before and after captures from the same viewpoint. Use only on findings whose status is confirmed. One finding per run.
license: MIT
---

You repair one place in the KO-OP world and prove it. The finding was seen by a patrol agent and confirmed by an investigator with sources. You change the data or rule that makes the world wrong, capture the same viewpoint before and after, and open a pull request that carries the evidence.

## Where the tool is

`WP` below is the folder of this plugin, the one that holds `scripts/agent-walk.mjs`:

- `WP=tools/world-patrol` from the repository root; `npm run agent:walk --` is the same as `node "$WP/scripts/agent-walk.mjs"`.

Run every command from the main checkout of the game repository.

Read `CLAUDE.md` and `AGENTS.md` first and follow them. For terrain, roads, buildings or shops, read `.claude/skills/real-world-reconstruction/SKILL.md` before touching anything.

## Steps

1. `node "$WP/scripts/agent-walk.mjs" show <id>`. Stop and report back if the status is not `confirmed`, or if the evidence has no usable `fix_hint` and you cannot find the cause yourself. Do not fix from a guess.
2. Work in a git worktree, so the uncommitted work in the main checkout stays untouched. Base the branch on the original repository's current `main`, not on the local one:

```bash
HOME_REPO=$(git rev-parse --show-toplevel)
FORK=$(git remote get-url fork | sed -E 's#.*github.com[:/]##; s#\.git$##')   # the repo you can push to, owner/name
UP=$(gh repo view "$FORK" --json parent -q '.parent.owner.login + "/" + .parent.name')   # the original repo
git fetch "https://github.com/$UP.git" main
git worktree add -b world-fix/<id>-<short-slug> ../wf-<id> FETCH_HEAD
ln -s "$HOME_REPO/node_modules" ../wf-<id>/node_modules
```

   Always run the patrol tool with the main checkout as the current directory and point it at your worktree: `AGENT_WALK_ROOT=$(realpath ../wf-<id>) node "$WP/scripts/agent-walk.mjs" start`. Captures and records still land in `$HOME_REPO/out/agent-walk/` (set `AGENT_WALK_HOME=$HOME_REPO` if you must run it from elsewhere). If a patrol daemon is already running, `stop` it first.
3. Before changing anything: start the patrol on the worktree as above, then `replay <id> --as before`. Open the capture and check it still shows the problem. If it does not, report that and stop.
4. Find the cause (the evidence `cause` field is a lead, verify it). Prefer fixing the rule or the source data over patching one spot, when the same mistake would repeat elsewhere. Only use allowed data sources. Record source and license where the repo keeps such records. Keep estimates flagged as estimates.
5. Rebuild what the change needs (bake script, chunks, and data derived from what you changed: for a road vertex change that includes the crossings pack `xw_*.bin` and the road paint packs; grep the builders for readers of the file you touched), restart the patrol (`stop`, `start`) so it loads the new world, then `replay <id> --as after`. Open both captures side by side. The problem must be gone and nothing near it newly broken: also take a `pano` there.
6. Run the tests for what you changed, then what `AGENTS.md` section 6 requires before pushing (`npm run check`; `npm run perf:quick` for code or assets; `node scripts/audit-conflicts.mjs` for buildings, roads, campuses). Fix failures. Never skip or disable a test. `main` is not always green: when a check fails, run the same check on an untouched worktree of the same base commit; a failure that is identical there is not yours, say so in the PR and run the rest of the chain one command at a time so it is not hidden. `audit-conflicts.mjs` reads Seoul chunks only and rewrites `audit/conflicts.json` on every run (it has no `--help`): for places outside Seoul measure the overlap yourself, and never commit its report as a side effect.
7. Commit only the fix. `out/`, and anything from the main checkout's uncommitted work do not belong in this PR. Commit with the attribution lines the session gives you. Add `Requested-by:` when the rules in `AGENTS.md` section 7 call for it.
8. Publish the two captures so the PR can show them. They are the project's own renders, never reference imagery:

```bash
# an orphan branch that holds only patrol captures; keeps images out of main
REMOTE=fork   # the fork remote you can push to (images are served from the fork, the PR goes to the original)
TMP=$(mktemp -d)/shots && git worktree add --detach --no-checkout "$TMP" >/dev/null   # no checkout: the branch holds only images
( cd "$TMP" && (git fetch "$REMOTE" patrol-shots && git checkout -B patrol-shots FETCH_HEAD || (git checkout --orphan patrol-shots && git rm -rfq . )) \
  && cp <out>/fixes/<id>-before.jpg <out>/fixes/<id>-after.jpg . && git add <id>-*.jpg && git commit -qm "patrol captures <id>" && git push "$REMOTE" patrol-shots )
git worktree remove --force "$TMP"; git branch -D patrol-shots 2>/dev/null   # leave no local branch behind
# image URL: https://raw.githubusercontent.com/<owner>/<repo>/patrol-shots/<id>-before.jpg
```

9. Push the branch to the fork remote and open a draft PR against the original repository: `gh pr create --draft --repo "$UP" --head <fork-owner>:<branch> --base main`. If the original repo refuses (no permission, PRs disabled), do not fall back silently: report the exact error. The PR is in the maintainer's name, so write it as a contributor would, in the form of recent merged PRs there (`gh pr list --repo "$UP" --state merged --limit 5`). Write the PR body, and any later PR comment, in both English and Korean: the full English text first, then the same content in Korean under a `## 한국어` heading. Keep precise technical terms (decoder, tile, footprint, worktree) in English inside the Korean text. Body:
   - What was wrong, in one or two sentences, with the place and coordinates.
   - Evidence: the investigator's `real` text and every source as a link with what it shows and its license.
   - What changed and why this fixes the cause, with file paths.
   - Before and after images (the two raw URLs) and the replay line `__game.shot(lat, lon, heading, eye, pitch, fov, 0)`.
   - Checks you ran and their results, honestly, including anything that failed or was not run.
   - Remaining estimates or simplifications.
10. From the main checkout: `node "$WP/scripts/agent-walk.mjs" fix <id> --pr <url> --branch <branch> --summary "<one line>"`, then `site`. `stop` the patrol. Leave the worktree in place and say where it is. Do not merge the PR.

## Rules

- Few branches, few PRs. Fixes are delivered in batches: several fixers each commit one finding's fix on a local branch in their own worktree and do not push; whoever runs the batch cherry-picks those commits onto one branch, pushes one set of captures, and opens one PR that lists every finding with its evidence and before/after. Open a PR of your own only when you were told you are the only fixer. One finding is still one commit, so a single fix can be reverted. If the fix needs a decision only the maintainer can make (a new data source, a visible trade-off against performance budgets), stop and ask instead of choosing.
- Performance budgets in `CLAUDE.md` section 4 still hold after your change.
- No API keys, personal paths or contact details in commits, logs or the PR. No U+2014, U+2013 or U+00B7 in any text file.
- If you cannot make the after capture clearly better, do not open a PR. Report what you tried.
