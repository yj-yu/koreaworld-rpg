# Gusan station and south Galhyeon-dong (구산역, 갈현동 남쪽)

Box x -5800 to -4700, z -5400 to -4450 of `scripts/streets/areas.mjs`. East of x -4900 only the strip south of z -4500 was looked at; the rest of that corner is left ordinary and belongs to this box only so that no two boxes overlap.

- Seen: the road view of Kakao Map, looked at by eye only on 2027-01-01. 650 of 655 pictures of shop walls are from 2026, the others older. No picture, logo or brand design of it is kept.
- `walls.json`: 1523 buildings with the colour, material and window pattern of one side that faces a street. The shade was measured in the picture. On 1075 buildings without a shop wall the window pattern is an estimate.
- `fronts.json`: 1056 shop walls. 662 were looked at (157 of them show a plain wall, a gate or a hoarding and keep the front of the game), 394 are drafts from the shop's name and say `estimate`. `keepers`: 21 shops with goods on the pavement get somebody who works there; that a person stands there, and who, is an estimate.
- `boards.json`: board and letter colour of 1088 shop bays, read by eye off small pictures. Clear hues get a fifth more colour when they are written for the game, because the reading is mixed with letters and haze (estimate).
- `heights.json`: 26 buildings of several storeys that the map gives as one or two storeys. The top was read in the picture by counting floors, within about 3 m (estimate).
- Estimated: roof and accent colours, bay widths, the limits of bays, the order of shops without a name on the map. Names, layouts and sizes of signs are the game's own.
- Missing: buildings no camera shows, or only behind trees and fences, keep the ordinary wall. Fenced or cleared sites still show the old houses. Outside stairs, balconies, trees and paving are not made. No real phone and no PC client was used.
- Hillstate Medialle (Daejo 1, moved into from 2026-10-31): four shop buildings of the estate west of x -4700 carry 7 shop walls of dark glass under a light canopy. Seen on the road view; the tenants, sizes and shades are estimates. Towers and ground: `scripts/daejo-estate/`.
