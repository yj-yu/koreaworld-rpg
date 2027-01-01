# Myeonmok station (면목역)

Box x 9100 to 10150, z -2750 to -2150 of `scripts/streets/areas.mjs`. West of it lies `myeonmokwest`.

- Seen: the road view of Kakao Map, looked at by eye only on 2027-01-01, mostly pictures of June and July 2026. No picture, logo or brand design of it is kept.
- `walls.json`: 1,416 buildings with the colour, material and window pattern of one side that faces a street. The shade was measured in the picture. Where no shop wall was looked at, the window pattern is an estimate.
- `fronts.json`: 724 shop walls. 431 were looked at (115 of them show a plain wall, a gate or a hoarding and keep the front of the game), 293 are drafts from the shop's name and say `estimate`. `keepers`: 3 shops with goods on the pavement get somebody who works there; that a person stands there, and who, is an estimate.
- `boards.json`: board and letter colour of 592 shop bays, read by eye off small pictures. Clear hues get a fifth more colour when they are written for the game (estimate).
- `heights.json`: 82 buildings the map has clearly too low. The top was read in one picture, right within about 3 m.
- Dongwon market (`public/markets/dongwon*.js`): names and order come from the shop data of the game and from pictures. 92 of 126 shops carry their name; the others have a board with pictures of their goods or the plain word for the trade. Board colours of 16 shops were seen, the rest, all goods, widths, hours and merchants are estimates.
- Square before the station (`public/sites/myeonmok-square.js`): places and sizes from an aerial picture, heights by eye. Three outlines of the map that are no houses (stage, pergola, lift) are cleared in `scripts/lib/seoul-new-estates.json`.
- Missing: buildings no camera shows, or only behind trees and fences, keep the ordinary wall. Hedges of the square, outside stairs, balconies and street trees are not made. No real phone and no PC client was used.
