# data-hdmap: NGII HD road map (정밀도로지도) for agents

Do not delete this branch. It holds survey data that is too large for main. A
previous copy (data-hdmap-raw, 788 MB) was deleted and had to be fetched again.

Read without checking out the whole repository:

```sh
git fetch origin data-hdmap --depth=1
git show FETCH_HEAD:hd-tiles/lanes.geojson.gz > lanes.geojson.gz
```

## hd-tiles/ (what the game uses)

Decoded from the game's HDR1 tiles (`public/data/hd` on main) by
`export-hd-tiles-geojson.mjs`. WGS84 lon/lat, positions carry the tiles' 0.1 m
rounding, no heights, only the kinds the game keeps. Lines that meet end to end
with the same attributes are chained.

| File | Features | Content |
| --- | ---: | --- |
| lanes.geojson.gz | 343,590 | B2 surface lines: kind 501 centre line, 503 lane line; type is the NGII line type code |
| links.geojson.gz | 280,867 | A2 lane links (roadtype 1, linktype 1 or 6): laneno, maxspeed |
| stops.geojson.gz | 79,181 | B2 kind 530 stop lines |
| signals.geojson.gz | 181,121 | C1 traffic lights: type code |
| crossings.geojson.gz | 80,004 | B3 crosswalks as rectangles |
| bumps.geojson.gz | 10,405 | C4 speed bumps as rectangles |

Line type (type): first digit colour (1 white, 2 yellow, 3 blue), second digit
1 single 2 double, third digit 1 solid 2 dashed 3 solid left dashed right
4 dashed left solid right (NGII HD map spec, check against the spec PDF before
relying on the double-line variants).

## raw/ (full 8 layers, with Z)

Being re-fetched from V-World (2026-12-20). Layers: links (A2), surfaceLines
(B2), surfaceMarks (B3), signals (C1), nodes (A1), driveways (A3), sidewalks,
speedBumps (C4). Licence: KOGL Type 1, source 국토지리정보원 via V-World WFS.
