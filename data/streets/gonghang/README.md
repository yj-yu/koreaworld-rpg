# Gonghang Market (공항시장), Banghwa-dong south and the zones Banghwa 3, 5 and 6

Box x -15150 to -14000, z -50 to 560 of `scripts/streets/areas.mjs`.

- Seen: the road view of Kakao Map, looked at by eye only on 2027-01-01. 358 of 372 pictures of shop walls are from 2026, the others older. No picture, logo or brand design of it is kept.
- `walls.json`: 777 buildings with the colour, material and window pattern of one side that faces a street. The shade was measured in the picture.
- `fronts.json`: 690 shop walls. 372 were looked at (103 of them show a plain wall, a gate or a hoarding and keep the front of the game), 318 are drafts from the name of the shop and say `estimate`. `keepers`: 7 shops with goods on the pavement get somebody who works there (estimate).
- `boards.json`: board and letter colour of 411 shop bays, read by eye off small pictures.
- `heights.json`: 32 buildings of several storeys that the map holds as one or two, top read in the picture, within about 3 m.
- Zone 방화5구역: people moved out and a fence stands round it. Its middle was pulled down between September and 2026-12-27 (satellite), the houses along the edge still stand. Their ground floors are boarded up here, seen or not (estimate), and 45 shops of the map inside the fence are taken out by `scripts/clear-building-sites.mjs`. 방화6구역 is a building site. Both are in `data/seoul-sites/sites.json`.
- 공항시장 and 방화3구역 still stood in July 2026 (road view) and on the satellite picture of 2026-12-27, so they stay. Shops of the market seen closed are boarded up unless the map still names the shop.
- Estimated: roof and accent colours, bay widths, the limits of bays, the order of shops without a name on the map. Names, layouts and sizes of signs are those of the game.
- Missing: buildings no camera shows keep the ordinary wall. Scaffolding, outside stairs, balconies, trees and paving are not made. No real phone and no PC client was used.
