# Cross-country cycling facilities

Open the cycleway directory from the regional trail list. Choose a route or
search for a district, route name or stamp centre. Multiple toggles require
all services at the same registered point on the same cycleway. Try Songaksan
on Jeju with the stamp centre and air pump selected. The map action sets a
destination without changing the trail log or awarding a stamp.

## Source and interpretation

[Ministry of the Interior and Safety, Cycleway Database, 29 February 2024](https://www.data.go.kr/data/3038533/fileData.do).
The portal marks the source for unrestricted use. The snapshot is historical.
The game does not establish access, hours, water quality, working equipment,
or a rideable route. Distances to the player are straight-line estimates.

The supplied workbook identifies 13 national routes. The importer reads the
two CSV tables in the same archive. Road coordinates include broken values
and long jumps. No lines are drawn between samples. An index of actual
vertices supplies a conservative 250 metre proximity test. For restrooms,
water points and pumps the reported road must match. Stamp centres lack
a route column, so the closest surveyed point determines their display group.
A route may be missing facilities where the survey is sparse.

Of 1,133 reports, 924 unique location and service combinations match a route
sample. The build checks district polygons at the published location and keeps
761 matches in 62 districts outside Seoul. There are 80 stamp centres, 520
restrooms, 100 water points and 61 air pumps, grouped into 729 entries. Some
locations have more than one service.

## Reproduce

Run from the repository root. The first command checks the live portal.
The pinned archive digest must be reviewed before adopting a new edition.
To use a previously downloaded original ZIP, add the archive path with
`--archive`. The downloader does not store the original files.

```sh
python -B scripts/cycle-atlas/associate.py --check
python -B scripts/cycle-atlas/test_associate.py
node scripts/cycle-atlas/bake.mjs --check
node tests/cycle-atlas.mjs
node tests/cycle-atlas-ui.mjs
```

Remove the check switch from the importer and packer to regenerate the files
after review. The optional pack is 23,973 bytes before compression. It is
requested on opening the directory. Sorting, search and paging operate on
that one response. Only five results render at a time. Closing the list
cancels pending reads. The directory adds no game loop or background polling.
