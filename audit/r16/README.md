# R16 Visual, Physics, CI & Blender 5.3 Art-Prop Audit (`cf0f9bff` → `feat/r16-audit-and-props`)

Headless Chromium (`1280×720`, DPR 1, SwiftShader WebGL) visual & metric regression audit of Push 20 (`cf0f9bff`) covering R15 weather PBR (snow + night rain puddles), animated water/streams, Quaternius 58-citizen multi-gen skeletal crowds, R14 Han River waterfront props, elevated mountain viaduct & double-deck bridge physics, GitHub Actions CI health, and the 31 newly merged Blender 5.3 illustrative art props (`origin/art/*`). Raw metrics are stored in [`metrics.json`](metrics.json).

---

## 1. Push 20 (`cf0f9bff`) GitHub Actions CI Verification

| Workflow | Run ID | Target Commit | Status (2026-12-09 03:21 UTC) | Verified Steps / Exact Root Cause |
|---|---:|---|---|---|
| **Deploy Seoul World RPG to GitHub Pages** | `48216549633` | `cf0f9bff` (Push 20) | **PASS** (`47s`) | Deployed cleanly to GitHub Pages. |
| **Quality Gate CI** | `48216549575` | `cf0f9bff` (Push 20) | **IN PROGRESS** (`28m+`, `verify` job `148005745613`) | All static gates **PASS** (`codec & manifest`, `audit-conflicts` 0 conflicts, `vite build`, `boot/gzip budget`). Currently executing `Run browser performance & Zero-Hitch gate` (`npm run perf`) under 2-vCPU SwiftShader. |
| Quality Gate CI (preceding) | `48210933981` | `cf0f9bff~3` (NPC update) | **FAIL** (`20m07s`) | `AssertionError: Chunk geometry leak: 176 -> 177` at `tests/perf-budget.mjs:1116` (`+1` undisposed geometry across chunk roam/return; static budget + mobile 104 DC + lazy heroes 17/29 passed). |
| Quality Gate CI (preceding) | `48209068694` | BLDG-B91·B92 | **FAIL** (`41m08s`) | `AssertionError: SENTINEL-08b 500km/h 3-pass flight commit cost exceeded 1.8 ms` at `tests/perf-budget.mjs:1144` (pass 2 `maxCommitCpuMs=2.7 ms`, pass 3 `maxCommitCpuMs=5.5 ms`; single `taskCpuMs=842.99 ms` CI host CPU stall). |
| Quality Gate CI (preceding) | `48205446767` | NPC colloquials | **FAIL** (`33m11s`) | Same `SENTINEL-08b` flight commit gate (`tests/perf-budget.mjs:1144`: pass 1 `2.0 ms`, pass 2 `5.19 ms`, pass 3 `3.01 ms`). |

**Local pre-push checks in this worktree (`feat/r16-audit-and-props`):**
- `npm run perf:quick`: **PASS** (`boot=209.5 KB < 300 KB`, `lazy=189.7 KB`, `total=399.3 KB < 400 KB`, `worker=14.7 KB < 15.5 KB`, `index=43.7 KB < 60 KB`, `+0 B` JS delta).
- `node tests/regress-push-props.mjs`: **PASS**.
- `node tests/regress-bldg-paths.mjs`: **PASS**.
- `node tests/elevated-roads.mjs`: **PASS** (27 Han River bridges / 29 decks + Banpo/Jamsu double-deck isolation `< 0.01 m`; 7 mountain/viaduct chunks, 38 elevated ways, `maxCenterErrM = 0.1395 m`, 13 ramps, 36 underpasses).

---

## 2. R16 Headless Chromium Visual & Metric Scorecard (5 Seoul Districts · 10 Captures)

**Global Runtime Health:** `consoleErrors = 0` · `pageErrors = 0` · `shaderErrors = 0` across all captures. All Draw Calls stay cleanly under the `< 220` desktop budget (`111–150` DC).

