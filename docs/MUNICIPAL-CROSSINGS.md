# Regional mid-block crossing survey

The [municipal crossing export](https://www.data.go.kr/data/15028201/standard.do)
(전국횡단보도표준데이터, 이용허락범위 제한 없음) yielded 50,000 records
from 62 province/district pairs. This is the portal export limit and is
not a claim of complete coverage. Coordinates, dimensions, lane counts
and reference dates come from the municipalities. Only ordinary marked
crossings (01, [type definitions](https://www.data.go.kr/data/15097986/openapi.do))
are eligible. The geometry comes from © OpenStreetMap contributors,
ODbL-1.0, via existing road and crossing packs. See LICENSE-DATA.md.

## How it fits

* Reject pre-2025 records, incomplete dimensions, implausible widths and
  reused coordinates. A shared coordinate can denote an office or an
  intersection rather than the middle of a marked crossing. Exclude
  raised, island, diagonal and explicitly shared cycle crossings.
* Require the road and both ends of the marking to be in the surveyed
  town, on known dry ground. Skip Seoul, the border strip, rail crossings
  and junctions. Match only a straight local ground road, with no bridge,
  tunnel, ramp or other special flag and with space between its endpoints.
* Project the center, then take the direction and width from the actual
  road. The XWRK vector follows the carriageway. The stripes across it
  use the existing game width of 3.6 m. The municipal signal flag is
  retained for offline checks. No new signal plan, right of way, traffic
  rule or live operating status is inferred.
* Keep 25 m from all earlier marks, including in neighboring packs.
  At most three additional records enter each 500 m cell. Each occupies
  ten bytes, plus a two-byte count for a formerly empty slot. There are
  at most 120 additional records per existing 16 km pack. No new pack,
  new tile request, runtime decoder or per-frame source lookup is needed.
  Districts with no OSM crossing pack remain outside this update.

## Refresh and test

The first command reads the public export. The others run offline.

```sh
python scripts/regional-services/import-crosswalks.py --check
node scripts/build-municipal-crossings.mjs --check
python tests/municipal-crossing-source.py
node tests/municipal-crossings.mjs
node tests/municipal-crossing-sites.mjs
node tests/municipal-crossing-worker.mjs
node tests/korea-crossings.mjs
```

The source is filtered before storage, without contact details. To
refresh the data, review the municipal export, then omit the two
`--check` flags. The fit indices refer to the filtered, sorted source.
The supplemental rows have the source index, center in decimetres,
axis scaled by 10,000, width in 20 cm units and road class.

The builder reverses the previous additions in memory, refits against
the original packs and appends only to the affected slots. The original
records keep their bytes and order. Fingerprints cover uncompressed
packs so that changing compressor versions does not change their identity.
The full OSM crossing bake also replays the reviewed additions. A changed
base set needs a new fit. Use an empty points array and empty packs object
in a separate clean bake before fitting a replacement OSM release.

Before writing packs the builder compares both versions of every
affected cell through the actual low-detail road worker on flat
ground. A curved kerb can add wings extending beyond the selected
road, even on a straight segment. For cells where triangle counts
differ from the expected sum of plain grids, inspect individual marks
with the original OSM set and omit extra corner geometry. Run the
builder as its own Node process because it starts a worker fixture.

The road worker test builds the densest changed cell of each affected pack
on flat synthetic terrain with existing road data. It measures actual
geometry and verifies that the underlying road graph has the same number
of segments. This test does not measure phone GPU time or network latency.
