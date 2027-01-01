# The April 19 cafe street (4.19 카페거리)

Box x 2350 to 3450, z -9400 to -8550 of `scripts/streets/areas.mjs`.

- Seen: the road view of Kakao Map, looked at by eye only on 2027-01-01. 481 of 517 pictures of shop walls are from 2026, the others older. No picture, logo or brand design of it is kept.
- `walls.json`: 1,195 buildings with the colour, material and window pattern of one side that faces a street. The shade was measured in the picture. On 851 buildings without a shop wall the window pattern is an estimate.
- `fronts.json`: 916 shop walls. 517 were looked at (198 of them show a plain wall, a gate or a hoarding and keep the front of the game), 399 are drafts from the shop's name and say `estimate`. `keepers`: 11 shops with goods on the pavement get somebody who works there; that a person stands there, and who, is an estimate.
- `boards.json`: board and letter colour of 689 shop bays, read by eye off small pictures. Clear hues get a fifth more colour when they are written for the game, because the reading is mixed with letters and haze (estimate).
- `heights.json`: 48 buildings the map has clearly too low, top read by eye from the picture, right within about 3 m (estimate).
- Street trees: `node scripts/streets/sailgu-trees.mjs` writes `public/data/sailgu-street-trees.json`. 4.19-ro has red pines on both pavements up to the cemetery, then ginkgos, then broadleaves, as on the road view. Each single place and height is an estimate.
- Estimated: roof and accent colours, bay widths, the limits of bays, the order of shops without a name on the map. Names, layouts and sizes of signs are the game's own.
- Missing: buildings no camera shows, or only behind trees and fences, keep the ordinary wall. Low annexes in front of taller buildings were left as they are. Outside stairs, balconies, gardens, terraces and paving are not made. The April 19 cemetery with its tower and gate, the history museum and the star lights before it are not made. No real phone and no PC client was used.
