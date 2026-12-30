# Shared road survey layers (agent readable)

[한국어](#한국어) | [English](#english)

## English

For 3D lane paths and heights start with the [HD road map](#ngii-hd-road-map-정밀도로지도). For API requests and field meanings see the [source guide](../../docs/ROAD-SOURCES.md#english), [API index](road-apis.json) and [codebook](hd-codes.json). Original deliveries stay on the project Drive.

The four local files below are compressed GeoJSON, ready to read with `zcat` or a JSON parser.

Every file is a `FeatureCollection` with:

- `source`: original file name, SHA-256 of the file that was converted, licence note.
- `crs_note`: coordinates are WGS84 `[lon, lat]`, rounded to 1e-6 degree (about 0.1 m). The rounding is not a statement of survey accuracy.
- `layers`: original SHP or sheet, its CRS, shape count and kept fields.
- `features`: one per source record. Every attribute is kept except internal admin columns listed below. Empty values are left out.

Read in Node:

```js
import zlib from 'node:zlib'; import fs from 'node:fs';
const fc = JSON.parse(zlib.gunzipSync(fs.readFileSync('data/ngii/seoul-a055-turn-arrows.geojson.gz')));
```

Game coordinates: use `wgs84ToLocal(lat, lon)` in `scripts/lib/ngii-hdmap.js`.

### Files

| File | Source | Features | Geometry | Used in the game now |
| --- | --- | ---: | --- | --- |
| `tunnels-n3a-a0110020.geojson.gz` | NGII continuous digital topographic map, tunnel layer N3A_A0110020 (nationwide) | 3,647 | Polygon (tunnel footprint) | Yes, outside Seoul, through `scripts/build-korea-tunnels.mjs` and `scripts/build-rail-tunnels.mjs` (Seoul keeps its OSM tunnels) |
| `seoul-a055-turn-arrows.geojson.gz` | Seoul traffic safety facilities A055_P 방향표시 (road arrows), 2026-09-10 | 158,373 | Point | Yes, through `scripts/build-seoul-turn-arrows.mjs` |
| `seoul-a058-bus-lanes-20260213.geojson.gz` | Seoul A058_L 선규제차선, 2026-02-13 extract (bus lane lines only) | 3,249 | LineString | Yes, bus lanes |
| `seoul-crosswalks-20260824.geojson.gz` | Seoul Open Data Plaza, 교차로 및 횡단보도 시설 위치정보, 2026-08-24 | 21,775 | Point | Yes, `scripts/build-seoul-signals.mjs` |

Licence: Korea Open Government Licence Type 1 (공공누리 제1유형) for NGII and Seoul data. Credit the original publisher.

### Width and line of the roads outside Seoul

`node --max-old-space-size=9000 scripts/fit-regional-lanes.mjs --root=survey-3d --write` gives the ground roads of `public/korea/r_*.bin` the width
and the line of their surveyed lanes. 4,654 stretches of road change. It starts from the tiles of one commit each time, so a
second run writes the same bytes. `--check` compares, `--near=x,z,metres` tries one place. The rules are in `scripts/lib/road-fit/`.

- Measured: the outer lane centres of each direction, from the A2 links of `public/data/hd`, every 10 m along a road.
- Estimated: the edge of the asphalt, which is half a lane and a gutter outside the outermost lane, and one steady width for each stretch. A
  turning pocket does not widen the street.
- Kept back: a road grows only as far as houses, tracks and unsurveyed streets beside it allow, and never gets narrower for them.
- Unchanged: expressways, ramps, decks and underpasses, streets with only one direction surveyed, roads without survey, and places fitted by
  hand or with a model beside the road (`held.mjs`).
  A landmark added later is only seen the next time the fit runs, so `--check` can name its cell until then.
- Joined: points that roads share move once for all of them. Side streets follow, and mid-block crossings (`xw_*.bin`) go with their road.
- Of the surveyed lane length, 83.1 % lies on asphalt in Gwangju (76.6 % before) and 74.1 % in Daejeon (63.1 %). `node tests/regional-road-fit.mjs` measures it.
- Rebuild afterwards, in the order written at the top of the script, everything that reads the roads: roundabouts, decks, tunnels, safety zones,
  footways, toll plazas, rest areas, bus routes and stops with what is placed by them, rail yards, parking, the overview map and road paint.

### Tunnels outside Seoul

`node scripts/build-korea-tunnels.mjs` joins the outlines of the 3,084 road tunnels to the roads of the national tiles and
writes `public/data/korea-tunnels.bin` (68 KB). Add `--check` to compare with the committed file, for example after a change
of `public/korea/r_*.bin`. `node tests/korea-tunnels.mjs` compares the mouths and lengths with the outlines.

- Measured: the place of both mouths, the length and the name.
- Taken from the game: the line in between (its own road, one bore per carriageway) and the width of the road.
- Estimated: every height. The map has none, so the floor runs straight between the ground at the two mouths. The lining,
  lamps and safety equipment follow common practice, as in Seoul.
- Left out: 563 railway tunnels, 103 outlines that touch the Seoul map, 27 shorter than 25 m, and 578 with no road of the
  game running through them (mostly newer roads and paths that the national road tiles do not carry).

### Railway tunnels outside Seoul

`node --max-old-space-size=6000 scripts/build-rail-tunnels.mjs` joins the track ends of `public/korea/rw_*.json`, which stop
at every tunnel, and writes `public/data/rail-tunnels.bin` (79 KB). Add `--check` after a change of those tiles.
The rules are in `scripts/lib/rail-tunnels/`, the part the game runs in `public/structs/rail-bores/`.

- Surveyed: 377 tunnels (385 km) join the two mouths that an outline of class A0071213 connects, and follow its line.
- By line: 493 more (565 km, up to 17 km) join the two mouths where a passenger line of `data/transit/korea-rail-tracks.json`
  goes in and comes out. Tried on the surveyed ones without the map, the line finds the right mouth 310 times out of 316.
  That source is thinned to 30 m, so the bends inside the hill are smoothed in: an estimate.
- Estimated line: 69 (freight lines, none over 1 km) join two mouths that face each other. The same trial: 238 of 244.
- One mouth only: 100. Where they lead is not known, so a train disappears inside the hill as before.
- Estimated for all: every height, the portal, the lining and the cutting in front. The approach keeps to 2 %, the bore to
  3.5 %. A mouth is drawn only where the terrain of the game rises over the crown.
- Left out: yards, and gaps with another track on the ground above.

### Railway banks outside Seoul

The terrain survey has a point every 30 m or so. It knows the dips and rises a line crosses, not the earthworks that level
them, so tracks laid straight on it climbed up to a tenth and more. `public/structs/rail-bank/` lays them on a bank.

- Estimated: the whole bank. Around every high place the bed falls by 2 percent at most, up to 8 m over the ground.
  Earth is added and never dug, so a rise that a real line cuts through stays.
- Kept on the ground: 5,315 places where a road meets the track or passes over it, platforms, and tunnel mouths. The bed
  comes down to them at 3.5 percent. `node --max-old-space-size=9000 scripts/build-rail-crossings.mjs` writes the places to
  `public/data/rail-crossings.bin` (21 KB) from the national track and road tiles. Add `--check` after a change of those.
- Around Daejeon (290 km of track on the ground) 28 percent of the length was steeper than 3.5 percent, now 5.6 percent.
  What is left lies mostly at crossings and cuttings.

### Decks outside Seoul

`public/data/regional-decks/*.bin` holds the lane heights of 14,328 bridge, viaduct and ramp records (1,454 km) in 5,619
structures, from the A2 links of `survey-3d`. Rebuild with `node --max-old-space-size=11000 scripts/build-regional-decks.mjs`
after a change of `public/korea/r_*.bin`, or add `--check`. The rules are in `scripts/lib/regional-decks/`, the part the game
runs in `public/structs/deck-survey/`.

- Measured: the shape of each deck and its height over the ground roads around it.
- Not used: the source heights as such. Their vertical datum is unverified, so the shift to the game's terrain is read at
  70,861 places where both have a road on the ground, and carried to the deck, near places first.
- Estimated: a ramp meets the game's ground at its foot, which bends the last 160 m by what the terrain is off there. The
  deck is lifted where the 30 m terrain would cover it.
- Left as before (a fixed height over the ground): structures the survey covers only in part, and those with no surveyed
  ground road within 420 m.

### Toll plazas and rest areas outside Seoul

`public/data/toll-gates.bin` holds the surveyed toll plazas, `public/props/rest-survey/tiles/*.bin` the service areas and rest stops.
Rebuild from `survey-3d` with `node scripts/build-toll-gates.mjs`, `node scripts/build-rest-survey.mjs` and then
`node scripts/bake-regional-rest-areas.mjs`, or add `--check`. Pass `--root=survey-3d` for an unpacked copy.

- Measured, tolls: the booth line, the number, order and spacing of the lanes, which are Hi-Pass (A2 linktype 2 and 3, A1 nodetype 9),
  and the kerbs of most islands (B2).
- Measured, rest areas: the outline, name, direction and whether there is fuel, LPG, a charger or a toilet (A4), the lanes into, through
  and out of them (A2 linktype 7 to 12), and painted lines (B2).
- Estimated: roofs, booths and columns, the blue lines where the survey has none, names of plazas taken from shops and stops near by,
  every parking bay, the place of toilets, pumps, chargers and signs, and what is asphalt inside a service area.
- Left out: islands that would stand where the traffic of the game drives, because its road there is narrower or runs elsewhere, and
  plazas or rest areas without a road of the game.
### Roundabouts and safety zones outside Seoul

`public/data/regional-roundabouts.bin` (2.6 KB) holds 161 roundabouts, `public/data/safety-zones/*.bin` (133 KB) 2,772 painted
safety zones (148,000 m2). Rebuild after a change of `public/korea/r_*.bin`, in this order, or add `--check`:
`node scripts/build-regional-roundabouts.mjs`, then `node --max-old-space-size=6000 scripts/build-safety-zones.mjs`.
The rules are in `scripts/lib/roundabouts/` and `scripts/lib/safety-zones/`, the parts the game runs in
`public/structs/roundabouts/` and `public/structs/safety-zones/`.

- Measured: centre, lanes and radii of a roundabout, from A2 links between A1 nodes of type 10 and the B2 lines around them
  (156 inner and 155 outer edges; the rest is half a lane beside the lane centre). Outline and colour of a zone, from B2 531.
- Estimated: the height and grass of the central island, and the strokes in a zone (direction, width, spacing). Whether a zone
  has a raised kerb is not in the data, so every zone is paint and never blocks a car.
- The game cuts roads at the circulating lane when it reads a tile. The phone route worker uses the same cuts.
  Before that step, `scripts/fit-regional-surfaces.mjs` aligns seven junctions with A2 links, including roads 13, 26, 31, 40 and 712.
  The shared centre lines, short connections and new width are estimates. Rebuild footway packs if the road bytes change.
- Left out: 80 candidate sites (20 in Seoul, 26 on multiple levels, 14 without roads, 15 tangencies and 5 with one arm), and
  zones away from the roads of the game (2,174), where its cars drive on estimated lanes (891), or on another level (200).
- A3 has no interior rings to use: 2 of 16,113 sections have one, both slivers under 1 m2.
### Arrows and lines outside Seoul

`public/data/road-marks/*.bin` holds what the lane tiles leave out: 252,630 lane arrows (B3), 3,714 km of no lane change lines
(506), 657 km of bus lane lines (504), 5,659 km of kerb lines (515, and 505 where yellow) and 4.5 km of reversible lanes (5011).
Rebuild with `node --max-old-space-size=6000 scripts/build-regional-marks.mjs --root=survey-3d`, or add `--check`. The rules are in
`scripts/lib/regional-marks/`, the part the game runs in `public/traffic-ext/road-marks/`.

- Measured: place, kind and lane axis of each arrow, course and type of each line. The box of an arrow has no direction. It comes
  from the closest A2 lane at the same height, and the two axes must agree within 25 degrees (half of a sample of 5,791 agree within 0.4).
- Taken from the game: where a kerb line lies. The survey only says whether the line that the road draws along its kerb is yellow,
  and whether it is solid, dashed or double, if the surveyed kerb is at most 4 m outside or 2.5 m inside ours.
- Estimated: the outlines of the arrows, the order of two arrows that share one 10 m box, and widths and dashes of the kerb lines.
- Left out: marks in tunnels and underpasses and on elevated roads, the older of two surveys of one street, and lines that repeat a
  lane line of the game. In the game, marks that miss the drawn asphalt and arrows that would point against the traffic of their
  side: 1,608 of 3,696 arrows were laid in samples of Gwangju, Daejeon and Ulsan (1,318 before the roads took their
  surveyed width). Most others lie where our road is narrower than the
  real one, or shifted.
### Signals outside Seoul

`public/data/regional-signals/*.bin` (352 KB, 208 tiles of 16 km) holds 12,999 signals and 221 flashing beacons read from the C1 lamps, their A2
lanes and the B2 stop lines of `survey-3d`, and the ground where the survey found no lamp. Rebuild with
`node scripts/build-regional-signals.mjs [--root=survey-3d]`, or add `--check`. The reading is in `scripts/lib/regional-signals/`, the
part the game runs in `public/traffic-ext/signal-survey/`. `node scripts/audit-regional-signals.mjs` counts right and wrong signals in ten cities.

- Measured: where a signal stands, its stop lines and directions, which direction has a left arrow lamp (types 2, 3, 4, 6, 7, 15 of
  table 9.54), pedestrian lamps, flashing beacons (type 10), crossings with a signal of their own.
- Measured by absence: a junction on surveyed ground with no lamp within 45 m loses the estimated signal, if the same survey batch recorded a
  lamp within 1 km. Read over Seoul the same way, 83 of the 5,375 known signals on surveyed ground (1.5 %) would be denied.
- Estimated: every timing (cycle, split, offset, phase order). The survey has none. Also which road a beacon lets through on amber (the bigger one),
  and left turns on roads with one lane each way, which go on the plain green because the game has no pocket there.
- Unchanged: where nobody surveyed, the signal at an arterial meeting a collector stays an estimate. Where it could be checked, about
  half of those stood where there is no lamp, so expect too many of them there.
- Not used: lane control signs (9), bicycle lamps (12, 13), beacons in a row along a bend or a bridge, 3,290 lamps with no usable lane.
### Footways and cycle tracks outside Seoul

`public/data/regional-footways/*.bin` (712 KB) holds the pavement widths of about 2,357 km of road, 3,890 km counted by side, with
1,262 km of cycle track, from the A4 areas of subtype 3 and 4. Rebuild with `node scripts/build-regional-footways.mjs` after a
change of `public/korea/r_*.bin`, or add `--check`. A pack names a road by its place in its 500 m cell and carries a key over the
bytes of that cell. Where the roads have changed, the game drops the old widths and lays the default band. The rules are in
`scripts/lib/regional-footways/`, the part the game runs in `public/structs/footways/`.

- Measured: the width of the paved band every 4 m on each side, and the place and width of the cycle track in it. A planted strip
  under 1.6 m wide counts as part of the band. Median widths are 4.3 m on trunk roads (4 m before), 3.9 m on secondary (3 m),
  2.5 m on minor (3 m) and 2.2 m on local streets (1.8 m).
- Taken from the game: the kerb. The surveyed band begins 0.6 m further out on a typical trunk road, because the edge of the asphalt
  is an estimate there. Only its width is used.
- Inferred: 380 km of road side without a pavement, where the opposite side has a surveyed one and this side has nothing for 40 m.
- Estimated: the colour of the track (red-brown or grey by district), its white lines and the height of the kerb.
- Narrowed: a band stops half a metre before a building, another carriageway or a railway track of the game (3.0 % of the rows).
  The builder checks again, also for water and steep banks.

### Checking the Seoul signals

Run `node tests/seoul-signal-sources.mjs` for an offline comparison with the 21,775 located crossings.
Add `--fit` to measure the angle to the closest B3 crossing at least 4 m wide within 25 m.
The smaller angle to either crossing axis checks alignment. It cannot establish signal timing.
With `--fit --compare=before.bin` the two tables must have the same positions in the same order.
Use `node scripts/build-hd-elevated.mjs --check` after road changes to check which decks
exclude mid-block stops from the roads below.

The [Seoul workbook](https://data.seoul.go.kr/dataList/OA-23081/F/1/datasetView.do) for 2026-08-24
has one more row without coordinates. Its 6,607 groups with a pedestrian signal come first in
`public/data/seoul-signals.bin`. The header stores this count at byte 12. A zero there denotes a legacy
city-only table. Another 1,838 positions fill gaps using Overture Maps 2026-11-18.0 and OpenStreetMap
contributors (ODbL). Points within 60 m of a city record are excluded before clustering within 40 m.

Signal axes are estimates. A2 lane tangents and B2 stop lines vote within 24 m, treating opposing and
perpendicular directions as one pair of axes. A 3.2 m stop bar starts with the weight of a lane through
the centre (32 weighted metres). When the stop bars contribute over 12 weighted metres and their
directional agreement exceeds 80%, their votes count four times to limit the influence of turning
paths. Below 12 weighted metres in total or 25% agreement the map and crossing estimate stays in use.
Restored one-way approaches are missing from the main road grid. If an incoming endpoint is
within 28 m, its final segment provides the reference bearing for the first phase. Use the closest
such endpoint. This distinguishes the two perpendicular axes at an oblique junction.
The workbook records crossing types and pedestrian lights. Vehicle turns, signal phases, intersection
spans and the signal attributes inferred for the OSM gaps are model assumptions.

To verify a full rebuild, supply the original workbook and fetch the matching Overture release.

```sh
python scripts/fetch-overture-signals.py 2026-11-18.0
node scripts/build-osm-signal-gaps.mjs --xlsx path/to/crossings.xlsx --check
```

Omit `--check` to write the combined table in one replacement. Omit `--xlsx` to keep the existing city
records. To inspect the city records alone, run
`node scripts/build-seoul-signals.mjs path/to/crossings.xlsx --out out/city.bin`.
The gap builder also accepts `--input out/city.bin`, `--source path/to/signals.json` and `--out out/all.bin`.

### Checking the road markings

Run `node tests/seoul-turn-arrows.mjs` to compare every stored marking against the Seoul TOPIS A055_P export.
The export rounds positions and omits the view flag. Use the original SHP and DBF for a new selection.
Keep the physical row order when joining the files. A DBF deletion also suppresses the corresponding shape.
Two bicycle symbols without a recorded direction retain the original zero rotation as a display convention.

To rebuild only the spatial index from the exact stored coordinates, run
`node scripts/build-seoul-turn-arrows.mjs --reindex data/roads/seoul-turn-arrows.bin --out out/arrows.bin`.
This preserves the decimetre positions and groups them in 250 m cells.
Then run `node scripts/build-seoul-turn-arrows.mjs --pack` to write the 4 km packs the game reads. Run it again after
the HD tiles change: it moves each arrow sideways, by up to 1.7 m, to the middle of its NGII lane.
The outline of each kind of arrow is an estimate. Yield signs and bicycle marks are not drawn yet.

### Checking the bus lanes

Run `node tests/seoul-bus-lanes.mjs` to compare the simplified OA-22396 lines with the Seoul A058_L export.
Check the driving table with `node scripts/build-bus-lane-roads.mjs --check` and the chunk flags with
`node scripts/build-seoul-bus-lanes.mjs --check --stats`. Both checks work offline.

Each builder measures how much of the road runs alongside a surveyed line. Overlapping stretches of the same
kind count once. The map needs 40% coverage within half a road width plus 4 m. Chunks need 45% and at
least 20 m within half a road width plus 2 m. These estimates account for the different road geometries.
A chunk favours a median lane and preserves the separate use of the kerb bit on explicit roads.

The driving table checks the one-way direction in `mapOW` as well as the centreline. A kerb line
only seen more than 2.5 m to the left of traffic is likely on another carriageway. The allowance
is an estimate for survey and map offsets. This filter leaves median and two-way flags alone.
Regional packs have local road numbers, so never index the Seoul table with a regional edge.

서울 주행표는 지도선의 순서와 `mapOW`의 일방통행 방향을 함께 확인합니다. 가로변 선이
진행 방향 왼쪽 2.5m 밖에서만 관측되면 옆 차도에 그려진 것으로 봅니다. 2.5m는
측량선과 지도선의 차이를 고려한 추정치입니다. 중앙차로와 양방향 판정은 유지합니다.
지방 도로 번호는 서울 도로 번호와 겹치므로 서울 주행표를 조회하지 않습니다.

If two road edits conflict in the compact `public/data/arch-map/index.json`, finish merging the chunks,
the manifest and the matching `arch-inst` tiles first. Run `node scripts/resolve-arch-index.mjs` to check
the two versions in the conflict markers. It accepts only identical building assignments and verifies each
chunk against its instance header and at least one side of the index. Add `--write` to replace the conflicted
file. Rebuild the driving table with `node scripts/build-bus-lane-roads.mjs` after a map change.
Run the checks above and `node tests/data-contracts.mjs` before staging either index.

### Field codes

Tunnels (`SCLS`): `A0110020` road tunnel, `A0071213` railway tunnel. `LENG` length m, `WIDT` width m, `HEIG` height m, `NAME` name (may be missing).

A055_P road arrows (`A055_KND_C`, kind):
001 no right turn, 002 no straight, 003 no left or right turn, 004 no U-turn, 005 left, 006 right, 007 straight, 008 straight and left, 009 straight and right, 010 U-turn, 011 left and U-turn, 012 no left turn, 013 left and right, 014 straight, left and right, 015 straight and U-turn, 016 no straight or U-turn, 017 no straight or right, 018 no straight or left, 019 uphill, 020 U-turn (to the right), 021 yield, 022 bicycle only road, 023 bicycle priority road, 024 no left turn or U-turn.
`DRN` heading in degrees as stored by the source (check against the lane before relying on it), `LENX` length m.

A058_L lines (`A058_KND_C` main, `A058_KND2_` sub):
001 centre line (sub 001 yellow solid, 002 yellow dashed, 003 yellow double, 004 solid/dashed, 005 dashed/solid), 002 reversible lane (001 yellow double solid, 002 yellow double dashed), 003 U-turn zone (white dashed), 004 stop line (white solid), 005 bus lane, kerbside (001 blue solid, 002 blue dashed, 003 blue double solid, 004 blue double dashed), 006 lane line (001 white solid, 002 white dashed), 007 edge line, 008 no lane change (001 solid, 002 solid/dashed, 003 dashed/solid), 009 no parking (yellow dashed), 010 no stopping or parking, 011 variable parking, 012 guide line (white dashed), 013 bicycle crossing, 014 no stopping box, 015 bus stop box, 016 road obstacle (001 yellow, 002 white), 017 bus lane, median (as 005), 018 bicycle priority road (as 005).

Shared codes: `STAT_CDE` 001 good, 002 damaged, 003 painted, 004 worn. `EVE_CDE` 001 ground, 002 elevated, 003 underground. `ROD_GBN_CD` 001 city road (시도), 002 district road (구도). `GU_CDE` district code of the source system. `ESB_YMD` install date. `MGRNU` facility id.

Dropped admin columns (not road facts): police station codes, work and approval state, view flag, office, history ids, construction ids, managing agency, replacement date.

### NGII HD road map (정밀도로지도)

`sejong-kerbs.json` contains profiles of five A4 footways and three refuges around Gwanghwamun Square, with the two source tile digests. The plaza edge is stored as [Z, X] and the islands as [X, north Z, south Z] in game metres. See the [road guide](../../docs/NGII-HDMAP-GUIDE.md) for extraction and terrain fitting.

`gangnam-safety.json` records the B2 feature numbers for four yellow safety areas and the source tile digest. Each area stores the intersection of its two straight arms and the measured bend as [X, Z] in game metres.

Keep [data-hdmap](https://github.com/yj-yu/koreaworld-rpg/tree/data-hdmap) separate from main. There are two ways to inspect a location.

- `survey-3d/` holds 3,562,557 objects from eight layers collected on 2026-12-13. Use the command below for heights, lane topology, edges and types. These 17 urban extracts and 10 motorway corridors have gaps. Check the local coverage before modelling.
- `hd-tiles/` contains six 2D GeoJSON files exported by `scripts/export-hd-tiles-geojson.mjs` from the game's filtered `public/data/hd` tiles. Compare these against what the renderer actually draws.

The [reader](../../scripts/hd-survey.py) uses Python 3.11+ with the standard library. It checks the hash of each selected tile. Use the local Git ref or pass `--root` with a checked-out `survey-3d` directory. The first fetch transfers the dataset. Later queries use local objects. Use [the fixed snapshot](https://github.com/yj-yu/koreaworld-rpg/tree/657649b55caa501460f009686f20dc0753d8617b) with `--ref 657649b55` for this example if the branch moves.

```sh
git fetch --no-tags --depth=1 origin refs/heads/data-hdmap:refs/remotes/origin/data-hdmap
python3 scripts/hd-survey.py --near 126.981667 37.476584 --radius 230 --format summary
python3 scripts/hd-survey.py --world 323.6 9976.3 --radius 230 --format levels
python3 scripts/hd-survey.py --bbox 126.977 37.473 126.986 37.480 --layers A1,A2,B2 --out sadang.geojson
python3 scripts/hd-survey.py --world -1916.5 5854.8 --radius 225 --layers A2 --id A223AD000889 --format game
git show origin/data-hdmap:hd-tiles/lanes.geojson.gz | gzip -dc | head -c 500
```

The reader uses `--bbox W S E N` and `--near longitude latitude`. GeoJSON returns longitude, latitude and optional source height. In `--format game` vertices are **[east x, south z, source height]** in game metres. The separate WFS collector accepts a south-first bbox and stores **[x, height, z]**. Do not swap axes between these tools.

Match the feature ID (layer plus WFS number) within one release. A road reference in `properties.id` can recur. Check geometry, travel direction and adjacent references before joining. `--format levels` estimates vertical separation where A2 links cross at a transverse angle. Check the actual bridge underside, rails and supports for vehicle clearance. Absolute vertical datum remains unverified. See [how to validate and rebuild](../../docs/ROAD-SOURCES.md#english).

### What is still only on Drive

| Drive file | Size | Content | Status |
| --- | ---: | --- | --- |
| `A054_P(노면표시).zip` | 26.6 MB | Seoul road text markings (문자표시, e.g. 천천히, 어린이보호구역) | Not converted: over the 10 MB connector limit |
| `차선시설물현황_0724.xlsx` | 20.7 MB | Seoul lane facility points by district (2023-07-24), kind and colour | Not converted: over the limit |
| `A058_L_차선.zip` | 27.2 MB | Full Seoul A058_L lines | Used by `build-seoul-lines.mjs` from a local copy; not shared here |
| `C_UQ151.zip` | 290 MB | Urban planning road facilities (도시계획시설 도로, UPIS), road function and plan state | Not converted |
| `N3A_A0070000.zip` | 18.6 MB | NGII bridges (nationwide) | Used by `build-korea-roads.mjs` from a local copy |
| `전자지도/*.zip` | 27 to 689 MB | Road name address maps per province (TL_SPRD_*) | Used by the national road build from local copies |
| `AL_D162_*`, `AL_D164_*` | up to 154 MB | Building registers per province | Used by `build-korea-buildings.mjs` |

### Rebuild

```sh
node scripts/share-ngii-layer.mjs <zip or xlsx> --out=data/ngii/<name>.geojson.gz --drop=<cols> --source="..."
```

Exact arguments per file are in `data/ngii/sources.json`. Add `--check` to compare with the committed file.

## 한국어

`sejong-kerbs.json`에 광화문광장 A4 보도 경계 5건과 보행섬 3건, 원본 타일 두 개의 해시를 담았습니다. 게임 좌표(m)로 광장 경계는 [Z, X], 보행섬은 [X, 북쪽 Z, 남쪽 Z] 순서입니다. 추출 방법과 지형 보정은 [정밀도로 안내](../../docs/NGII-HDMAP-GUIDE.md)를 참고하세요.

`gangnam-safety.json`에 강남역의 황색 안전지대 네 곳을 구성하는 B2 번호와 원본 타일의 해시를 담았습니다. 두 직선의 교점과 실측 곡선은 게임 좌표(m) [X, Z]로 저장했습니다.

### 서울 밖 도로의 폭과 선형

`node --max-old-space-size=9000 scripts/fit-regional-lanes.mjs --root=survey-3d --write`는 `public/korea/r_*.bin`의 지상 도로를 측량한 차로의 폭과
위치에 맞춥니다. 도로 구간 4,654곳이 바뀝니다. 항상 정해 둔 커밋의 타일에서 시작하므로 다시 돌려도 결과가 같습니다. `--check`는 비교만 하고,
`--near=x,z,미터`는 한 곳만 시험합니다. 규칙은 `scripts/lib/road-fit/`에 있습니다.

- 측정: `public/data/hd`의 A2 링크에서 읽은 방향별 바깥 차로 중심. 도로를 따라 10 m마다 잽니다.
- 추정: 아스팔트 가장자리(가장 바깥 차로에서 반 차로와 측대만큼 바깥)와 구간마다 하나로 고른 폭. 회전 포켓 때문에 도로 전체를 넓히지 않습니다.
- 제한: 집, 선로, 측량하지 않은 옆 도로가 허락하는 만큼만 넓힙니다. 이 때문에 원래보다 좁아지지는 않습니다.
- 그대로 둔 곳: 고속도로, 램프, 고가, 지하차도, 한 방향만 측량된 도로, 측량이 없는 도로, 손으로 맞췄거나 옆에 모델이 있는 곳(`held.mjs`).
  나중에 생긴 랜드마크는 다시 맞출 때 반영하므로 그전까지 `--check`가 그 칸을 알릴 수 있습니다.
- 연결: 여러 도로가 함께 쓰는 점은 한 번만 옮깁니다. 옆길이 따라오고, 블록 중간 횡단보도(`xw_*.bin`)도 도로와 함께 움직입니다.
- 측량한 차로 길이 가운데 아스팔트 위에 놓인 비율은 광주 83.1%(이전 76.6%), 대전 74.1%(이전 63.1%)입니다. `node tests/regional-road-fit.mjs`로 잽니다.
- 이후 도로를 읽는 자료를 스크립트 머리말의 순서대로 다시 만듭니다. 회전교차로, 고가, 터널, 안전지대, 보도, 요금소, 휴게소, 버스 노선과 정류장(정류장으로 자리를 잡는 자료 포함), 차량기지, 주차, 전체 지도, 노면표시입니다.

### 서울 밖 터널

`node scripts/build-korea-tunnels.mjs`가 도로 터널 3,084곳의 외곽선을 전국 도로 타일의 길과 이어
`public/data/korea-tunnels.bin`(68 KB)을 만듭니다. `public/korea/r_*.bin`을 바꾼 뒤에는 `--check`로 맞는지 봅니다.
입구 위치, 길이, 이름은 수치지형도 값입니다. 그 사이의 선과 폭은 게임 도로를 따르고, 차도마다 굴을 하나씩 둡니다.
높이는 자료에 없어 양쪽 입구의 땅을 곧게 이은 추정입니다. 철도 터널 563곳, 서울 지도에 걸친 103곳, 25 m보다 짧은 27곳,
게임 도로가 지나지 않는 578곳은 뺐습니다.

### 서울 밖 철도 터널

`node --max-old-space-size=6000 scripts/build-rail-tunnels.mjs`가 터널마다 끊겨 있는 `public/korea/rw_*.json`의 선로 끝을 이어
`public/data/rail-tunnels.bin`(79 KB)을 만듭니다. 선로 타일을 바꾼 뒤에는 `--check`로 맞는지 봅니다.
377곳(385 km)은 수치지형도의 철도 터널 외곽선으로 잇고 그 선을 따릅니다. 493곳(565 km, 최장 17 km)은
`data/transit/korea-rail-tracks.json`의 여객 노선이 들어가고 나오는 두 입구를 이었습니다. 측량된 곳에 자료를 보지 않고 써 보면
316번 중 310번 맞습니다. 이 노선은 30 m로 간추린 자료라 산속의 굽이는 부드럽게 채운 추정입니다.
69곳은 마주 보는 두 입구를 1 km 안에서 이은 추정이고, 100곳은 한쪽 입구만 둡니다.
높이, 갱문, 내부 벽, 앞의 깎은 자리는 모두 추정입니다. 게임 지형이 천장 위로 올라오는 곳에만 갱문을 세웁니다.

### 서울 밖 철도 둑

지형 자료는 약 30 m마다 한 점이라 선로가 지나는 골과 언덕은 알지만 그것을 고르게 만든 흙 둑은 모릅니다. 그래서 땅에 바로 놓인
선로가 10%가 넘는 비탈을 오르내렸습니다. `public/structs/rail-bank/`가 선로를 둑 위에 올립니다.

- 추정: 둑 전체. 높은 곳에서 멀어질수록 최대 2%로 내려가고, 땅에서 8 m까지만 쌓습니다. 흙은 쌓기만 하고 깎지 않으므로
  실제로는 깎아서 지나는 언덕은 그대로 남습니다.
- 땅 높이 유지: 도로가 선로와 만나거나 위로 지나는 5,315곳, 승강장, 터널 입구. 둑은 그곳까지 3.5%로 내려갑니다.
  `node --max-old-space-size=9000 scripts/build-rail-crossings.mjs`가 전국 선로와 도로 타일에서 이 위치를
  `public/data/rail-crossings.bin`(21 KB)에 씁니다. 타일을 바꾼 뒤에는 `--check`로 맞는지 봅니다.
- 대전 주변 지상 선로 290 km에서 3.5%보다 가파른 길이가 28%였고 이제 5.6%입니다. 남은 곳은 주로 건널목과 깎아야 할 언덕입니다.

### 서울 밖 고가도로와 교량

`public/data/regional-decks/*.bin`에 고가, 교량, 램프 5,619개(1,454 km)의 차로 높이를 담았습니다. 자료는 `survey-3d`의 A2입니다.
`public/korea/r_*.bin`을 바꾼 뒤 `node --max-old-space-size=11000 scripts/build-regional-decks.mjs`로 다시 만듭니다.
원자료 높이의 수직 기준은 확인되지 않아 그대로 쓰지 않습니다. 주변 지상 도로보다 얼마나 높은지만 쓰고, 게임 지형과의 차이는
양쪽에 모두 지상 도로가 있는 70,861곳에서 읽습니다. 램프 끝 160 m는 게임의 땅에 맞춰 휘므로 추정입니다.
일부만 측량된 구조물과 420 m 안에 측량된 지상 도로가 없는 구조물은 예전처럼 일정한 높이로 둡니다.

### 서울 밖 요금소와 휴게소

`public/data/toll-gates.bin`에 요금소를, `public/props/rest-survey/tiles/*.bin`에 휴게소와 졸음쉼터를 담았습니다.
`node scripts/build-toll-gates.mjs`, `node scripts/build-rest-survey.mjs`, `node scripts/bake-regional-rest-areas.mjs` 순서로 다시 만들고
`--check`로 맞는지 봅니다. 요금소 위치, 차로 수와 순서와 간격, 하이패스 여부, 대부분의 섬 연석은 실측입니다. 휴게소는 윤곽, 이름, 방향,
주유소와 LPG와 충전기와 화장실 유무, 드나드는 길, 칠한 선이 실측입니다. 지붕과 부스, 주변 상호와 정류장에서 딴 요금소 이름, 주차 칸,
화장실과 주유기와 표지판 자리, 휴게소 안의 포장 범위는 추정입니다. 게임 도로의 차가 달리는 자리에 걸리는 섬과, 게임 도로가 없는 곳은 뺐습니다.
### 서울 밖 회전교차로와 안전지대

`public/data/regional-roundabouts.bin`에 회전교차로 161곳, `public/data/safety-zones/*.bin`에 노면 안전지대 2,772곳을 담았습니다.
`public/korea/r_*.bin`을 바꾼 뒤 `node scripts/build-regional-roundabouts.mjs`,
`node --max-old-space-size=6000 scripts/build-safety-zones.mjs` 순서로 다시 만들고, `--check`로 맞는지 봅니다.
A1(유형 10)과 A2로 중심과 차로 수를 구했습니다. 내측 156곳, 외측 155곳은 B2 경계선을 따르고 나머지는 차로 폭으로 반지름을 추정했습니다.
241곳 중 서울 20곳, 높이가 다른 도로 26곳, 도로가 없는 14곳, 원에 스치는 15곳, 한 갈래만 연결된 5곳은 제외했습니다.
국도 13호선과 31호선 등 7곳은 `scripts/fit-regional-surfaces.mjs`에서 A2를 바탕으로 진입로를 맞춥니다. 공용 중심선과 짧은 연결부, 신규 도로 폭은
추정값입니다. 도로가 달라지면 보도 자료도 다시 만듭니다. 게임과 휴대폰 길안내는 같은 회전 차로에서 도로를 자릅니다.
안전지대의 외곽과 색은 B2 531 실측입니다.
중앙섬의 높이와 잔디, 안전지대 안쪽 빗금의 방향과 간격은 추정입니다. 연석이 있는지는 자료에 없어 모두 도색으로만 그리고
차를 막지 않습니다. 게임 도로에서 떨어진 곳, 추정 차로가 지나는 곳, 높이가 다른 곳은 뺐습니다.
A3 내곽선은 16,113건 중 2건뿐이고 모두 1 m2 미만이라 쓰지 않았습니다.
### 서울 밖 화살표와 노면선

`public/data/road-marks/*.bin`에 차로 타일에 없던 표시를 담았습니다. 차로 화살표(B3) 252,630개, 진로변경제한선(506) 3,714 km,
버스전용차선(504) 657 km, 주정차금지선(515와 황색 505) 5,659 km, 가변차선(5011) 4.5 km입니다.
`node --max-old-space-size=6000 scripts/build-regional-marks.mjs --root=survey-3d`로 다시 만들고 `--check`로 대조합니다.
실측은 화살표의 위치, 종류, 차로 축과 선의 위치, 모양입니다. 화살표 방향은 같은 높이에서 가장 가까운 A2 차로의 진행 방향이고 두 축이
25도 안에서 맞아야 합니다. 주정차금지선은 게임 도로가 연석을 따라 그리던 선의 색과 종류(실선, 점선, 겹선)만 바꿉니다.
화살표 윤곽, 10 m 상자 하나에 든 두 화살표의 순서, 연석선의 폭과 점선 간격은 추정입니다. 터널, 지하차도, 고가의 표시는 뺐고,
같은 길을 두 번 조사했으면 새 자료를 씁니다. 게임의 아스팔트를 벗어난 표시와 게임 중앙선 반대편에 놓이는 화살표는 그리지 않습니다. 광주, 대전, 울산 표본에서는
3,696개 가운데 1,608개가 그려졌습니다(도로를 측량 폭에 맞추기 전에는 1,318개).
### 서울 밖 신호

`public/data/regional-signals/*.bin`(352 KB)에 신호 12,999곳과 점멸등 221곳, 그리고 측량했는데 등이 없는 땅을 담았습니다. 자료는
`survey-3d`의 C1 신호등, A2 차로, B2 정지선입니다. `node scripts/build-regional-signals.mjs`로 다시 만들고 `--check`로 대조합니다.
신호 자리, 정지선과 방향, 좌회전 화살표 등, 보행등, 점멸등, 횡단보도 신호는 측량값입니다. 주기, 배분, 연동, 현시 순서는 자료에 없어 모두 추정입니다.
점멸등에서 황색으로 지나가는 길은 큰길로 추정합니다. 측량한 길인데 45 m 안에 등이 없고 같은 측량분이 1 km 안에서 등을 기록했으면
추정 신호를 지웁니다. 서울에 같은 방법을 쓰면 측량한 길 위의 알려진 신호 5,375곳 중 83곳(1.5 %)을 없다고 잘못 봅니다.
측량하지 않은 곳은 예전 추정 그대로이고, 대조할 수 있는 곳에서는 그 추정의 절반쯤이 실제 신호가 없는 자리였습니다.
`node scripts/audit-regional-signals.mjs`가 열 개 도시에서 맞는 신호와 틀린 신호를 셉니다.
### 서울 밖 보도와 자전거도로

`public/data/regional-footways/*.bin`(712 KB)에 도로 약 2,357 km의 보도 폭을 담았습니다. 좌우를 따로 세면 3,890 km이고 자전거도로는
1,262 km입니다. 자료는 `survey-3d`의 A4 가운데 보도(3)와 자전거도로(4)입니다. `public/korea/r_*.bin`을 바꾼 뒤
`node scripts/build-regional-footways.mjs`로 다시 만들고 `--check`로 맞는지 봅니다. 묶음에는 500 m 칸의 도로 바이트로 만든 열쇠가 있어,
도로가 바뀐 칸은 예전 폭을 쓰지 않고 기본 보도를 깝니다.
4 m마다 잰 폭과 자전거도로의 위치, 폭은 실측입니다. 연석 자리는 게임 도로를 따릅니다. 자전거도로 색(구역마다 적갈색이나 회색), 흰 선,
연석 높이는 추정입니다. 맞은편에만 측량된 보도가 있고 이쪽은 40 m 넘게 비어 있는 380 km는 보도가 없다고 판단했습니다.
건물, 다른 차도, 철도에 닿는 곳(3.0 %)은 그 앞에서 폭을 줄였고, 게임이 지을 때 물과 비탈까지 다시 확인합니다.

### 서울 신호 자료 검사

`node tests/seoul-signal-sources.mjs`로 좌표가 있는 횡단보도 21,775곳과 신호 표를 오프라인에서 대조합니다.
`--fit`을 붙이면 반경 25 m에서 폭 4 m 이상인 가장 가까운 B3 횡단보도와 각도를 비교합니다.
횡단보도의 두 축 중 작은 각도 차이로 정렬을 확인합니다. 신호 주기는 알 수 없습니다.
`--fit --compare=before.bin`을 쓰면 좌표와 순서가 같은 두 표를 비교합니다.
도로를 바꾼 뒤에는 `node scripts/build-hd-elevated.mjs --check`로 아래 도로의 횡단 신호를
제외할 고가도로를 확인합니다.

[서울시 2026년 8월 24일 자료](https://data.seoul.go.kr/dataList/OA-23081/F/1/datasetView.do)에는 좌표가 빈 행이 하나 더 있습니다.
`public/data/seoul-signals.bin` 앞에는 보행등이 있는 교차로 6,607곳을 담습니다. 머리의 12바이트 위치에
그 수를 기록합니다. 예전 표에서 0이면 전체가 서울시 자료입니다. 나머지 1,838곳은 Overture Maps 2026-11-18.0과
OpenStreetMap 기여자 자료(ODbL)로 보완합니다. 서울시 좌표에서 60 m 미만인 점을 제외하고 중심에서 40 m
미만인 점을 묶습니다.

신호 방향은 반경 24 m의 A2 차로와 B2 정지선으로 추정합니다. 반대 방향과 직각 방향은 같은 축 쌍으로 봅니다.
3.2 m 정지선과 중심을 관통하는 차로(가중 길이 32 m)에 같은 기본 비중을 둡니다. 정지선의 가중 길이가
12 m를 넘고 방향 일치도가 80%를 넘으면 회전 차로의 영향을 줄이기 위해 정지선 비중을 네 배로 높입니다.
전체 가중 길이가 12 m 미만이거나 일치도가 25% 미만이면 지도와 횡단보도의 추정 방향을 유지합니다.
기본 도로망에 없는 복원 일방통행로가 28 m 안에서 끝나면 가장 가까운 진입로의 마지막 구간을 기준 방향으로 씁니다.
이 방향은 비스듬한 교차로에서 서로 직각인 두 방향 중 먼저 진행할 쪽을 구분합니다.
서울시 자료에 있는 항목은 횡단보도
종류와 보행등 유무입니다. 차량 회전, 신호 주기, 교차로 폭과 OSM 보완 지점의 신호 속성은 모형의 추정입니다.

[전체 재생성 명령](#checking-the-seoul-signals)에 원본 엑셀 파일을 지정합니다. `--check`를 빼면 두 자료가 모두
준비된 뒤 한 번에 교체합니다. `--xlsx`를 빼면 기존 서울시 부분을 유지합니다. `--input`은 서울시 표,
`--source`는 Overture 가공본, `--out`은 별도 출력 파일입니다.

### 도로 표시 검사

`node tests/seoul-turn-arrows.mjs`로 게임의 도로 표시와 서울시 TOPIS A055_P 가공본을 대조합니다.
가공본은 좌표를 반올림하고 표시 여부를 제외했습니다. 시설을 다시 선별할 때는 원본 SHP와 DBF가 필요합니다.
두 파일은 물리적 행 번호로 연결하며 DBF에서 삭제한 행의 도형은 함께 건너뜁니다.
방향 값이 없는 자전거 표지 두 곳은 화면 표시용으로 기존 회전값 0을 유지합니다.
[색인 재생성 명령](#checking-the-road-markings)은 저장된 좌표를 보존하고 250 m 격자로 묶습니다.
이어서 `node scripts/build-seoul-turn-arrows.mjs --pack`으로 게임이 읽는 4 km 묶음을 만듭니다. 정밀도로 타일이 바뀌면
다시 실행합니다. 화살표를 정밀도로지도의 차로 가운데로 최대 1.7 m 옮깁니다. 화살표 모양은 추정이며
양보와 자전거 표시는 아직 그리지 않습니다.

`node tests/seoul-bus-lanes.mjs`로 서울시 A058_L 가공본과 OA-22396 단순화 선형을 대조합니다.
[주행용 표와 청크 검사](#checking-the-bus-lanes)는 인터넷 연결 없이 실행할 수 있습니다.
도로와 나란한 버스전용차로의 길이를 재고 같은 종류가 겹친 구간은 한 번만 셉니다.
지도에서는 도로 반폭에 4 m를 더한 거리 안에서 40% 이상, 청크에서는 2 m를 더한 거리 안에서 45% 이상이면서
20 m 이상인 경우를 채택합니다. 두 도로망의 선형 차이를 고려한 추정 기준입니다.
청크는 중앙차로를 우선하고 별도 지정 도로에서는 가로변 차로와 같은 비트에 든 기존 정보를 유지합니다.

두 도로 수정이 `public/data/arch-map/index.json` 한 줄에서 충돌하면 청크와 매니페스트, 해당
`arch-inst` 파일부터 병합합니다. 충돌 표시가 남은 색인에서 `node scripts/resolve-arch-index.mjs`를
실행합니다. 건물 배정이 양쪽에서 같고 각 청크가 인스턴스 머리와 양쪽 색인 중 하나에 일치해야 합니다.
확인 후 `--write`를 붙이면 색인을 갱신합니다. 지도 변경 후에는 `node scripts/build-bus-lane-roads.mjs`로
주행 표를 다시 만들고 위 검사와 `node tests/data-contracts.mjs`를 거쳐 두 색인을 반영합니다.

정밀도로 작업은 [3D 조회 예제](#ngii-hd-road-map-정밀도로지도)에서 시작합니다. 원본은 프로젝트 드라이브에 보관합니다. [도로 자료 안내](../../docs/ROAD-SOURCES.md#한국어), [API 목록](road-apis.json), [필드별 코드](hd-codes.json)를 함께 확인하세요.

[별도 브랜치 data-hdmap](https://github.com/yj-yu/koreaworld-rpg/tree/data-hdmap)는 유지합니다. `survey-3d/`는 2026년 12월 13일 8개 레이어를 가공한 3,562,557건입니다. 도시 17개 권역과 고속도로 10개 구간에도 빈 곳이 있습니다. `hd-tiles/`는 현재 게임이 사용하는 6종의 2차원 도형입니다.

처음 한 번 받으면 Python 3.11 이상에서 키 없이 조회합니다. 위 예제는 사당역과 한강대교 남단을 다룹니다. `--bbox`는 서, 남, 동, 북 순이고 `--near`는 경도, 위도 순입니다. 일반 GeoJSON은 경도, 위도, 유효한 높이를 반환합니다. `--format game`은 [동쪽 x, 남쪽 z, 원자료 높이] 순이고, 별도 WFS 수집기는 [x, 높이, z] 순입니다. 수직 기준은 미확인입니다.

한 수집본에서는 레이어와 WFS 번호로 객체를 구별합니다. `properties.id`가 같은 도형이 있으므로 좌표와 진행 방향, 인접 관계도 확인합니다. `--format levels`는 A2가 비스듬히 가로지르는 곳의 노면 간격을 추정합니다. 아래에서 차량이 지나갈 여유는 상판 밑면, 난간과 교각을 따로 검사합니다.

이 폴더의 압축 GeoJSON 4개는 지리정보 도구 없이 `zcat`이나 JSON 파서로 읽을 수 있습니다.

- 좌표는 WGS84 `[경도, 위도]`이고 1e-6도(약 0.1 m)로 반올림했습니다. 반올림 단위는 측량 정확도가 아닙니다.
- 원본 속성은 모두 남기고 경찰서 코드, 작업 상태 같은 관리 열만 뺐습니다. 코드 뜻은 위 영어 표와 같습니다.
- 출처: 국토지리정보원, 서울특별시 (공공누리 제1유형). 원 출처를 밝혀 씁니다.
- 터널 자료는 서울 밖 도로 터널에 씁니다. 방향표시, 버스차로, 횡단보도도 기존 빌드 스크립트가 씁니다.
- 10 MB를 넘는 A054_P 노면 문자표시, 차선시설물현황, C_UQ151 도시계획도로는 아직 Drive에만 있습니다.
