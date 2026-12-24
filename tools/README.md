# KO-OP tools

The tools we use to build KO-OP, published so others can reuse them for their own city, game or study. Code is MIT (see [LICENSE](../LICENSE)); data each tool reads keeps its own license (OSM and Overture ODbL, Korean public data KOGL Type 1). None of these run inside the game, so they add nothing to what players download.

Most tools are Node 22 scripts with no setup beyond `npm install`. Comments in older scripts are in Korean; usage lines are at the top of each file.

## Contributing assets

| Tool | What it does | Run |
|---|---|---|
| [Upload page](../public/contribute/index.html) | Drop GLB, glTF, OBJ or FBX in the browser; fixes units, axes and origin, merges parts by material, previews day and night, checks the budget and license, and packs a zip for a GitHub issue. Works offline after load, nothing leaves the browser until you attach the zip. | https://yj-yu.github.io/koreaworld-rpg/contribute/ or `npm run dev` then `/contribute/index.html` |
| [`public/contribute/asset-checks.mjs`](../public/contribute/asset-checks.mjs) | Dependency free GLB inspector (triangles, draw calls, bounds with node transforms, texture sizes from PNG/JPEG/WebP headers), budget and license checks, tiny zip writer and reader. Runs in browsers and Node. | `import { inspectGlb, checkGlbStats } from './asset-checks.mjs'` |
| [`scripts/validate-assets.mjs`](../scripts/validate-assets.mjs) | CLI for the above: checks `contributions/assets/*.json`, one draft file, or files changed since a git ref; `--survey` prints stats for every GLB. | `npm run assets:check`, `-- --file x.glb --kind prop`, `-- --survey` |
| [`scripts/asset-intake.mjs`](../scripts/asset-intake.mjs) + [workflow](../.github/workflows/asset-intake.yml) | Takes the zip attached to an issue, validates it without executing anything, comments the result and puts passing files on a review branch. A pattern for accepting files from people who do not use git, with no secrets in the browser. | runs on issues labeled `asset`; locally `node scripts/asset-intake.mjs --zip pkg.zip --report r.md` |
| [`scripts/contrib.mjs`](../scripts/contrib.mjs) | One JSON file per place or building color; scaffolds from a Kakao, Naver or Google map link, compiles the registry, checks coordinates and personal data. | `npm run contrib:new`, `contrib:build`, `contrib:check` |
| [`scripts/palaces/share-textures.mjs`](../scripts/palaces/share-textures.mjs) | Pulls identical embedded images out of many GLBs into one shared file referenced by uri, so the browser decodes and uploads it once. | `node scripts/palaces/share-textures.mjs [--check]` |

## Building the world from open data

| Tool | What it does | Run |
|---|---|---|
| [`scripts/build-chunks.mjs`](../scripts/build-chunks.mjs) | Compiles buildings, roads, terrain and land cover into 500 m binary chunks, a far skyline (HLOD) and tiled elevation. | `npm run build-chunks` |
| [`scripts/fetch-overture.mjs`](../scripts/fetch-overture.mjs) and `scripts/fetch-overture-*.py` | Read Overture Maps (buildings, places, infrastructure, railways) straight from its public S3 parquet with DuckDB, for any bounding box. | `node scripts/fetch-overture.mjs` |
| [`scripts/build-korea-buildings.mjs`](../scripts/build-korea-buildings.mjs), [`build-korea-roads.mjs`](../scripts/build-korea-roads.mjs), [`build-korea-railways.mjs`](../scripts/build-korea-railways.mjs) | Nationwide 16 km macro tiles (deflate-raw binaries or JSON) with an index, so a whole country streams without one big file. | see file headers |
| `scripts/bake-*.mjs` (for example [`bake-street-furniture.mjs`](../scripts/bake-street-furniture.mjs)) | Place props at real locations from open data (benches, bins, toilets, gas stations, sports pitches, fountains) into one bake table, with zero runtime code. | `node scripts/bake-street-furniture.mjs [--check]` |
| [`scripts/blender/`](../scripts/blender/) | Headless Blender (bpy) generators for building archetypes, landmarks and street props, with deterministic output. | `python scripts/blender/gen_arch_models.py -- --arch7` (needs `bpy`) |

## Quality and performance checks

| Tool | What it does | Run |
|---|---|---|
| [`scripts/audit-conflicts.mjs`](../scripts/audit-conflicts.mjs) | Finds buildings overlapping each other, standing on carriageways, inside campuses or landmark zones, and degenerate slivers. | `node scripts/audit-conflicts.mjs [--fix]` |
| [`scripts/audit-trees-on-roads.mjs`](../scripts/audit-trees-on-roads.mjs) | Counts procedural trees whose trunk or crown sits on a road. | `node scripts/audit-trees-on-roads.mjs --all` |
| [`tests/perf-budget.mjs`](../tests/perf-budget.mjs) | Download, gzip, draw call, heap and frame time budgets; `--static-only` checks the build without a browser. | `npm run perf:quick`, `npm run perf` |
| [`scripts/boot-smoke.mjs`](../scripts/boot-smoke.mjs) | Starts the built game headless, walks for a few seconds, fails on console errors or a broken camera. | `npm run smoke` |
| [`tools/world-patrol`](world-patrol/README.md) | World patrol: agents walk the running game at eye level with real walking and collisions, capture what a citizen sees, record places built wrong, check them against real sources, and open draft fix PRs with evidence and before/after captures. Records stay in the ignored `out/agent-walk/`. Needs Node Playwright with Chromium; nothing in the build or the game uses it. | `npm run agent:walk -- help`; skills and agents load with `claude --plugin-dir tools/world-patrol` |
| [`scripts/strip-middle-dot.mjs`](../scripts/strip-middle-dot.mjs), [`check-conflict-markers.mjs`](../scripts/check-conflict-markers.mjs) | Repository text hygiene used by CI. | `node scripts/strip-middle-dot.mjs` |

## Simulation and research

| Tool | What it does | Run |
|---|---|---|
| [Research kit](../research/kit/README.md) | Plug your own agent (LLM, cognitive model, rules) into the synthetic city and compare it on fixed tasks. No network needed. | `npm run kit -- --agent rule --quick` |
| [`research/seoulsim/`](../research/seoulsim/) | Headless social simulation: daily routines, contacts, economy, population, public services. | `npm run sim -- --agents 200000 --days 7` |
| [`research/hf/build-dataset.mjs`](../research/hf/build-dataset.mjs) | Builds the public research dataset ([Hugging Face](https://huggingface.co/datasets/yj2218/koop-research)) from the simulation. | `node --max-old-space-size=8000 research/hf/build-dataset.mjs` |

Found a tool useful, or want one documented better? Open an issue. Guides: [CONTRIBUTING.md](../CONTRIBUTING.md), [asset guide](../docs/CONTRIBUTING-ASSETS.md).
