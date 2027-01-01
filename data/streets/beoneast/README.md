# Beondong crossing (번동사거리), with the part of Chang-dong beside it

Box x 5250 to 5850, z -8505 to -7400 of `scripts/streets/areas.mjs`.

- Seen: the road view of Kakao Map, looked at by eye only on 2027-01-01. 365 of 420 pictures of shop walls are from 2026, the others older. No picture, logo or brand design of it is kept.
- `walls.json`: 982 buildings with the colour, material and window pattern of one side that faces a street. The shade was measured in the picture. On 634 buildings without a shop wall the window pattern is an estimate.
- `fronts.json`: 803 shop walls. 420 were looked at (119 of them show a plain wall, a gate or a hoarding and keep the front of the game), 383 are drafts from the shop's name and say `estimate`. `keepers`: 12 shops with goods on the pavement get somebody who works there; that a person stands there, and who, is an estimate.
- `boards.json`: board and letter colour of 497 shop bays, read by eye off small pictures. Clear hues get a fifth more colour when they are written for the game, because the reading is mixed with letters and haze (estimate).
- `heights.json`: 33 buildings the map has clearly too low, top read by eye from the picture, right within about 3 m (estimate).
- Cleared in the same change: the old flats of Daesin Villa (`data/seoul-sites/sites.json`, key `daesin`).
- Changdong alley market has its roof from `public/props-ext/market-lanes.js`. The entrance gate with the sign is not made.
- Estimated: roof and accent colours, bay widths, the limits of bays, the order of shops without a name on the map. Names, layouts and sizes of signs are the game's own.
- Missing: buildings no camera shows, or only behind trees and fences, keep the ordinary wall. Low annexes in front of taller buildings were left as they are. Outside stairs, balconies, gardens, terraces and paving are not made. No real phone and no PC client was used.
