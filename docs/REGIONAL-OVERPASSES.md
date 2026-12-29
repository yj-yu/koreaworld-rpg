# Regional pedestrian overpasses

The municipal [national overpass list](https://www.data.go.kr/data/15025444/standard.do)
contains point coordinates, length and width. It does not give a surveyed
deck line or either staircase. The [portal terms](https://www.data.go.kr/data/15025444/fileData.do)
were marked 이용허락범위 제한 없음. The game estimates orientation,
stair location, height and appearance. It makes no claim about access,
safety or real-world clearance. The geometry uses the game's current roads,
buildings, railways, terrain and land cover. See [LICENSE-DATA](../LICENSE-DATA.md).

## Selecting crossings

Of 1,429 records, 816 had usable data outside Seoul after the initial
filter. References must be from 2025 onward and marked 제한없음. Keep
only position, dimensions, district and reference date. Require the
source district to match the local boundary survey, and keep the fitted
center in the same town. Do not publish addresses,
personal contacts or safety ratings.

- Fit a transverse deck to a nearby road that can carry a pavement. Reject
  bridge decks, ramps, tunnels, ambiguous junctions and roads too wide
  for the reported span. Require both staircases to clear every nearby
  carriageway. Use the same regional road flags as the footway survey.
- Keep one complete structure within a single 500 m cell, including
  both 16 m flights and landing clearance. Skip water, unknown ground,
  the border exclusion, nearby existing overpasses, intersecting rail
  lines and buildings. Test the quantized coordinates the game uses.
- Recheck the road when building the cell. Test the loaded terrain below
  the deck and across both stairways. Skip missing heights, excessive
  slopes, unstable landings or stairs that would go below the ground.
  This may remove candidates present in the offline directory.
- Reuse the road mesh, walking paths and collision shells. Continuous
  rails and square posts follow these straight decks. No changes to speed,
  legal restrictions, UI, simulation timers or map labels are implied.

## Data flow

The small optional list in `public/data/regional-footways/index.json`
travels with the existing regional pavement directory, outside Seoul.
No additional request is needed. A row gives a signed cell pair, the
two positive offsets in decimetres, the deck angle in 1/1024 half-turns,
length and width in decimetres. A sorted typed array retains 12 bytes
per site. Only a matching row goes to the worker. The existing footway
survey packs and their road keys are unchanged. The overpasses come from
the municipal list. NGII measurements supply the pavement widths.

## Reproduction

The first check reads the public export. The rest use local inputs.
Omit `--check` on the first two commands only when refreshing a release.
The second command updates only the supplemental list and does not
require downloading another road survey. A full regional footway bake
also rebuilds the list.

```sh
python scripts/regional-services/import-overpasses.py --check
node scripts/build-regional-overpasses.mjs --check
python tests/overpass-source.py
node tests/overpasses.mjs
node tests/overpass-worker.mjs
node tests/overpass-terrain.mjs
node tests/regional-footways.mjs
node tests/road-structures.mjs
```

The worker check compares the actual game road records in each selected
cell with and without the crossing on common synthetic flat terrain.
The regional terrain test uses the existing local-only worker fixture
and reports how many sites pass elevation checks. Neither test is a
survey of the real site.
