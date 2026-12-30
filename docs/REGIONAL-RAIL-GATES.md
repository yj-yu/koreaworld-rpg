# Regional railway crossings

## Survey

The [KORAIL crossing list](https://www.data.go.kr/data/15167060/fileData.do)
is the 2026-01-01 edition of 한국철도공사_철도 건널목 위치정보.
The portal marks it 이용허락범위 제한 없음. The source is a point survey,
not live signalling, a survey of the gate booms or current access advice.
Use the line name, crossing name and coordinate for matching. Do not use
the neighboring stations as if the gate were a station or destination.

The game map is © OpenStreetMap contributors (ODbL-1.0) via Overture Maps.
It supplies the road and railway alignment. The posts, angle and warnings
remain game estimates. The game does not prescribe how to cross a real track.

## Criteria

* Respect existing bridges, road crossings, and grade-separated rail.
  Read both the regional road slots and packed tracks in neighboring tiles.
  The third rail component is a delta, including its low two state bits.
* Require a single location shared by a local ground road and a regular
  railway within 12 m of the survey point. Reject ambiguous junctions,
  multiple nearby tracks crossing roads, shallow angles and nonzero flags.
  Do not draw a road or move a railway to reach a coordinate.
* Require both approaches on one existing piece of railway. Keep all
  original vertices. Interpolate up to four additional samples of the
  line, rounded to the existing decimetre grid. Mark only the central
  stretch with the preexisting road crossing state 2. Require ground on
  either side. The existing game can now find both edges, lower the
  barriers, show lamps, and clear them after the train.
* `data/roads/korail-fits.json` records the accepted sample edits, including
  the original and replacement delta spans, track and survey indices,
  and before/after fingerprints. The data stays offline. The client reads
  the same localized railway tiles as before and never loads the CSV.

## Replay

Download the original CSV from the linked portal. Keep the CP949 encoding.
Run from the repository root using Python 3 and the project's Node version.

```sh
python scripts/rail-gates/import-korail.py path/to/15167060.csv --check
python scripts/rail-gates/bake.py --check
python tests/korail-crossings.py
node tests/korail-gates.mjs
node tests/korail-live.mjs
node tests/level-crossings.mjs
```

The importer checks the edition. To refresh, review the new schema,
license, expected count and fingerprint first. To publish an intentional
update, omit `--check` on the first two commands. The regional rebake
first backs out the previous edits in memory, then projects the points
again. No full Overture download is needed for this step.

The full railway generator also replays the edits on the original tracks.
A stale source or unexpected track now stops the bake before publication.
For a new Overture release, use a separate checkout to generate the new
base tiles with an empty fits array and rerun the selection there. Review
all affected rail tiles and rebuild regional platforms before publication.

The tests cover stationing, original track recovery, crossing width,
city boundaries, the phone rail view on synthetic flat ground, and
barrier motion with trains from both directions. They do not simulate
every road trip, terrain, weather condition or operating schedule.