| Capture | District / Feature | TOD / Weather | DC (<220) | Triangles | Mean Lum / Pure Black | `playerGroundDelta` / NPC `groundDelta` | Score | Visual & Metric Summary |
|---|---|---|---:|---:|---:|---:|---:|---|
| `01-gwanghwamun-noon` | Gwanghwamun Square & Sejong-daero | `noon` / `clear` | **147** | 1,621,076 | `36.11%` / `0.000%` | `0.000 m` / med `0.240 m` (58 NPCs, 9 archs) | **8.0 / 10** | Crisp skyline, Bugaksan backdrop, gantry & grounded pedestrians; plaza granite shows low-freq grey mottle patches, left Line 5 subway canopy is flat untextured box, small 3F white box sits on north plaza axis. |
| `02-gwanghwamun-snow-r15` | Gwanghwamun R15 Snow (`snow=1.0`) | `noon` / `snow` | **150** | 1,631,580 | `49.25%` / `0.000%` | `0.000 m` / med `0.240 m` (58 NPCs) | **9.0 / 10** | Only `+3` DC vs clear; snow-capped Bugaksan, blanketed square, dusted asphalt, falling snow particles, `0%` highlight clipping (`clipHi=0.0%`), Ddareungi station cleanly placed. |
| `03-cheonggyecheon-water` | Cheonggyecheon Stream & Corridor | `noon` / `clear` | **135** | 1,692,432 | `17.81%` / `0.000%` | `0.000 m` / med `0.235 m` (58 NPCs) | **6.5 / 10** | Reflective blue water, crosswalk shades, tactile paving & family walking along bank; **defect:** stream bridge arches into a steep viaduct hump with a mid-stream T-pier, and a jagged brown soil strip bleeds along the right curb. |
| `04-gangnam-night-rain-crowd` | Gangnam Teheran-ro Night Rain R15 (`wet=1.0`) | `night` / `rain` | **137** | 1,821,882 | `3.21%` / `0.256%` | `0.000 m` / max `0.000 m` (58 NPCs, **0 children at night**) | **8.5 / 10** | Atmospheric nocturnal canyon with wet road reflections, warm 1F shopfronts, falling rain & glowing rooftop LED; minor defects: a few NPCs stand on carriageway center, specular dots read circular rather than stretched puddle reflections. |
| `05-gangnam-crowd-day` | Gangnam Sidewalk Quaternius Crowd Close-up | `noon` / `clear` | **137** | 1,797,568 | `27.74%` / `0.000%` | `0.000 m` / med `0.225 m` (58 NPCs, 9 archs) | **8.0 / 10** | Crisp close-up of skeletal `kr-office-f` on granite tactile sidewalk + family under crosswalk shade; minor defect: floating cyan halo above head + slightly offset/doubled hand-bag geometry on walk frame. |
| `06-banpo-hanriver-sunset` | Banpo Bridge + Sebitseom + Han River Water | `sunset` / `clear` | **111** | 1,339,525 | `33.05%` / `0.001%` | `0.000 m` / max `0.000 m` (49 NPCs) | **8.5 / 10** | Golden-hour Sebitseom domes, Banpo/Jamsu double-deck span & Namsan Tower silhouette; grazing foreground water normal scale looks slightly coarse and Sebitseom domes are faceted. |
| `06b-banpo-r14-waterfront` | Banpo Han River Park R14 Waterfront (post-bake + promoted pergola) | `sunset` / `clear` | **117** | — | — | R14 props live: `7` railings, `4` pergolas, `2` ramen kiosks | **9.0 / 10** | Promoted `hanriver-shade-pergola.glb` (closed louver soffits), waterfront railings with life-rings, ramen kiosks & skeletal citizens grounded cleanly along riverbank beneath Banpo Bridge. |
| `07-yeouido-park-crowd` / `07b-yeouido-park-pavilion` | Yeouido Park + Multi-Gen Crowd + Promoted Pavilion | `noon` / `clear` | **123 / 139** | 1,402,006 | `27.68%` / `0.000%` | `0.000 m` / med `0.000 m` (58 NPCs, 9 archs); `2` pavilions, `10` bench-lamps | **8.5 / 10** | Promoted `park-pavilion.glb` (30 exposed eave rafters), bench-lamps, Poly Haven bark trees & all 9 citizen generations on park lawn; minor defect: two isolated 2F brick restroom boxes sit mid-lawn, and async 1km `bake_*.json` arrival takes ~0.5 s after teleport. |
| `08-bukak-skyway-viaduct` | Bukak Skyway Mountain Viaduct Deck Physics | `noon` / `clear` | **117** | 3,456,397 | `32.15%` / `0.000%` | Viaduct `196.62 m` vs DEM `190.36 m` (`+6.26 m`), `underpassIsolated=true` | **8.5 / 10** | Clean elevated mountain viaduct with concrete Jersey barriers, double-yellow line & Bukaksan forest slopes; underpass stays isolated at `190.36 m`. Monitor `3.46 M` mountain-overlook triangle count on mobile. |

