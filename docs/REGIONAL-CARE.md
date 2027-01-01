# Pedestrian reminders outside Seoul

The game uses one yellow **보행자 보호** reminder near selected facilities.
It is a game estimate of a verge where drivers may see pedestrians, with
no speed number, traffic penalty, collision wall or claim about legal
boundaries. Both types of facility get the same wording. The game does not
identify any resident, disability, institution or service user.

## Source

The [national standard for senior and disability protection
zones](https://www.data.go.kr/data/15034532/standard.do) is maintained by
local governments. The [portal terms](https://www.data.go.kr/data/15034532/fileData.do)
were marked 이용허락범위 제한 없음 at import. Of 4,274 records, 3,815
coordinate and district pairs outside Seoul survived the date, coordinate,
name and duplicate checks. Their reference dates run from 2025-01-09 to
2026-11-20. Dates are not the date the signs went up. The original data
lists facilities, not sign locations. See [LICENSE-DATA](../LICENSE-DATA.md)
for OpenStreetMap, the existing SGIS township areas and ESA WorldCover.

`data/road-furniture/care.json` is the offline input. Its rows contain
longitude, latitude, normalized province and district, and date. The
importer asks the portal reader for the district instead of a facility
name. No names, addresses, contacts, surveillance data or speed limits
are saved. For duplicate coordinates in a district keep the latest date.

## Placement

The checked snapshot adds 1,872 candidate sites in 131 districts, of which
609 are in 41 counties. The updated directory is 2,659 bytes. All 324 tile
payloads together contain 42,407 bytes, with 4,874 bytes in the largest.

1. Match the coordinate to the stated district and to a township, using
   the game's [regional areas](REGIONAL-AREAS.md). Skip Seoul and the
   border exclusion. Only accept a nearby road in that same township.
2. Consider straight road segments in classes 3 and 4 within 45 m. Keep
   a 10 m margin from the ends, reject bridges and nearby junctions, and
   check the road and its near verge against land cover. Avoid positions
   within 18 m of mapped road furniture or 100 m of another reminder.
3. Resolve the mapped line and the facility-side kerb again in the loaded
   scene. Skip missing roads, ambiguous headings, junctions, stripe or
   crosswalk samples, blocked posts and abrupt elevation changes. Painting
   and obstacle checks use the streamed collider, so more signs can be
   skipped than in the offline count.
4. Draw up to four nearby plates within 450 m in the existing street sign
   mesh. The texture atlas, one-second timer, and 120 m movement grid are
   shared. No animation callback, HUD, routing, or save changes.

The 16 km tiles with no reminders retain KRF1. A KRF2 tile adds a fifth
little-endian count after the original four. Each extra row is a 5-byte
road centre point with the same two 16-bit coordinates, followed by an
8-bit travel heading in 1/256 turns from +x toward +z. The reminder is on
the right side of travel. The index retains the provenance and counts of
the four OSM categories separately. Only local tiles are downloaded. A
new tile can be needed where the previous data had no roadside fixtures.
The runtime discards distant tiles and keeps the directory as sorted
32-bit keys. It retains all active tile rows as packed bytes, unpacking
only those in a requested box. No national sign array is needed.

## Reproduce

Run from the repository root. To review a new release, omit `--check`
on the first two commands and inspect changes to both the input and
the tile sizes. A changed export can include corrected or removed rows.
The last three tests also exercise the four existing furniture kinds.

```sh
python scripts/regional-services/import-care.py --check
node scripts/bake-road-furniture.mjs --check
python tests/regional-care.py
node tests/regional-care.mjs
node tests/road-furniture.mjs
node tests/road-furniture-live.mjs
node tests/road-furniture-seoul.mjs
```
