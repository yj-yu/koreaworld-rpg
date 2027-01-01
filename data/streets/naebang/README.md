# Naebang station and Seocho-daero (내방역, 서초대로)

Box x 851 to 1900, z 8150 to 8845 of `scripts/streets/areas.mjs`.

- Seen: the road view of Kakao Map, looked at by eye only on 2027-01-01. 425 of 452 pictures of shop walls are from 2026, the others older. No picture, logo or brand design of it is kept.
- `walls.json`: 870 buildings with the colour, material and window pattern of one side that faces a street. The shade was measured in the picture. On 552 buildings without a shop wall the window pattern is an estimate.
- `fronts.json`: 654 shop walls. 452 were looked at (158 of them show a plain wall, a gate or a hoarding and keep the front of the game), 202 are drafts from the shop's name and say `estimate`. `keepers`: 2 shops with goods on the pavement get somebody who works there; that a person stands there, and who, is an estimate.
- `boards.json`: board and letter colour of 504 shop bays, read by eye off small pictures. Clear hues get a fifth more colour when they are written for the game (estimate).
- `heights.json`: 43 buildings the map has clearly too low, mostly villas built on the plot of an old house. The top was read in one picture, right within about 3 m.
- Cleared: eight old houses that the map still had on the gardens along the finished estate of Bangbae 6 (`scripts/lib/seoul-new-estates.json`). The public building at its south-west corner stands on six outlines of old houses (one of them in the `isu` area), which share one light wall and 18 m, an estimate. Its real outline is not drawn.
- Estimated: roof and accent colours, bay widths, the limits of bays, the order of shops without a name on the map. Names, layouts and sizes of signs are the game's own.
- Missing: buildings no camera shows, or only behind trees and fences, keep the ordinary wall. Single plots under construction or behind hoarding still show the old house. Outside stairs, balconies, trees and paving are not made. No real phone and no PC client was used.