---

## 3. Concrete Next-Round Realism Targets (25-Gu Backlog)

1. **Cheonggyecheon & Urban Stream Bridges (Jongno/Jung-gu — High Priority):** Restrict the `bridge=yes` elevated-viaduct clearance lift (`src/chunk-worker.js`) for low-span urban stream crossings (`Cheonggyecheon`, `Jungnangcheon`, `Yangjaecheon`) so pedestrian/road crossings sit flush with flanking boulevards instead of arching into steep ramps with mid-stream piers. Also fix the brown terrain-skirt seam along Cheonggyecheon-ro's curb.
2. **Gwanghwamun Plaza Polish (Jongno-gu):** Replace the flat-box procedural subway exit canopy with a dedicated Blender GLB metro entrance module; suppress/reclassify small low-rise plaza kiosk/monument footprints extruded as 3F office boxes along the Sejong-daero → Gwanghwamun axis; reduce low-frequency granite mottle contrast on wide civic plazas.
3. **Gangnam Sidewalk Crowd & Rain Puddles (Gangnam-gu):** Tighten `c=1` wide-arterial NPC sidewalk clamping so pedestrians never stray onto inner carriageway lanes during rain/night transitions; stretch wet-road puddle specular reflections vertically along screen space instead of uniform circular spots; audit `kr-office-f` hand-bag bone attachment during walk frames.
4. **Parks & Bake-Tile Responsiveness (25-Gu):** Style small isolated park restroom/management footprints (`< 80 m²` inside `cover=2` parks) with low wood/stone park-kiosk roofs instead of 2F red-brick villa facades; pre-warm 1km `bake_{tx}_{tz}.json` tiles immediately on `teleport`/`shot` arrival so pavilions and Han River props appear on frame 1.
5. **CI Reliability (`Quality Gate CI`):** Investigate the `+1` geometry delta in `tests/perf-budget.mjs:1116` (`176 -> 177`) introduced around NPC/bake-tile commits and separate host-stall `taskCpuMs` spikes (`843 ms`) from actual JS commit work in `SENTINEL-08b`.
6. **Illustrative Blender 5.3 Props Integration:** Rebake `seoul-alley-mirror-illustrative.glb` (`3` primitives, no `COLOR_0`) and `seoul-bollard-illustrative-recessed.glb` (`2` primitives) to single-primitive `COLOR_0` meshes so all 31 art-branch GLBs are `src/glb-lite.js`-compatible.

---

## 4. Newly Merged Blender 5.3 Art Props Audit (`origin/art/*`)

Full provenance, exact triangle counts, byte sizes, bounding boxes, SHA-256 digests, script paths, and ISC licensing for all **31** GLBs (`public/models/*-illustrative*.glb` + `public/models/yeouido-phone-booth.glb`, `1,076,704 B` total) are documented in [`docs/ASSETS.md`](../../docs/ASSETS.md).

- **GLB binary validation:** `31/31` valid glTF 2.0 headers/lengths/JSON chunks.
- **`src/glb-lite.js` parser compatibility:** `29/31` pass (`1` primitive, `1` material, `COLOR_0` baked, finite bounds); `2/31` (`seoul-alley-mirror-illustrative.glb`, `seoul-bollard-illustrative-recessed.glb`) flagged for single-primitive `COLOR_0` rebake.
- **Promoted live drop-in upgrades (`+0 B` JS, identical bounding boxes, `100%` test pass):**
  1. `hanriver-shade-pergola-illustrative-louver-soffit.glb` → `public/models/hanriver-shade-pergola.glb` (`418 -> 436` tris, closes 9 missing downward louver soffits)
  2. `seoul-crosswalk-shade-illustrative-hem.glb` → `public/models/seoul-crosswalk-shade.glb` (`434 -> 450` tris, closes 8 open double-skin valance hem gaps)
  3. `park-pavilion-illustrative-rafters.glb` → `public/models/park-pavilion.glb` (`886 -> 1,246` tris, adds 30 radial exposed wooden eave rafters across Seoul's 12 park pavilions)
